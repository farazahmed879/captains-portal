#!/usr/bin/env bash
# One-time move of the data from MongoDB Atlas into the database on this server.
#   bash deploy/import-from-atlas.sh 'mongodb+srv://USER:<YOUR_PASSWORD>@cluster0.xxxxx.mongodb.net/captains_portal'
# Put the address in single quotes. In Atlas > Network Access, allow this server's IP first.
# Existing collections on this server with the same names are replaced.
set -euo pipefail
cd "$(dirname "$0")"

SRC_URI="${1:-}"
if [ -z "$SRC_URI" ]; then
  echo "Usage: bash deploy/import-from-atlas.sh '<Atlas connection string with the database name>'" >&2
  exit 1
fi
# Database name = the part after the last "/" and before "?"
SRC_DB="${SRC_URI##*/}"
SRC_DB="${SRC_DB%%\?*}"
if [ -z "$SRC_DB" ] || [[ "$SRC_DB" == *@* ]]; then
  echo "Add the database name to the address, e.g. ...mongodb.net/captains_portal" >&2
  exit 1
fi

read -r -p "Copy database '$SRC_DB' from Atlas into this server (replacing same-named collections)? Type yes: " answer
[ "$answer" = "yes" ] || { echo "Cancelled."; exit 1; }

COMPOSE="docker compose -f docker-compose.prod.yml"
echo "==> Copying (this can take a minute)"
# The address is passed as an argument, not typed into the command string.
$COMPOSE exec -T mongo sh -c 'mongodump --quiet --uri="$1" --archive' _ "$SRC_URI" \
  | $COMPOSE exec -T mongo sh -c \
    'mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --drop --nsFrom="$1.*" --nsTo="captains_portal.*"' _ "$SRC_DB"

echo "==> Restarting the API"
$COMPOSE restart backend
echo "Done. Sign in and check your data, then you can remove this server's IP from Atlas."
