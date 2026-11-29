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

## Not built yet

- Receipt photo upload.
- The homepage email sign-up box still saves nothing.
