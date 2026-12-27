#!/usr/bin/env bash
# Read-only: shows what already runs on this server and whether Beko Travel can be installed next to it
# without a port or domain collision. Changes nothing.
#   sudo ./deploy/check-server.sh
#   sudo BACKEND_PORT=18081 WEB_PORT=13001 ./deploy/check-server.sh   # try other ports
source "$(dirname "$0")/common.sh"
need_root
problems=0
fail() { red "  ✗ $*"; problems=$((problems + 1)); }
ok() { green "  ✓ $*"; }
warn() { yellow "  ! $*"; }

step "Server"
. /etc/os-release && echo "  $PRETTY_NAME, $(nproc) CPU, $(free -h | awk '/Mem:/ {print $2}') RAM, $(df -h / | awk 'NR==2 {print $4}') free on /"
mem_mb=$(free -m | awk '/Mem:/ {print $2}'); swap_mb=$(free -m | awk '/Swap:/ {print $2}')
((mem_mb + swap_mb >= 2000)) && ok "memory for the build" || warn "less than 2 GB RAM+swap: the website build may fail; add swap"

step "Listening ports (everything already running)"
ss -Hltnp | awk '{print "  " $4 "  " $6}' | sort -u

step "Ports Beko Travel will use (bound to 127.0.0.1 only)"
for pair in "$BACKEND_PORT:$BACKEND_UNIT:backend:BACKEND_PORT" "$WEB_PORT:$WEB_UNIT:website:WEB_PORT"; do
  IFS=: read -r port unit what var <<<"$pair"
  if port_ok_for "$port" "$unit"; then ok "$what port $port is free"
  else fail "$what port $port is taken: $(port_owner "$port"). Pick another, e.g. $var=$((port + 1))"; fi
done

step "Web server on 80/443"
for p in 80 443; do
  owner=$(port_owner $p)
  if [[ -z $owner ]]; then ok "port $p free (nginx will be installed)"
  elif [[ $owner == *nginx* ]]; then ok "port $p is nginx: a new site will be added next to the existing ones"
  else fail "port $p is held by something else than nginx: $owner. The install adds an nginx site, so this must be sorted out first"; fi
done
conflicts=$(domain_conflicts)
[[ -z $conflicts ]] && ok "no nginx site uses $DOMAIN yet" || fail "these nginx files already use $DOMAIN: $conflicts"
if command -v nginx >/dev/null; then
  echo "  existing nginx sites:"
  nginx -T 2>/dev/null | grep -E "^\s*server_name" | sed 's/^\s*/    /' | sort -u
fi

step "Domain"
server_ips=$(hostname -I 2>/dev/null)
for host in "$DOMAIN" "www.$DOMAIN"; do
  ip=$(getent ahostsv4 "$host" | awk 'NR==1 {print $1}')
  if [[ -z $ip ]]; then fail "$host does not resolve yet: add an A record to this server"
  elif [[ " $server_ips " == *" $ip "* ]] || [[ $ip == "$(curl -fsS4 --max-time 5 https://api.ipify.org 2>/dev/null)" ]]; then ok "$host → $ip (this server)"
  else warn "$host → $ip, which does not look like this server (fine only behind a proxy such as Cloudflare)"; fi
done

step "Folders"
echo "  app: $APP_HOME (source in $APP_HOME/app), backups: $BACKUP_DIR, Let's Encrypt webroot: $ACME_ROOT"
[[ $REPO_DIR == "$APP_HOME"/* ]] || warn "the repository is at $REPO_DIR; expected $APP_HOME/app"

step "Software"
jv=$(java_major); ((jv >= MIN_JAVA)) && ok "Java $jv" || warn "Java $MIN_JAVA+ missing (install.sh installs openjdk-21)"
command -v mvn >/dev/null && ok "Maven $(mvn -v 2>/dev/null | head -1 | awk '{print $3}')" || warn "Maven missing (install.sh installs it)"
nv=$(node_version); version_ge "$nv" "$MIN_NODE" && ok "Node $nv" || fail "Node $MIN_NODE+ needed (found $nv). Install Node 22 LTS: https://github.com/nodesource/distributions"
pv=$(pg_major); if ((pv >= MIN_PG)); then ok "PostgreSQL $pv on port $(pg_port) (a separate database and user will be created)"
elif ((pv > 0)); then fail "PostgreSQL $pv is too old ($MIN_PG+ needed)"; else warn "PostgreSQL missing (install.sh installs it)"; fi
if grep -q 1 <<<"$(sudo -u postgres psql -tAc "select 1 from pg_database where datname='$DB_NAME'" 2>/dev/null)"; then
  warn "database $DB_NAME already exists (fine on a re-run; otherwise choose DB_NAME=...)"
fi
id "$APP_USER" &>/dev/null && warn "user $APP_USER already exists (fine on a re-run)"
[[ -d $APP_HOME ]] && warn "$APP_HOME already exists (fine on a re-run)"

step "Firewall"
if command -v ufw >/dev/null && grep -q "Status: active" <<<"$(ufw status)"; then
  grep -qE "^(80|443|Nginx)" <<<"$(ufw status)" && ok "ufw allows web traffic" || warn "ufw is active: allow 80 and 443 (sudo ufw allow 'Nginx Full')"
elif systemctl is-active --quiet firewalld; then
  services=$(firewall-cmd --list-services 2>/dev/null); ports=$(firewall-cmd --list-ports 2>/dev/null)
  if [[ " $services " == *" http "* && " $services " == *" https "* ]] || [[ " $ports " == *"80/tcp"* && " $ports " == *"443/tcp"* ]]; then
    ok "firewalld allows web traffic"
  else warn "firewalld: allow web traffic (sudo firewall-cmd --permanent --add-service={http,https} && sudo firewall-cmd --reload)"; fi
  ok "firewalld: ports $BACKEND_PORT and $WEB_PORT stay closed (they listen on 127.0.0.1 only anyway)"
else echo "  no ufw or firewalld active"; fi

echo
if ((problems == 0)); then green "Ready: sudo ./deploy/install.sh"
else red "$problems problem(s) to fix before installing."; exit 1; fi
