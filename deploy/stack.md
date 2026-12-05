# Database stack on the server

Three Docker containers on the network `ragday27-net`, all bound to 127.0.0.1.
They replace Supabase cloud and use the same open source parts, so the app code
did not change. HEEMS does not use any of them.

| Container | Image | Port | Memory cap |
|---|---|---|---|
| `ragday27-pg` | postgres:16-alpine | 5433 | 384 MB |
| `ragday27-auth` | supabase/gotrue:v2.170.0 | 9999 | 128 MB |
| `ragday27-rest` | postgrest/postgrest:v12.2.12 | 3100 | 128 MB |

nginx sends `/rest/v1/` to PostgREST and `/auth/v1/` to GoTrue
(`nginx-ragday27.conf`). Password reset emails go through Mailtrap SMTP
(`live.smtp.mailtrap.io`, user `api`, the Mailtrap token as password) using the
template `ragday27-recovery.html`, installed at
`/etc/nginx/ragday27-mail/recovery.html`.

The containers are created by `ragday27-stack` (installed in `/usr/local/sbin`), which
holds every setting in one place: `ragday27-stack auth`, `rest`, `pg` or `all`.
It never recreates Postgres once it exists. Edit the script, copy it over, and
run it for the part you changed.

Secrets are in `/srv/ragday27/shared/stack.env` and `pg.env` (root only):
the JWT secret, the two role passwords, and the `anon` and `service_role` keys
signed with that secret.

Backups: `ragday27-backup` runs at 02:17 from `/etc/cron.d/ragday27-backup`
and keeps 14 dumps in `/srv/ragday27/backups`. Copy them off the server before
the event, because they live on the same disk as the database.

Switch off: `docker stop ragday27-rest ragday27-auth ragday27-pg`.
Remove completely: `docker rm` the three, `docker network rm ragday27-net`,
`docker volume rm ragday27_pgdata`.

New migration: `docker exec -i ragday27-pg psql -U ragday27 -d ragday27 -v ON_ERROR_STOP=1 < file.sql`,
PostgREST reloads its schema by itself after any change (an event trigger sends
`notify pgrst`). If a new function is still not found, send it by hand:
`docker exec ragday27-pg psql -U ragday27 -d ragday27 -c "notify pgrst, 'reload schema'"`.

## Supply desk

`/admin/supply` reads and writes through functions in
`20261206050000_supply.sql`. Phones ask `supply_poll` every 2 seconds for events
after the last one they saw. Nothing is stored in the browser, and no socket
server runs, so deploys and Cloudflare cannot break the live updates.
