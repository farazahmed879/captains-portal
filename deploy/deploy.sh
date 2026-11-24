#!/usr/bin/env bash
# Deploy or update the app on the server: pulls the latest code, rebuilds and restarts.
#   bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"

for f in .env ../backend/.env; do
  if [ ! -f "$f" ]; then
    echo "Missing deploy/$f. See deploy/README.md." >&2
    exit 1
  fi
done

echo "==> Latest code"
git -C .. pull --ff-only

echo "==> Build and start (the first build takes a few minutes)"
docker compose -f docker-compose.prod.yml up -d --build

echo "==> Remove old image layers"
docker image prune -f >/dev/null

docker compose -f docker-compose.prod.yml ps
echo
echo "Live at https://$(grep -E '^DOMAIN=' .env | cut -d= -f2)"
