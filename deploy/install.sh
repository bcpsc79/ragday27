#!/usr/bin/env bash
# Sets up ragday27 on the server, or updates the installed scripts. Run as root
# from this folder. Safe to run again.
#
#   ./install.sh                     everything except the public nginx site
#   ./install.sh ragday.example.com  also add the nginx site for this domain
set -euo pipefail

APP=/srv/ragday27
domain=${1:-}
cd "$(dirname "$0")"
[ "$(id -u)" -eq 0 ] || {
  echo "run as root" >&2
  exit 1
}

# Stop before changing anything if the server is not as expected.
/usr/bin/node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' ||
  {
    echo "Node 22 or newer is needed at /usr/bin/node" >&2
    exit 1
  }
nginx -t -q
if [ ! -d "$APP" ]; then
  if ss -ltnH | grep -qE ':(3027|3028)\b'; then
    echo "Port 3027 or 3028 is already in use" >&2
    exit 1
  fi
fi

id ragday27 >/dev/null 2>&1 ||
  useradd --system --create-home --home-dir /home/ragday27 --shell /bin/bash ragday27

install -d -o root -g root -m 755 "$APP"
install -d -o ragday27 -g ragday27 -m 755 "$APP/releases" "$APP/slots"
install -d -o root -g ragday27 -m 750 "$APP/shared"
[ -e "$APP/shared/env" ] || install -o root -g ragday27 -m 640 /dev/null "$APP/shared/env"

install -m 755 ragday27-deploy /usr/local/bin/ragday27-deploy
install -m 755 ragday27-switch ragday27-site ragday27-health /usr/local/sbin/
install -m 644 ragday27@.service ragday27-health.service ragday27-health.timer /etc/systemd/system/
visudo -c -q -f sudoers
install -m 440 sudoers /etc/sudoers.d/ragday27
systemctl daemon-reload
systemctl enable --now --quiet ragday27-health.timer

# nginx is shared: if the new files are rejected, take them out again.
added=()
add_nginx_file() { # source destination
  if [ ! -e "$2" ]; then
    install -m 644 "$1" "$2"
    added+=("$2")
  fi
}
check_nginx() {
  if ! nginx -t -q; then
    rm -f "${added[@]}"
    echo "nginx rejected the new files; removed them" >&2
    exit 1
  fi
}

upstream=$(mktemp)
echo "upstream ragday27_backend { server 127.0.0.1:3027; }" >"$upstream"
add_nginx_file "$upstream" /etc/nginx/conf.d/ragday27_upstream.conf
rm -f "$upstream"
add_nginx_file nginx-ragday27-limits.conf /etc/nginx/conf.d/ragday27-limits.conf

if [ -n "$domain" ]; then
  [[ "$domain" =~ ^[A-Za-z0-9.-]+$ ]] || {
    echo "invalid domain" >&2
    exit 1
  }
  site=$(mktemp)
  sed "s/RAGDAY_DOMAIN/$domain/" nginx-ragday27.conf >"$site"
  add_nginx_file "$site" /etc/nginx/sites-available/ragday27.conf
  rm -f "$site"
  if [ ! -e /etc/nginx/sites-enabled/ragday27.conf ]; then
    ln -s /etc/nginx/sites-available/ragday27.conf /etc/nginx/sites-enabled/ragday27.conf
    added+=(/etc/nginx/sites-enabled/ragday27.conf)
  fi
fi

check_nginx
systemctl reload nginx
echo "ragday27 installed."
