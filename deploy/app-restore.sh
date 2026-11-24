#!/usr/bin/env bash
# Restores an app backup file into the server's database: e.g. the .json.gz.enc file from
# Google Drive or the backup e-mail (copy it to the server first with scp).
#   bash deploy/app-restore.sh /root/captains-portal-backup_2026-01-31_0200.json.gz.enc
# It shows what will change and asks for "yes", and saves the current data first.
set -euo pipefail
cd "$(dirname "$0")"

FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Usage: bash deploy/app-restore.sh <backup file>" >&2
  exit 1
fi
set -a; . ./.env; set +a
DIR="${BACKUP_HOST_DIR:-/var/backups/captains-portal}/app"
NAME="$(basename "$FILE")"

# The API container sees the server's backup folder as /app/backups.
if [ "$(realpath "$FILE")" != "$(realpath -m "$DIR/$NAME")" ]; then
  cp "$FILE" "$DIR/$NAME"
fi
chown 1000:1000 "$DIR/$NAME"

docker compose -f docker-compose.prod.yml exec -it backend node dist/scripts/backupRestore.js "/app/backups/$NAME"

echo "==> Restarting the API"
docker compose -f docker-compose.prod.yml restart backend
