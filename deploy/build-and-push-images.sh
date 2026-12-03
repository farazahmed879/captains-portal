#!/usr/bin/env bash
# Builds the three images for the Portainer stack on this computer and pushes them to Docker Hub,
# so the Droplet only downloads them (no slow builds on a 1 GB server).
#   bash deploy/build-and-push-images.sh            (needs `docker login` once)
# Each image is tagged with the current git commit and with "latest". The stack uses "latest"
# unless IMAGE_TAG is set in Portainer, so a release can be pinned or rolled back by commit.
set -euo pipefail
# Git Bash on Windows rewrites arguments that start with "/" into Windows paths
# (NEXT_PUBLIC_API_URL=/api became C:/Program Files/Git/api). Turn that off.
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."

REPO="${DOCKER_REPO:-farazshaikh879}"
TAG="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "❌ Commit your changes first: images are tagged with the commit they were built from." >&2
  exit 1
fi

build() { # name context [extra docker build args...]
  local name="$1" ctx="$2"; shift 2
  echo "==> $REPO/$name:$TAG"
  docker build --platform linux/amd64 -t "$REPO/$name:$TAG" -t "$REPO/$name:latest" "$@" "$ctx"
}

build captains-portal-api backend
# The web app calls the API at /api on its own address (Caddy routes it), so one image fits any domain.
build captains-portal-web frontend --build-arg NEXT_PUBLIC_API_URL=/api
build captains-portal-caddy deploy/portainer -f deploy/portainer/Dockerfile.caddy

for name in captains-portal-api captains-portal-web captains-portal-caddy; do
  docker push "$REPO/$name:$TAG"
  docker push "$REPO/$name:latest"
done

echo "✅ Pushed $TAG. In Portainer: Stacks → captains-portal → Pull and redeploy (re-pull images)."
