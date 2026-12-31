#!/usr/bin/env bash
# Installs Beko Travel on an Ubuntu/Debian server without Docker:
#   PostgreSQL database + Spring Boot backend + website (Node) as systemd services, nginx in front, HTTPS.
# Safe to run again: existing secrets, database and certificates are kept.
#
#   sudo git clone https://github.com/seadmustafa/mobility-logistics-system.git /var/www/bekotravel/app
#   cd /var/www/bekotravel/app && sudo ./deploy/check-server.sh && sudo ./deploy/install.sh
#
# Other ports or domain: sudo BACKEND_PORT=18081 WEB_PORT=13001 DOMAIN=bekotravel.al ./deploy/install.sh
source "$(dirname "$0")/common.sh"
need_root
command -v apt-get >/dev/null || die "this script supports Ubuntu/Debian (apt) only"

step "1/9 Checks"
port_ok_for "$BACKEND_PORT" "$BACKEND_UNIT" || die "backend port $BACKEND_PORT is taken: $(port_owner "$BACKEND_PORT")"
port_ok_for "$WEB_PORT" "$WEB_UNIT" || die "website port $WEB_PORT is taken: $(port_owner "$WEB_PORT")"
[[ $BACKEND_PORT != "$WEB_PORT" ]] || die "BACKEND_PORT and WEB_PORT must differ"
for p in 80 443; do
  owner=$(port_owner $p)
  [[ -z $owner || $owner == *nginx* ]] || die "port $p is held by something else than nginx: $owner"
