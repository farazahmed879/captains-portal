#!/usr/bin/env bash
# Deploy or update the app on the server: pulls the latest code, rebuilds and restarts.
#   bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"
DEPLOY_DIR="$(pwd)"

for f in .env ../backend/.env; do
  if [ ! -f "$f" ]; then
    echo "Missing deploy/$f. See deploy/README.md." >&2
    exit 1
  fi
done
set -a; . ./.env; set +a
BACKUP_DIR="${BACKUP_HOST_DIR:-/var/backups/captains-portal}"

echo "==> Backup folders in $BACKUP_DIR"
mkdir -p "$BACKUP_DIR/app" "$BACKUP_DIR/mongodump"
chown 1000:1000 "$BACKUP_DIR/app" # the API runs as the container's `node` user (uid 1000)
chmod 700 "$BACKUP_DIR/app" "$BACKUP_DIR/mongodump"

echo "==> Latest code"
git -C .. pull --ff-only

echo "==> Build and start (the first build takes a few minutes)"
docker compose -f docker-compose.prod.yml up -d --build

echo "==> Nightly database dump at 03:00 (server time)"
cat > /etc/cron.d/captains-portal-db-backup <<EOF
# Captains Portal: daily full database dump (see $DEPLOY_DIR/db-backup.sh)
0 3 * * * root bash $DEPLOY_DIR/db-backup.sh >> /var/log/captains-portal-db-backup.log 2>&1
EOF
chmod 644 /etc/cron.d/captains-portal-db-backup

echo "==> Remove old image layers"
docker image prune -f >/dev/null

docker compose -f docker-compose.prod.yml ps
echo
echo "Live at https://${DOMAIN}"
