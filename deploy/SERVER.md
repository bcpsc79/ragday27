# The server

A push to `main` runs `.github/workflows/deploy.yml`. GitHub builds the site and
sends the build to the server over SSH. The server never builds and never reads
the repository. The database stays on Supabase.

The server also runs other sites. ragday27 is separate from them:

| Thing | ragday27 uses |
|---|---|
| User | `ragday27`, which can run only the deploy script over SSH |
| Folder | `/srv/ragday27` |
| Services | `ragday27@3027`, `ragday27@3028` (systemd, one runs at a time) |
| nginx | `conf.d/ragday27*.conf`, `sites-available/ragday27.conf` |
| Limits | 1 CPU core, 800 MB memory, lower priority than other sites |

A deploy starts the new build on the spare port, checks `/`, `/join` and
`/expenses`, points nginx at it and stops the old one. If a check fails, the live
site is not changed.

```
/srv/ragday27/
  releases/    one folder per build, newest three kept
  slots/       links from each port to the release it runs
  shared/env   secrets, readable by root and the app
```

## Photos

Receipt and profile photos are kept in the MinIO that already runs on the
server, in a bucket and key named `ragday27`. The other bucket is not touched.
The database stores only each photo's address, `https://<domain>/media/...`,
which nginx reads from the bucket.

The photos are on the server's disk only. Nothing backs them up.

## Gallery

Gallery photos sit in the same bucket under `gallery/` and `thumbs/`. There is no
limit on how many; uploads pause only when the disk has less than 10 GB free
(`KEEP_FREE` in `lib/storage.ts`). Nothing backs the photos up.

Before the gallery code is deployed the first time:

1. Apply `supabase/migrations/20261224020000_gallery.sql`, then
   `20261224030000_gallery_student_folders.sql` and
   `20261224040000_gallery_captions_feed.sql` (see `stack.md`).
2. In the installed nginx file, add `gallery|thumbs` and `avif` to the `/media/` line and add
   the gallery `location` block from `nginx-ragday27.conf`. Then run
   `nginx -t && systemctl reload nginx`.

## Turning it off

On the server, as root:

```bash
ragday27-site off          # stop it, keep everything
ragday27-site on           # start it again
ragday27-site remove --yes # delete everything it added
```

`remove` leaves the photos. To delete them and the key, run
`bash minio.sh remove --yes` from a copy of this folder.

While it is off, deploys are refused. After removing it, also disable the
workflow in GitHub and delete the repository secrets.

## Day to day

```bash
ragday27-site status
journalctl -u 'ragday27@*' -n 100 --no-pager
journalctl -u ragday27-health -n 50 --no-pager   # automatic restarts
```

`ragday27-health.timer` checks the live app every minute and restarts it if it
gives no answer three times in a row. At 800 MB the app is killed and starts
again by itself.

To go back to an earlier build: GitHub, **Actions**, **Deploy to VPS**, **Run
workflow**, and enter the release name shown by `ragday27-site status`.

## Setting up a server

1. Copy this folder to the server and run `bash install.sh` as root. It needs
   Node 22 or newer, nginx, and ports 3027 and 3028 free.
2. Fill `/srv/ragday27/shared/env` with the names in `.env.example`.
3. Make an SSH key pair. Put the public half in
   `/home/ragday27/.ssh/authorized_keys`, starting the line with
   `restrict,command="/usr/local/bin/ragday27-deploy" `.
4. In the repository, under **Settings**, **Secrets and variables**,
   **Actions**:

   | Kind | Name | Value |
   |---|---|---|
   | Secret | `VPS_HOST` | server address |
   | Secret | `VPS_SSH_KEY` | private half of the key |
   | Secret | `VPS_KNOWN_HOSTS` | the address, then the server's `/etc/ssh/ssh_host_ed25519_key.pub` |
   | Variable | `NEXT_PUBLIC_SUPABASE_URL` | from Supabase |
   | Variable | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | from Supabase |
   | Variable | `SITE_URL` | `https://` and the domain, once it works |

## Adding the domain

1. Point the domain's DNS `A` record at the server.
2. On the server, in a copy of this folder:

   ```bash
   bash install.sh ragday.example.com
   certbot --nginx -d ragday.example.com
   ```

3. Set up photo storage: `bash minio.sh add ragday.example.com`.
4. Set the `SITE_URL` variable and run the workflow again.
5. Supabase, Authentication, URL Configuration: set the Site URL to the domain
   and add `https://ragday.example.com/**` to the redirect URLs.

## Changing these files

A push updates only the app. After changing a script, the service or the sudo
rules, copy this folder to the server and run `bash install.sh` again. nginx
files are installed only if missing, so edit those on the server.

When the gallery becomes static, hearts move to Lyket (lyket.dev). The working
client is in commit 47d1913 (`lib/lyket.ts`); `LYKET_PUBLIC_API` is already in
the server env.
