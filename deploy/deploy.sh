#!/usr/bin/env bash
# Runs on the VPS. Builds the checked out commit in its own folder, then points
# "current" at it. The running site is untouched until the build has succeeded.
set -euo pipefail

APP=/var/www/ragday27
PORT=3027
KEEP=3

sha=$(git -C "$APP/repo" rev-parse --short HEAD)
release="$APP/releases/$(date +%Y%m%d%H%M%S)-$sha"
previous=$(readlink -f "$APP/current" || true)
live=0

cleanup() {
  if [ "$live" -eq 0 ]; then
    rm -rf "$release"
  fi
}
trap cleanup EXIT

mkdir -p "$release"
git -C "$APP/repo" archive HEAD | tar -x -C "$release"
# Next.js reads this file both while building and while running.
ln -s "$APP/shared/.env" "$release/.env.production.local"

cd "$release"
npm ci --no-audit --no-fund
npm run build

ln -sfn "$release" "$APP/current"
sudo systemctl restart ragday27

if ! curl --silent --show-error --fail --output /dev/null --max-time 20 \
  --retry 15 --retry-delay 2 --retry-all-errors "http://127.0.0.1:$PORT/"; then
  echo "New release does not answer on port $PORT."
  if [ -d "$previous" ]; then
    ln -sfn "$previous" "$APP/current"
    sudo systemctl restart ragday27
    echo "Rolled back to $previous"
  else
    live=1 # First deploy: keep the files so they can be inspected.
  fi
  exit 1
fi
live=1

# Release names start with a timestamp, so name order is age order.
find "$APP/releases" -mindepth 1 -maxdepth 1 -type d | sort | head -n -"$KEEP" | xargs -r rm -rf

echo "Deploy complete: $sha"
