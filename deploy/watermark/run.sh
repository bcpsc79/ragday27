#!/bin/sh
# On the server, from this folder: build the watermark service and (re)start it.
set -e
docker build -t ragday27-wm .
docker rm -f ragday27-wm 2>/dev/null || true
docker run -d --name ragday27-wm --restart unless-stopped \
  -p 127.0.0.1:3140:8000 --cpus 1.5 --memory 2g \
  -e CACHE=/cache -v ragday27-wm-cache:/cache ragday27-wm
