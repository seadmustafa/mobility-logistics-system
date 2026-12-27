#!/usr/bin/env bash
# Pulls the latest main from GitHub, rebuilds and restarts. If the new backend does not become healthy,
# the previous version is put back.
#   cd /var/www/bekotravel/app && sudo ./deploy/update.sh
source "$(dirname "$0")/common.sh"
need_root
[[ -f $CONF_FILE ]] || die "not installed yet: run deploy/install.sh"

step "Backup before the update"
/usr/local/bin/beko-travel-backup

step "Pull"
sudo -u "$APP_USER" -H git -C "$REPO_DIR" pull --ff-only
sudo -u "$APP_USER" -H git -C "$REPO_DIR" log --oneline -1

step "Build"
build_as() { sudo -u "$APP_USER" -H env HOME="$APP_HOME" npm_config_cache="$APP_HOME/.npm" "$@"; }
build_as bash -c "cd '$REPO_DIR/bus-reservation-backend' && mvn -q -B -DskipTests -Dmaven.repo.local='$APP_HOME/.m2/repository' package"
build_as bash -c "cd '$REPO_DIR/beko-travel-web' && npm ci --no-audit --no-fund && npm run build"
jars=("$REPO_DIR"/bus-reservation-backend/target/bus-reservation-backend-*.jar); jar=${jars[0]}

step "Backend"
cp -p "$APP_HOME/backend/app.jar" "$APP_HOME/backend/app.jar.prev"
install -o "$APP_USER" -g "$APP_USER" -m 644 "$jar" "$APP_HOME/backend/app.jar"
systemctl restart "$BACKEND_UNIT"
if ! wait_healthy "http://127.0.0.1:$BACKEND_PORT/actuator/health" 180; then
  red "new backend is not healthy, putting the previous version back"
  cp -p "$APP_HOME/backend/app.jar.prev" "$APP_HOME/backend/app.jar"
  systemctl restart "$BACKEND_UNIT"
  die "update failed (website left unchanged). See: journalctl -u $BACKEND_UNIT -n 200"
fi

step "Website"
rm -rf "$APP_HOME/web.prev"
cp -a "$APP_HOME/web" "$APP_HOME/web.prev"
rsync -a --delete --chown="$APP_USER:$APP_USER" "$REPO_DIR/beko-travel-web/.output/" "$APP_HOME/web/"
systemctl restart "$WEB_UNIT"
if ! wait_healthy "http://127.0.0.1:$WEB_PORT/" 60; then
  red "new website is not healthy, putting the previous version back"
  rsync -a --delete "$APP_HOME/web.prev/" "$APP_HOME/web/"
  systemctl restart "$WEB_UNIT"
  die "website update failed. See: journalctl -u $WEB_UNIT -n 200"
fi

green "Updated: https://$DOMAIN"
