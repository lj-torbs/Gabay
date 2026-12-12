#!/usr/bin/env bash
# Daily database backup for the production stack. Keeps 14 days.
#   cron:  15 3 * * *  cd /opt/gabay && ./scripts/backup.sh >> backups/backup.log 2>&1
# The dump holds encrypted user data. It is useless without DATA_ENCRYPTION_KEY, so keep a
# copy of that key somewhere separate (password manager), and copy dumps off this server.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
stamp="$(date +%Y%m%d-%H%M%S)"
file="backups/gabay-$stamp.sql.gz"
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T db \
  pg_dump -U gabay -d gabay --no-owner | gzip > "$file.tmp"
mv "$file.tmp" "$file"
chmod 600 "$file"
find backups -name 'gabay-*.sql.gz' -mtime +14 -delete
echo "$(date -Is) wrote $file ($(du -h "$file" | cut -f1))"