done
[[ -z $(domain_conflicts) ]] || die "another nginx site already uses $DOMAIN: $(domain_conflicts)"
version_ge "$(node_version)" "$MIN_NODE" || die "Node $MIN_NODE+ needed (found $(node_version)). Install Node 22 LTS first: https://github.com/nodesource/distributions"
case $(readlink -f "$(command -v node)") in
  /root/* | /home/*) die "node is installed in a home folder (nvm?), which the service user cannot read. Install Node 22 system-wide (NodeSource)" ;;
esac
green "ports $BACKEND_PORT (backend) and $WEB_PORT (website) are free; nothing else uses $DOMAIN"

step "2/9 Packages"
pkgs=()
(($(java_major) >= MIN_JAVA)) || pkgs+=(openjdk-21-jdk-headless)
command -v mvn >/dev/null || pkgs+=(maven)
command -v nginx >/dev/null || pkgs+=(nginx)
command -v certbot >/dev/null || pkgs+=(certbot)
command -v psql >/dev/null || pkgs+=(postgresql)
command -v rsync >/dev/null || pkgs+=(rsync)
command -v curl >/dev/null || pkgs+=(curl)
if ((${#pkgs[@]})); then apt-get update -q && DEBIAN_FRONTEND=noninteractive apt-get install -yq "${pkgs[@]}"; fi
systemctl enable --now postgresql nginx >/dev/null
(($(pg_major) >= MIN_PG)) || die "PostgreSQL $MIN_PG+ needed (found $(pg_major))"

step "3/9 User and folders"
id "$APP_USER" &>/dev/null || useradd --system --home-dir "$APP_HOME" --shell /usr/sbin/nologin "$APP_USER"
install -d -o "$APP_USER" -g "$APP_USER" "$APP_HOME" "$APP_HOME/backend" "$APP_HOME/web" "$APP_HOME/.m2" "$APP_HOME/.npm"
install -d -m 750 -o root -g "$APP_USER" "$CONF_DIR"
chown -R "$APP_USER:$APP_USER" "$REPO_DIR"
grep -qx "$REPO_DIR" <<<"$(git config --system --get-all safe.directory || true)" || git config --system --add safe.directory "$REPO_DIR"
cat >"$CONF_FILE" <<EOF
# Written by deploy/install.sh; read by update.sh and backup.sh.
DOMAIN=\${DOMAIN:-$DOMAIN}
BACKEND_PORT=\${BACKEND_PORT:-$BACKEND_PORT}
WEB_PORT=\${WEB_PORT:-$WEB_PORT}
APP_USER=\${APP_USER:-$APP_USER}
APP_HOME=\${APP_HOME:-$APP_HOME}
DB_NAME=\${DB_NAME:-$DB_NAME}
DB_USER=\${DB_USER:-$DB_USER}
BACKUP_DIR=\${BACKUP_DIR:-$BACKUP_DIR}
ACME_ROOT=\${ACME_ROOT:-$ACME_ROOT}
EOF

step "4/9 Database"
ENV_FILE=$CONF_DIR/backend.env
if [[ -f $ENV_FILE ]]; then
  yellow "keeping the existing $ENV_FILE (secrets and database password unchanged)"
else
  db_password=$(openssl rand -hex 24)
  if grep -q 1 <<<"$(sudo -u postgres psql -tAc "select 1 from pg_roles where rolname='$DB_USER'")"; then
    sudo -u postgres psql -q -c "alter role $DB_USER with login password '$db_password'"
  else
    sudo -u postgres psql -q -c "create role $DB_USER with login password '$db_password'"
  fi
  grep -q 1 <<<"$(sudo -u postgres psql -tAc "select 1 from pg_database where datname='$DB_NAME'")" ||
    sudo -u postgres createdb -O "$DB_USER" -E UTF8 "$DB_NAME"

  echo "The first staff administrator (log in at https://$DOMAIN/admin):"
  read -rp "  username [admin]: " admin_user; admin_user=${admin_user:-admin}
  read -rp "  email: " admin_email
  while :; do
    read -rsp "  password (12+ characters): " admin_pass; echo
    read -rsp "  repeat: " admin_pass2; echo
    if [[ $admin_pass =~ [[:space:]\"\'\\\$] ]]; then red "  no spaces, quotes, \\ or \$ please, again"; continue; fi
    [[ ${#admin_pass} -ge 12 && $admin_pass == "$admin_pass2" ]] && break
    red "  too short or not the same, again"
  done

  umask 027
  cat >"$ENV_FILE" <<EOF
# Beko Travel backend, production. Readable by root and $APP_USER only. Never commit or share.
SPRING_PROFILES_ACTIVE=prod
SERVER_ADDRESS=127.0.0.1
SERVER_PORT=$BACKEND_PORT
DATABASE_URL=jdbc:postgresql://127.0.0.1:$(pg_port)/$DB_NAME
DATABASE_USERNAME=$DB_USER
DATABASE_PASSWORD=$db_password
JWT_SECRET=$(openssl rand -base64 48 | tr -d '\n')
TICKET_SIGNING_SECRET=$(openssl rand -base64 48 | tr -d '\n')
CORS_ALLOWED_ORIGINS=https://$DOMAIN,https://www.$DOMAIN
PUBLIC_SITE_URL=https://$DOMAIN
FLEET_ALLOW_OVERLAPPING_TRIPS=true

# Removed automatically after the first successful start.
INITIAL_ADMIN_USERNAME=$admin_user
INITIAL_ADMIN_EMAIL=$admin_email
INITIAL_ADMIN_PASSWORD=$admin_pass

# Weekly timetable (Thursday 14:50 CET): registrations of the vehicles of each line and the office code.
# Empty: the vehicle and office of the line's latest departure.
TIMETABLE_ITALY_VEHICLE=
TIMETABLE_FRANCE_VEHICLE=
TIMETABLE_OFFICE=

# Behind Cloudflare: ANALYTICS_COUNTRY_HEADER=CF-IPCountry
ANALYTICS_COUNTRY_HEADER=

# Fiscal receipts: keep false until registered on e-Fiskalizimi (see the backend README).
FISCAL_ENABLED=false
EOF
  umask 022
  chown root:"$APP_USER" "$ENV_FILE"; chmod 640 "$ENV_FILE"
  unset admin_pass admin_pass2 db_password
fi

step "5/9 Build (a few minutes)"
build_as() { sudo -u "$APP_USER" -H env HOME="$APP_HOME" npm_config_cache="$APP_HOME/.npm" "$@"; }
build_as bash -c "cd '$REPO_DIR/bus-reservation-backend' && mvn -q -B -DskipTests -Dmaven.repo.local='$APP_HOME/.m2/repository' package"
jars=("$REPO_DIR"/bus-reservation-backend/target/bus-reservation-backend-*.jar); jar=${jars[0]}
build_as bash -c "cd '$REPO_DIR/beko-travel-web' && npm ci --no-audit --no-fund && npm run build"
[[ -f $APP_HOME/backend/app.jar ]] && cp -p "$APP_HOME/backend/app.jar" "$APP_HOME/backend/app.jar.prev"
install -o "$APP_USER" -g "$APP_USER" -m 644 "$jar" "$APP_HOME/backend/app.jar"
rsync -a --delete --chown="$APP_USER:$APP_USER" "$REPO_DIR/beko-travel-web/.output/" "$APP_HOME/web/"

step "6/9 Services"
node_bin=$(command -v node)
cat >/etc/systemd/system/$BACKEND_UNIT.service <<EOF
[Unit]
Description=Beko Travel backend (Spring Boot)
After=network.target postgresql.service
Requires=postgresql.service

[Service]
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_HOME/backend
EnvironmentFile=$ENV_FILE
ExecStart=$(readlink -f "$(command -v java)") -Xms256m -Xmx512m -XX:+ExitOnOutOfMemoryError -jar $APP_HOME/backend/app.jar
SuccessExitStatus=143
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$APP_HOME/backend

[Install]
WantedBy=multi-user.target
EOF
cat >/etc/systemd/system/$WEB_UNIT.service <<EOF
[Unit]
Description=Beko Travel website (Node)
After=network.target

[Service]
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_HOME/web
Environment=NODE_ENV=production HOST=127.0.0.1 PORT=$WEB_PORT
ExecStart=$node_bin $APP_HOME/web/server/index.mjs
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable "$BACKEND_UNIT" "$WEB_UNIT" >/dev/null
systemctl restart "$BACKEND_UNIT" "$WEB_UNIT"
echo "waiting for the backend to start..."
wait_healthy "http://127.0.0.1:$BACKEND_PORT/actuator/health" 180 ||
  die "the backend did not start. See: journalctl -u $BACKEND_UNIT -n 100"
wait_healthy "http://127.0.0.1:$WEB_PORT/" 60 || die "the website did not start. See: journalctl -u $WEB_UNIT -n 100"
if grep -q '^INITIAL_ADMIN_PASSWORD=.' "$ENV_FILE"; then
  sed -i 's/^INITIAL_ADMIN_PASSWORD=.*/INITIAL_ADMIN_PASSWORD=/' "$ENV_FILE"
  green "administrator created; its password was removed from $ENV_FILE"
