<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/rd/img/logo-ragday27-footer.svg">
    <img src="public/rd/img/logo-ragday27.svg" alt="RAGDAY'27" width="640">
  </picture>
</p>

<p align="center">
  The Rag Day 27 website for the SSC 27 batch of Bogura Cantonment Public School &amp; College.<br>
  15 December 2026.
</p>

## What it does

| Page | For | What happens there |
|---|---|---|
| `/` | everyone | Homepage, including **Meet the Crew** |
| `/join` | students | Register and pay the fee by bKash or cash |
| `/expenses` | everyone | Money collected, who holds it, every expense with its receipt, and corrections |
| `/admin` | the team | Students, cash, money, expenses, team accounts, settings and photos |

- Payments are checked by a person. The site is not connected to bKash.
- Admins and managers have separate pages. Only an admin can approve payments, void
  expenses and record money.
- Students and the team get email when something changes.
- The homepage email sign-up box saves nothing yet.

## Built with

- [Next.js](https://nextjs.org) 16 (App Router) and React 19
- [Supabase](https://supabase.com) for the database and team sign-in
- [Mailtrap](https://mailtrap.io) for email
- [MinIO](https://min.io) for receipt and profile photos

## Run it on your computer

You need Node 22 or newer and a Supabase project.

1. Install the packages.

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill it in. The file explains each
   setting. Email and photo uploads stay off while their settings are empty.
3. Set up the database, close public sign-up and make the first admin by
   following [SETUP.md](SETUP.md).
4. Start the site and open [localhost:3000](http://localhost:3000).

   ```bash
   npm run dev
   ```

Other commands: `npm run build`, `npm start` and `npm run lint`.

## Where things are

| Folder | Contents |
|---|---|
| `app/` | Pages, server actions, favicon and link preview images |
| `components/home/` | Homepage. Its text, links and image paths are in `content.ts` |
| `components/join/` | Registration page |
| `components/admin/` | Team pages |
| `lib/` | Sign-in, email, photo storage and money helpers |
| `public/rd/` | Fonts, logos and images |
| `supabase/migrations/` | Database, run oldest first |
| `deploy/` | Server scripts and settings |

## Logo and icons

The logo is the homepage headline, drawn in `components/home/wordmark.tsx`. The
navbar uses `public/rd/img/logo-ragday27.svg` and the footer uses
`public/rd/img/logo-ragday27-footer.svg`. The favicon is the R from it, in `app/icon.svg`,
`app/favicon.ico` and `app/apple-icon.png`. Link previews use
`app/opengraph-image.png` and `app/twitter-image.png`.

These are separate files, so a change to the headline has to be made in each.

Browsers keep files under `public/rd/` for a week. To replace one, give it a new
name and update the path that points to it.

## Deploying

A push to `main` builds the site on GitHub and sends it to the server. See
[deploy/SERVER.md](deploy/SERVER.md).

## Photo credits

The school photos come from Wikimedia Commons. Authors and licences are listed in
[CREDITS.md](public/rd/img/photos/CREDITS.md).
