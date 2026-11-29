# Deploying to the VPS

A push to `main` runs `.github/workflows/deploy.yml`. It signs in to the server
over SSH, pulls the code and runs `deploy/deploy.sh`. nginx passes requests to
the app on `127.0.0.1:3027`. The database stays on Supabase.

The server holds:

```
/var/www/ragday27/
  repo/         git checkout
  releases/     one folder per build, newest three kept
  current       link to the release being served
  shared/.env   secrets
```

## One time, on the server

Replace `ragday.example.com` with the real domain everywhere, and point its DNS
`A` record at the server first.

1. **Check what is already there.** Next.js needs Node 20.9 or newer at
   `/usr/bin/node`, and port 3027 must be free (this command prints nothing).

   ```bash
   /usr/bin/node -v
   sudo ss -ltnp | grep ':3027'
   ```

   If Node is missing, install the current LTS from NodeSource. If an older
   version is there, check what else uses it before upgrading.

2. **Folders.** The `deploy` user already exists if another app on this server
   uses it. Otherwise: `sudo adduser --disabled-password deploy`.

   ```bash
   sudo mkdir -p /var/www/ragday27/releases /var/www/ragday27/shared
   sudo chown -R deploy:deploy /var/www/ragday27
   ```

3. **Let the server read the private repository.**

   ```bash
   sudo -iu deploy
   mkdir -p ~/.ssh && chmod 700 ~/.ssh
   ssh-keygen -t ed25519 -N "" -f ~/.ssh/ragday27_repo
   cat >> ~/.ssh/config <<'EOF'
   Host github-ragday27
     HostName github.com
     User git
     IdentityFile ~/.ssh/ragday27_repo
     IdentitiesOnly yes
   EOF
   cat ~/.ssh/ragday27_repo.pub
   ```

   Add the printed line on GitHub: repository **Settings**, **Deploy keys**,
   without write access. Then:

   ```bash
   git clone github-ragday27:bcpsc79/ragday27.git /var/www/ragday27/repo
   ```

4. **Secrets.** Still as `deploy`, create the file with the names from
   `.env.example` and fill it in.

   ```bash
   cp /var/www/ragday27/repo/.env.example /var/www/ragday27/shared/.env
   chmod 600 /var/www/ragday27/shared/.env
   nano /var/www/ragday27/shared/.env
   exit
   ```

   Set `NEXT_PUBLIC_SITE_URL=https://ragday.example.com`. Values starting with
   `NEXT_PUBLIC_` are fixed at build time, so deploy again after changing one.

5. **Service.**

   ```bash
   cd /var/www/ragday27/repo
   sudo cp deploy/ragday27.service /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable ragday27
   echo 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart ragday27' |
     sudo tee /etc/sudoers.d/ragday27
   sudo chmod 440 /etc/sudoers.d/ragday27
   sudo visudo -c
   ```

6. **First deploy.**

   ```bash
   sudo -iu deploy bash /var/www/ragday27/repo/deploy/deploy.sh
   ```

7. **nginx and HTTPS.** Copy once; certbot edits the installed file afterwards.

   ```bash
   sudo cp deploy/ragday27-ratelimit.conf /etc/nginx/conf.d/
   sudo cp deploy/nginx-ragday27.conf /etc/nginx/sites-available/ragday27
   sudo nano /etc/nginx/sites-available/ragday27   # set server_name
   sudo ln -s /etc/nginx/sites-available/ragday27 /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d ragday.example.com
   ```

   If nginx or certbot is missing:
   `sudo apt install nginx certbot python3-certbot-nginx`. In the Hostinger
   panel and `ufw`, ports 22, 80 and 443 must be open.

## One time, outside the server

1. **A key for GitHub Actions.** On your own computer:

   ```bash
   ssh-keygen -t ed25519 -N "" -f ragday27_actions
   ```

   Add the contents of `ragday27_actions.pub` to
   `/home/deploy/.ssh/authorized_keys` on the server.

2. **Repository secrets** (**Settings**, **Secrets and variables**,
   **Actions**): `VPS_HOST`, `VPS_USER` (`deploy`), `VPS_SSH_KEY` (the whole
   private file). Then delete both key files from your computer.

3. **Supabase.** Authentication, URL Configuration: set the Site URL to the
   domain and add `https://ragday.example.com/**` to the redirect URLs.

4. **First admin**, if not made yet (on the server):

   ```bash
   cd /var/www/ragday27/current
   sudo -u deploy node --env-file=.env.production.local \
     scripts/create-admin.mjs you@example.com "Your Name"
   ```

## When something breaks

```bash
sudo systemctl status ragday27
sudo journalctl -u ragday27 -n 100 --no-pager
```

A failed build leaves the running site as it was. A release that does not answer
is rolled back. To go back by hand:

```bash
ls /var/www/ragday27/releases
sudo -u deploy ln -sfn /var/www/ragday27/releases/<name> /var/www/ragday27/current
sudo systemctl restart ragday27
```

Changes to the files in `deploy/` other than `deploy.sh` are not applied by a
push. Copy them to the server again by hand.
