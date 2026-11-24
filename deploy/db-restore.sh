#!/usr/bin/env bash
# Replaces the database with a dump made by db-backup.sh.
#   bash deploy/db-restore.sh /var/backups/captains-portal/mongodump/captains_portal_2026-01-31_030000.archive.gz
# Everything written after that dump is lost, so a fresh dump of the current data is taken first.
set -euo pipefail
cd "$(dirname "$0")"

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Usage: bash deploy/db-restore.sh <dump file>" >&2
  echo "Dumps: ls -lt \${BACKUP_HOST_DIR:-/var/backups/captains-portal}/mongodump" >&2
  exit 1
fi

read -r -p "Replace ALL current data with $(basename "$FILE")? Type yes: " answer
[ "$answer" = "yes" ] || { echo "Cancelled."; exit 1; }

echo "==> Safety dump of the current data first (named ..._before-restore)"
bash ./db-backup.sh before-restore

echo "==> Restoring"
docker compose -f docker-compose.prod.yml exec -T mongo sh -c \
  'mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --nsInclude "captains_portal.*" --drop --archive --gzip' \
  < "$FILE"

echo "==> Restarting the API"
docker compose -f docker-compose.prod.yml restart backend
echo "Restored $(basename "$FILE")."
