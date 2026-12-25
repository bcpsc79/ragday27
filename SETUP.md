# Backend setup

## One time

1. **Database.** The database, sign in and API run on the server in Docker
   (Postgres, GoTrue, PostgREST), set up by `deploy/stack.md`. For local
   development run the same three containers, or point `.env.local` at the
   server. Run each file in `supabase/migrations/` as a whole, oldest first,
   with `psql`. Sign up is closed by default (`GOTRUE_DISABLE_SIGNUP=true`).
2. **Keys.** `NEXT_PUBLIC_SUPABASE_URL` is the site address,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is the `anon` key and
   `SUPABASE_SECRET_KEY` is the `service_role` key, both from
   `/srv/ragday27/shared/stack.env` on the server.
3. **Email.** In `.env.local` fill in `MAILTRAP_API_KEY` (a Mailtrap API token)
   and set `MAIL_FROM=ssc27@hylith.com`. The sender's domain must be verified in
   Mailtrap under Sending Domains. Sent mail is listed at
   https://mailtrap.io/sending/email_logs.
4. **First admin.**

   ```
   node --env-file=.env.local scripts/create-admin.mjs you@example.com "Your Name"
   ```

5. `npm run dev`, sign in at `/auth/login`, open **Settings** and save the base
   fee (food included), the white shirt price and the bKash
   number that receives money. Item prices are on the same page. Registration stays closed until
   both are saved.

To put the site on a server, follow `deploy/SERVER.md`.

## How the money moves

1. A student registers at `/join`: ID number, boy or girl,
   the white shirt (girls) and any extras. The server works out the total from
   Settings and the items, and saves the order. The student then sends that
   total by bKash and gives the number they paid from.
2. bKash: an admin finds that number and amount in the bKash history, then
   approves or rejects on **Students**.
3. Cash is no longer offered at registration. For students who chose it
   earlier, the chosen person presses **Received** on **Cash**. It counts as money
   they are holding. An admin can undo a mistake on **Students**.
4. Either way the student gets an email.
5. To let a rejected student try again, delete their registration.
6. The admin hands money to a manager and records it on **Money** with a note.
   It counts only after the manager presses **Confirm** on their own **Money**
   page. Money handed back is recorded there with a minus, and the manager
   confirms that too. A hand over nobody has confirmed yet can be deleted.
7. A manager records what they spent on **Expenses**, with a receipt photo if
   there is one. It counts at once. Only the admin can **Edit** a saved expense
   or add its voucher later with **Add voucher**. The admin can also void a
   mistake, with a reason. A voided expense stays on the public list, crossed
   out, and stops counting.
8. If a manager's cash does not match the records, the admin counts it and uses
   **Correct a balance** on **Money**. A reason is required. It counts at once
   and is listed publicly under Corrections.
9. Totals, who holds the money, every expense with its receipt, and corrections
   appear publicly at `/expenses`. Everyone who holds money, the admin included,
   is shown the same way: money in, minus spent, is what they hold.

Payments are checked by a person. The site is not connected to bKash.

## Photos

Anyone on the team can add a receipt photo to an expense and set their own
picture on **Photo**. A photo's address is long and random, but anyone who has
it can open it. When the admin changes or removes a voucher, the old photo is
deleted.

The homepage section **Meet the Crew** shows names and pictures of accounts that
are switched on: everyone on a phone, the first three on a computer. People with
a picture come first, then by name. Switch an account off on **Team** to remove
it.
Profile pictures are shrunk to 1200 pixels before they are saved.

Photos need MinIO. Without the `MINIO_*` and `CDN_PUBLIC_URL` settings the rest
of the site works and uploads say they are not set up. On the server,
`deploy/minio.sh` creates them.

## Who gets email

| When | To |
|---|---|
| A student registers | the student |
| A bKash payment waits for approval | every active admin |
| A student chooses to pay cash | the person they chose |
| A payment is approved, rejected or received | the student |
| An expense is voided | the manager who added it |
| Money is given, handed back or corrected | that manager, who confirms it |
| A team account is made | the new person, without the password |

All of it is plain text, written in `lib/notify.ts`. Links to the site are added
only when `NEXT_PUBLIC_SITE_URL` is set at build time. Password reset emails
are sent by Supabase, not by this app.

## Not built yet

- The homepage email sign-up box still saves nothing.

## Orders

Each registration saves its order (`order_items`) with the price at order time.
**Orders** (admin) lists pieces per item, style and size, white shirts per size,
and expected against paid money, with CSV downloads. When
approving on **Students**, the amount defaults to what the student owes. A
different amount is allowed and shows a warning. Registrations made before
orders opened keep their single shirt size and have no order.
