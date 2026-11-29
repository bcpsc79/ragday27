# Backend setup

## One time

1. **Database.** Open the Supabase dashboard, SQL Editor, and run each file in
   `supabase/migrations/` as a whole, oldest first.
2. **Close public sign-up.** Authentication, Sign In / Providers, switch off
   "Allow new users to sign up".
3. **Email.** In `.env.local` fill in `MAILTRAP_API_KEY` (a Mailtrap API token)
   and set `MAIL_FROM=ssc27@hylith.com`. The sender's domain must be verified in
   Mailtrap under Sending Domains. Sent mail is listed at
   https://mailtrap.io/sending/email_logs.
4. **First admin.**

   ```
   node --env-file=.env.local scripts/create-admin.mjs you@example.com "Your Name"
   ```

5. `npm run dev`, sign in at `/auth/login`, open **Settings** and save the fee
   and the bKash number that receives money. Registration stays closed until
   both are saved.

To put the site on a server, follow `deploy/SERVER.md`.

## How the money moves

1. A student registers at `/join` and either sends the fee by bKash and gives
   the number they paid from, or picks cash and chooses who to pay. The names
   are the active managers on **Team**.
2. bKash: an admin finds that number and amount in the bKash history, then
   approves or rejects on **Students**.
3. Cash: the chosen person presses **Received** on **Cash**. It counts as money
   they are holding. An admin can undo a mistake on **Students**.
4. Either way the student gets an email.
5. To let a rejected student try again, delete their registration.
6. The admin hands money to a manager and records it on **Money**. Money handed
   back, including student cash, is recorded there with a minus.
7. A manager records what they spent on **Expenses**. The admin approves it.
8. Approved expenses and totals appear publicly at `/expenses`.

Payments are checked by a person. The site is not connected to bKash.

## Photos

Anyone on the team can add a receipt photo to an expense and set their own
picture on **Photo**. A photo's address is long and random, but anyone who has
it can open it. Deleting an expense deletes its receipt.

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
| A manager adds an expense | every active admin |
| An expense is approved or rejected | the manager who added it |
| Money given or handed back is recorded | that manager |
| A team account is made | the new person, without the password |

All of it is plain text, written in `lib/notify.ts`. Links to the site are added
only when `NEXT_PUBLIC_SITE_URL` is set at build time. Password reset emails
are sent by Supabase, not by this app.

## Not built yet

- The homepage email sign-up box still saves nothing.