fi
green "backend on 127.0.0.1:$BACKEND_PORT and website on 127.0.0.1:$WEB_PORT are up"

step "7/9 nginx"
SITE=$(nginx_site_file)
CERT_DIR=/etc/letsencrypt/live/$DOMAIN
install -d "$ACME_ROOT"
# Listen on IPv6 too only when the server has it (nginx refuses [::] otherwise).
v6() { [[ -s /proc/net/if_inet6 ]] && echo "    listen [::]:$1;"; return 0; }
proxy_block() {
  cat <<EOF
    client_max_body_size 10m;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header X-Forwarded-Host \$host;

    location /.well-known/acme-challenge/ { root $ACME_ROOT; }
    # Only the public API; actuator and swagger stay internal.
    location /api/ { proxy_pass http://127.0.0.1:$BACKEND_PORT; proxy_read_timeout 60s; }
    location / { proxy_pass http://127.0.0.1:$WEB_PORT; }
EOF
}
write_site() {
  if [[ -f $CERT_DIR/fullchain.pem ]]; then
    cat >"$SITE" <<EOF
# Beko Travel, written by deploy/install.sh
server {
    listen 80;
$(v6 80)
    server_name $DOMAIN www.$DOMAIN;
    location /.well-known/acme-challenge/ { root $ACME_ROOT; }
    location / { return 301 https://$DOMAIN\$request_uri; }
}
server {
    listen 443 ssl;
$(v6 '443 ssl')
    server_name www.$DOMAIN;
    ssl_certificate $CERT_DIR/fullchain.pem;
    ssl_certificate_key $CERT_DIR/privkey.pem;
    return 301 https://$DOMAIN\$request_uri;
}
server {
    listen 443 ssl;
$(v6 '443 ssl')
    server_name $DOMAIN;
    ssl_certificate $CERT_DIR/fullchain.pem;
    ssl_certificate_key $CERT_DIR/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
$(proxy_block)
}
EOF
  else
    cat >"$SITE" <<EOF
# Beko Travel, written by deploy/install.sh (HTTP only until the certificate exists)
server {
    listen 80;
$(v6 80)
    server_name $DOMAIN www.$DOMAIN;
$(proxy_block)
}
EOF
  fi
  [[ -d /etc/nginx/sites-enabled ]] && ln -sfn "$SITE" /etc/nginx/sites-enabled/$DOMAIN.conf
  nginx -t -q || die "nginx configuration test failed; other sites were not touched, fix or remove $SITE"
  systemctl reload nginx
}
write_site

step "8/9 HTTPS certificate"
if [[ -f $CERT_DIR/fullchain.pem ]]; then
  green "certificate for $DOMAIN already exists"
else
  echo "Let's Encrypt asks for an email (expiry notices) and for you to accept its terms."
  certbot certonly --webroot -w "$ACME_ROOT" -d "$DOMAIN" -d "www.$DOMAIN" \
    --deploy-hook "systemctl reload nginx" ||
    die "no certificate. Check that $DOMAIN and www.$DOMAIN point to this server, then run install.sh again"
  write_site
fi

step "9/9 Daily database backup"
install -m 755 "$REPO_DIR/deploy/backup.sh" /usr/local/bin/beko-travel-backup
echo "30 2 * * * root /usr/local/bin/beko-travel-backup >>/var/log/beko-travel-backup.log 2>&1" >/etc/cron.d/beko-travel-backup

echo
green "Beko Travel is live: https://$DOMAIN  (staff: https://$DOMAIN/admin)"
echo "Update later with: cd $REPO_DIR && sudo ./deploy/update.sh"
