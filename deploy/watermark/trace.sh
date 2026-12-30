#!/bin/sh
# Whose copy is this? Usage, from a computer with SSH access:
#   sh deploy/watermark/trace.sh leaked.jpg user@server [key file]
set -e
key=${3:+-i $3}
# Kept separate, so a failed login is not reported as a photo with no mark.
found=$(ssh $key "$2" 'curl -sf --data-binary @- http://127.0.0.1:3140/read' < "$1")
code=$(echo "$found" | sed -n 's/.*"code": *\([0-9]*\).*/\1/p')
[ -n "$code" ] || { echo "No mark found."; exit 1; }
ssh $key "$2" "echo \"select name, person from gallery_viewers where code = $code;\" | docker exec -i ragday27-pg psql -h 127.0.0.1 -U ragday27 -d ragday27 -At" \
  | grep . || echo "Mark $code matches no account."
