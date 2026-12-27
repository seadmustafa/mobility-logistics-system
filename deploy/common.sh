# shellcheck shell=bash
# shellcheck disable=SC2034,SC1090
# Shared by check-server.sh, install.sh and update.sh. Not meant to be run on its own.
# Settings: environment variables, then /etc/beko-travel/deploy.conf (written by install.sh), then defaults.

set -euo pipefail

CONF_DIR=/etc/beko-travel
CONF_FILE=$CONF_DIR/deploy.conf
[[ -f $CONF_FILE ]] && source "$CONF_FILE"

DOMAIN=${DOMAIN:-bekotravel.al}
BACKEND_PORT=${BACKEND_PORT:-18080}
WEB_PORT=${WEB_PORT:-13000}
APP_USER=${APP_USER:-beko}
APP_HOME=${APP_HOME:-/var/www/bekotravel}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/bekotravel}
# Webroot for Let's Encrypt HTTP challenges: reuse the server's existing one when there is one.
if [[ -z ${ACME_ROOT:-} ]]; then
  if [[ -d /var/www/letsencrypt ]]; then ACME_ROOT=/var/www/letsencrypt; else ACME_ROOT=/var/www/certbot; fi
fi
DB_NAME=${DB_NAME:-beko_travel}
DB_USER=${DB_USER:-beko_travel}

REPO_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
BACKEND_UNIT=beko-backend
WEB_UNIT=beko-web
MIN_NODE=20.19.0
MIN_JAVA=21
MIN_PG=13

red() { printf '\033[31m%s\033[0m\n' "$*"; }
green() { printf '\033[32m%s\033[0m\n' "$*"; }
yellow() { printf '\033[33m%s\033[0m\n' "$*"; }
step() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
die() { red "ERROR: $*"; exit 1; }

need_root() { [[ $EUID -eq 0 ]] || die "run with sudo"; }

# Who listens on a TCP port ("" when free).
port_owner() { ss -Hltnp "sport = :$1" 2>/dev/null | head -1; }

# A port is fine when it is free, or already held by our own service (re-run / update).
port_ok_for() {
  local port=$1 unit=$2 owner
  owner=$(port_owner "$port")
  [[ -z $owner ]] && return 0
  local pid
  pid=$(systemctl show -p MainPID --value "$unit" 2>/dev/null || echo 0)
  [[ $pid != 0 && $owner == *"pid=$pid,"* ]]
}

version_ge() { [[ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -1)" == "$2" ]]; }

node_version() { command -v node >/dev/null && node -v | tr -d v || echo 0; }
java_major() {
  command -v java >/dev/null || { echo 0; return; }
  java -version 2>&1 | head -1 | sed -E 's/.*version "([0-9]+).*/\1/'
}
pg_major() {
  command -v psql >/dev/null || { echo 0; return; }
  sudo -u postgres psql -tAc "show server_version_num" 2>/dev/null | awk '{print int($1/10000)}' || echo 0
}
pg_port() { sudo -u postgres psql -tAc "show port" 2>/dev/null | tr -d ' ' || echo 5432; }

nginx_site_file() {
  if [[ -d /etc/nginx/sites-available ]]; then echo /etc/nginx/sites-available/$DOMAIN.conf
  else echo /etc/nginx/conf.d/$DOMAIN.conf; fi
}

# Other nginx sites that already claim our domain (excluding our own file).
domain_conflicts() {
  command -v nginx >/dev/null || return 0
  local ours; ours=$(nginx_site_file)
  { grep -rlsE "server_name[^;]*\b(www\.)?${DOMAIN//./\\.}\b" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null || true; } \
    | while read -r f; do [[ $(readlink -f "$f") == "$(readlink -f "$ours")" ]] || echo "$f"; done
  return 0
}

wait_healthy() {
  local url=$1 seconds=${2:-120}
  for ((i = 0; i < seconds; i += 3)); do
    curl -fsS -o /dev/null "$url" 2>/dev/null && return 0
    sleep 3
  done
  return 1
}
