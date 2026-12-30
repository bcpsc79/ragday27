#!/bin/sh
# Whose copy is this? Usage, from a computer with SSH access:
#   sh deploy/watermark/trace.sh leaked.jpg user@server
set -e
code=$(ssh "$2" 'curl -s --data-binary @- http://127.0.0.1:3140/read' < "$1" | sed -n 's/.*"code": *\([0-9]*\).*/\1/p')
[ -n "$code" ] || { echo "No mark found."; exit 1; }
ssh "$2" "echo \"select name, person from gallery_viewers where code = $code;\" | docker exec -i ragday27-pg psql -h 127.0.0.1 -U ragday27 -d ragday27 -At" \
  | grep . || echo "Mark $code matches no account."
