#!/usr/bin/env bash
# One-time copy of the data from MongoDB Atlas into the Portainer stack's own database.
# Run it on the Droplet (as root) once the stack is up and captains-portal-mongo-1 is healthy:
#   bash portainer-import-from-atlas.sh
# It asks for the Atlas connection string without showing it (it never lands in the shell history),
# shows what is on both sides, asks for "yes", keeps a copy of anything already on the server,
# copies, then checks that every collection has the same number of documents as on Atlas.
# Atlas is only read, never changed. In Atlas → Network Access, allow this Droplet's IP first.
set -euo pipefail

MONGO="${MONGO_CONTAINER:-captains-portal-mongo-1}"
BACKEND="${BACKEND_CONTAINER:-captains-portal-backend-1}"
DEST_DB="captains_portal"

fail() { echo "❌ $*" >&2; exit 1; }

# --- 1. The server's database must be running ---
health="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$MONGO" 2>/dev/null || true)"
[ -n "$health" ] || fail "Container $MONGO not found. Deploy the stack in Portainer first (or set MONGO_CONTAINER)."
[ "$health" = "healthy" ] || fail "$MONGO is '$health', not healthy yet. Wait a minute and run this again."

# --- 2. Atlas address, typed without echo ---
# SRC_URI / CONFIRM can also come from the environment (for scripted runs and tests).
if [ -z "${SRC_URI:-}" ]; then
  read -rsp "Atlas connection string (hidden while you type/paste): " SRC_URI </dev/tty
  echo
fi
case "$SRC_URI" in mongodb://*|mongodb+srv://*) ;; *) fail "That does not look like a MongoDB connection string." ;; esac
# Database name = the part after the last "/" and before "?"
SRC_DB="${SRC_URI##*/}"
SRC_DB="${SRC_DB%%\?*}"
if [ -z "$SRC_DB" ] || [[ "$SRC_DB" == *@* ]]; then
  fail "Add the database name to the address, e.g. ...mongodb.net/captains_portal"
fi

# Counts per collection, one "name count" per line, sorted. The address is passed as an
# environment variable to the container, not on the command line.
COUNT_JS='db.getCollectionNames().sort().forEach(c => print(c + " " + db.getCollection(c).countDocuments()))'
src_counts() {
  docker exec -e SRC_URI="$SRC_URI" "$MONGO" sh -c 'mongosh --quiet "$SRC_URI" --eval "$1"' _ "$COUNT_JS"
}
dest_counts() {
  docker exec "$MONGO" sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin "$1" --eval "$2"' _ "$DEST_DB" "$COUNT_JS"
}

echo "==> Reading Atlas ($SRC_DB)"
SRC="$(src_counts)" || fail "Could not read from Atlas. Check the address/password and that Atlas → Network Access allows this IP."
[ -n "$SRC" ] || fail "Atlas database '$SRC_DB' has no collections. Check the database name in the address."
DEST="$(dest_counts || true)"

echo
echo "Atlas ($SRC_DB):"
echo "$SRC" | sed 's/^/   /'
echo "This server ($DEST_DB) now:"
if [ -n "$DEST" ]; then echo "$DEST" | sed 's/^/   /'; else echo "   (empty)"; fi
echo
answer="${CONFIRM:-}"
[ -n "$answer" ] || read -r -p "Copy Atlas into this server, replacing the collections above? Type yes: " answer </dev/tty
[ "$answer" = "yes" ] || { echo "Cancelled. Nothing was changed."; exit 1; }

# --- 3. Keep what is already on the server (kept in the mongo_config volume) ---
if [ -n "$DEST" ]; then
  stamp="$(date +%Y-%m-%d_%H%M%S)"
  safety="/data/configdb/before-atlas-import_${stamp}.archive.gz"
  echo "==> Saving the server's current data to $safety (inside $MONGO)"
  docker exec "$MONGO" sh -c 'mongodump --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$1" --gzip --archive="$2"' _ "$DEST_DB" "$safety"
fi

# --- 4. Copy ---
echo "==> Copying (this can take a minute)"
docker exec -e SRC_URI="$SRC_URI" "$MONGO" sh -c 'mongodump --quiet --uri="$SRC_URI" --archive' \
  | docker exec -i "$MONGO" sh -c 'mongorestore --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --archive --drop --nsFrom="$1.*" --nsTo="$2.*"' _ "$SRC_DB" "$DEST_DB"

# --- 5. Check ---
AFTER="$(dest_counts)"
echo
printf '   %-24s %10s %10s\n' "collection" "Atlas" "server"
ok=1
while read -r name n; do
  [ -n "$name" ] || continue
  m="$(echo "$AFTER" | awk -v c="$name" '$1 == c { print $2 }')"
  mark="✓"
  if [ "$n" != "${m:-0}" ]; then mark="✗"; ok=0; fi
  printf '   %-24s %10s %10s  %s\n' "$name" "$n" "${m:-0}" "$mark"
done <<< "$SRC"
echo

echo "==> Restarting the API"
docker restart "$BACKEND" >/dev/null

if [ "$ok" = 1 ]; then
  echo "✅ Done: every collection matches Atlas. Sign in with your usual account and check, then remove this IP from Atlas → Network Access."
else
  fail "Some collections do not match (✗ above). Nothing on Atlas was changed; run this again or send the output."
fi
