#!/usr/bin/env bash
# Gives ragday27 its own bucket and key on the MinIO that already runs on this
# server. Run as root. It does not restart MinIO or touch other buckets.
#
#   bash minio.sh add ragday.example.com   safe to run again
#   bash minio.sh remove --yes             deletes every ragday27 photo
set -euo pipefail

CONTAINER=${MINIO_CONTAINER:-heems-minio}
ENV_FILE=${ENV_FILE:-/srv/ragday27/shared/env}
NAME=ragday27 # The bucket, the access key and its policy all use this name.
work=/tmp/ragday27-mc

mc() { docker exec -i "$CONTAINER" mc --config-dir "$work" "$@"; }
put() { docker exec -i "$CONTAINER" sh -c "cat > $work/$1"; }
die() {
  echo "ragday27: $*" >&2
  exit 1
}

action=${1:-}
case "$action" in
add)
  domain=${2:-}
  [[ "$domain" =~ ^[A-Za-z0-9.-]+$ ]] || die "use: minio.sh add <domain>"
  [ -f "$ENV_FILE" ] || die "$ENV_FILE is missing. Run install.sh first."
  ;;
remove)
  [ "${2:-}" = "--yes" ] ||
    die "this deletes every ragday27 photo. Add --yes to continue."
  ;;
*) die "use: minio.sh add <domain> | remove --yes" ;;
esac

# The admin login is read inside the container and the settings file is removed
# on exit, so nothing secret is printed or left behind.
trap 'docker exec "$CONTAINER" rm -rf "$work"' EXIT
docker exec "$CONTAINER" sh -c \
  "printf '%s\n%s\n' \"\$MINIO_ROOT_USER\" \"\$MINIO_ROOT_PASSWORD\" |
    mc --config-dir $work alias set local http://127.0.0.1:9000" >/dev/null

if [ "$action" = "remove" ]; then
  mc rb --force "local/$NAME"
  mc admin user remove local "$NAME"
  mc admin policy remove local "$NAME"
  echo "ragday27 photos and key removed."
  exit 0
fi

mc mb --ignore-existing "local/$NAME"

# Anyone with a file's address may read it, except under girls/ (girls-only
# photos) and incoming/ (uploads not yet sorted). Nobody may list the bucket.
put read.json <<EOF
{"Version":"2012-10-17","Statement":[{"Effect":"Allow",
"Principal":{"AWS":["*"]},"Action":["s3:GetObject"],
"Resource":["arn:aws:s3:::$NAME/avatars/*","arn:aws:s3:::$NAME/receipts/*",
"arn:aws:s3:::$NAME/products/*","arn:aws:s3:::$NAME/gallery/*",
"arn:aws:s3:::$NAME/thumbs/*"]}]}
EOF
mc anonymous set-json "$work/read.json" "local/$NAME"

# The app's key can read, add and delete files in this bucket and nothing else.
put app.json <<EOF
{"Version":"2012-10-17","Statement":[
{"Effect":"Allow","Action":["s3:GetBucketLocation"],
"Resource":["arn:aws:s3:::$NAME"]},
{"Effect":"Allow","Action":["s3:GetObject","s3:PutObject","s3:DeleteObject"],
"Resource":["arn:aws:s3:::$NAME/*"]}]}
EOF
mc admin policy create local "$NAME" "$work/app.json" # also updates it

# Keep the key already in the settings, so running this again changes nothing.
secret=$(sed -n 's/^MINIO_SECRET_KEY=//p' "$ENV_FILE" | tail -n 1)
[ -n "$secret" ] || secret=$(openssl rand -hex 20)
printf '%s\n%s\n' "$NAME" "$secret" | mc admin user add local >/dev/null
mc admin user info local "$NAME" | grep -qE "PolicyName: .*\b$NAME\b" ||
  mc admin policy attach local "$NAME" --user "$NAME"

setting() { # name value
  if grep -q "^$1=" "$ENV_FILE"; then
    sed -i "s|^$1=.*|$1=$2|" "$ENV_FILE"
  else
    printf '%s=%s\n' "$1" "$2" >>"$ENV_FILE"
  fi
}
# Start on a new line even if the file does not end with one.
[ -z "$(tail -c 1 "$ENV_FILE")" ] || echo >>"$ENV_FILE"
setting MINIO_ENDPOINT 127.0.0.1
setting MINIO_PORT 9000
setting MINIO_USE_SSL false
setting MINIO_ACCESS_KEY "$NAME"
setting MINIO_SECRET_KEY "$secret"
setting MINIO_BUCKET "$NAME"
setting CDN_PUBLIC_URL "https://$domain/media"

echo "ragday27 photo storage is ready. Restart or deploy the app to use it."
