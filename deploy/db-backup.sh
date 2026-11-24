#!/usr/bin/env bash
# Full dump of the database into <BACKUP_HOST_DIR>/mongodump, keeping DUMP_KEEP_DAYS days
# (a short-term copy for quick restores; the off-server copies are the app's Drive/e-mail backups).
# deploy.sh schedules this every night at 03:00 (server time); you can also run it by hand:
#   bash deploy/db-backup.sh
# Restore a dump with:  bash deploy/db-restore.sh <file>
set -euo pipefail
cd "$(dirname "$0")"
set -a; . ./.env; set +a

DIR="${BACKUP_HOST_DIR:-/var/backups/captains-portal}/mongodump"
KEEP_DAYS="${DUMP_KEEP_DAYS:-3}"
mkdir -p "$DIR"
chmod 700 "$DIR" # the dumps are not encrypted: root only

# Optional label (e.g. "before-restore") so special dumps never replace a regular one.
LABEL="${1:+_$1}"
FILE="$DIR/captains_portal_$(date +%Y-%m-%d_%H%M%S)${LABEL}.archive.gz"
docker compose -f docker-compose.prod.yml exec -T mongo sh -c \
  'mongodump --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db captains_portal --archive --gzip' \
  > "$FILE.partial"
mv "$FILE.partial" "$FILE"
chmod 600 "$FILE"

find "$DIR" -name 'captains_portal_*.archive.gz' -mtime +"$KEEP_DAYS" -delete
find "$DIR" -name '*.partial' -mmin +60 -delete

echo "$(date '+%F %T') saved $FILE ($(du -h "$FILE" | cut -f1))"
