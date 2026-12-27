#!/usr/bin/env bash
# Daily PostgreSQL dump of the Beko Travel database (installed as /usr/local/bin/beko-travel-backup and run by
# cron at 02:30). Keeps 14 days. Copy the folder off the server now and then.
set -euo pipefail
[[ -f /etc/beko-travel/deploy.conf ]] && source /etc/beko-travel/deploy.conf
APP_HOME=${APP_HOME:-/opt/beko-travel}
DB_NAME=${DB_NAME:-beko_travel}
dir=$APP_HOME/backups
file=$dir/$DB_NAME-$(date +%Y%m%d-%H%M).dump
install -d -m 700 -o postgres -g postgres "$dir"
sudo -u postgres pg_dump -Fc "$DB_NAME" -f "$file"
find "$dir" -name "$DB_NAME-*.dump" -mtime +14 -delete
echo "$(date -Is) backup $file ($(du -h "$file" | cut -f1))"
# Restore: sudo -u postgres pg_restore --clean --if-exists -d $DB_NAME <file>
