# Promise redesign: progress report

Branch: `redesign/promise-bridal-atelier`. Nothing has been pushed to `main` and nothing has been deployed to production.

## Starting point (audit)

The site was a React 19 + Vite + Tailwind 4 frontend over a Laravel 12 + Sanctum + MySQL API, with a shop, cart, checkout, reservations and a profile. Problems found:

- **Security**
  - Checkout collected card number, expiry and CVV in plain form fields with no payment provider behind them.
  - A public `POST /products/{id}/reduce-stock` endpoint let anyone empty the stock.
  - The client sent the order total and the server trusted it.
  - `backend/.env.example` contained a real-looking database password.
  - The seeder created a `test` / `test` account in every environment.
- **Data**
  - Reservations were never linked to the signed-in user, so customers had no appointment history.
  - Nothing stopped two bookings in the same slot.
  - Products had no structured attributes (silhouette, neckline, fabric, style), so they couldn't be filtered or matched.
- **Frontend**
  - Each page fetched and styled itself independently.
  - There was no shared design system and no admin.
  - About 45 MB of unused decorative images shipped with every build.

## What was done

### Backend (Laravel)

- **Migrations** (additive only, no tables dropped):
  - Product attributes, sizes, gallery and an active flag.
  - Customer role, wedding date and venue.
  - Order number, subtotal, shipping, payment method, notes and idempotency key.
  - New tables: favourites, bridal looks and their items, style profiles, journey milestones, contact messages, and a reservation–product link.
  - A data migration fills product attributes from the existing descriptions. It only writes empty fields, and unstated attributes stay empty.
- **Orders**:
  - The server prices every order and checks stock and size with row locks.
  - Stock is decremented in the same transaction.
  - An `Idempotency-Key` header stops duplicate orders.
  - Customers can cancel pending orders, which returns the stock.
  - The public reduce-stock endpoint is removed.
- **Appointments**:
  - Four appointment types and five daily slots.
  - Per-slot capacity (`APPOINTMENT_SLOT_CAPACITY`) is enforced under a lock.
  - Bookings must fall between 1 and 180 days ahead.
  - An availability calendar endpoint.
  - Guests can book; signed-in customers are linked to their bookings and can cancel them.
- **Signature features**:
  - A rule-based recommendation service (Find My Dream Gown).
  - Complete the Look, matched by style and shared motifs.
  - Bridal Studio looks and favourites, stored in the database.
  - My Bridal Journey milestones, worked out from real orders and appointments.
- **Admin API** behind an `admin` role (not mass-assignable). Accounts are promoted with `php artisan promise:make-admin`.
- **Hardening**:
  - Rate limits on sign-in, forms and the API.
  - CORS restricted by an environment variable.
  - JSON errors for `/api/*`.
  - Password reset links point to the frontend.
  - Changing the password signs out other devices.
- `.env.example` now holds placeholders only. The sample customer and admin are created only in `local`/`testing`.

### Frontend (React)

- **Design system** in `src/index.css`, as Tailwind 4 `@theme` tokens:
  - The brief's palette, plus darker gold and olive "ink" shades so text stays at AA contrast on ivory.
  - Cormorant Garamond for display text, DM Sans for everything else.
  - Shared buttons, fields and chips, with visible focus styles.
  - Motion is switched off for users who ask for reduced motion.
- **Signature element**: the tape measure, a hairline rule with tick marks. It marks progress in the gown guide, the booking steps and the journey.
- **Shared components**: dialogs and drawers with focus trapping, icons, fields, skeletons and empty states, product cards, search, the compare tray, the navbar and the footer.
- **Pages**:
  - Customer-facing: Home, Collections, Product, Find My Dream Gown, Bridal Studio, Compare, Appointments, Bag, Checkout and Orders.
  - Account and support: Account (journey, appointments, orders, details, address, password), Size guide and Contact.
  - Sign-in: Sign in, Create account, Forgot and Reset password.
  - Other: a 404 page, and the Admin area (dashboard, products, orders, appointments, customers, messages).
- Old URLs (`/shop`, `/cart`, `/place-order`, `/profile`, `/reservation`) redirect to the new pages. The previous `src/user/` code is removed.
- **Performance**: routes are lazy-loaded, and catalogue photos have 480px and 960px WebP copies served through `srcset`. The build shrank from 49 MB to 16 MB.
- **Deployment config**: `frontend/vercel.json` sets the SPA rewrites, cache headers and security headers. `frontend/.env.example` lists `VITE_API_URL`.

## Decisions

- **No card collection.** Orders are "pay on confirmation" until a payment provider (PayMongo, Stripe or similar) is integrated with its hosted checkout. The order stays pending, and the atelier marks it paid in the admin.
- **No invented business facts.** The site shows no address, phone number, opening hours, social accounts, prices for services, reviews or testimonials, because none were provided. The contact page uses a working form instead. Add real details when the owner supplies them.
- **No new imagery.** Only photos already in the repository are used. Their licence is unconfirmed; see `IMAGE_SOURCES.md`.
- **Database first.** Looks, favourites, style answers, journey milestones and appointments are stored in the database. localStorage holds only the shopping bag, "saved for later" and the sign-in token, and sessionStorage holds the compare list.
- **Recommendations are rules, not AI.** Every match lists its reasons, and the scoring is in one readable file.

## Test results

Run on 2026-12-03:

| Check | Result |
| --- | --- |
| `npm run lint` (frontend) | Passed, 0 problems |
| `npm run build` (frontend) | Passed. Main bundle 332 kB (109 kB gzipped); every page is its own chunk |
| `php artisan test` (backend) | 21 passed, 63 assertions |
| Browser check (local, Vite + Laravel + MySQL) | See below |

The 20 feature tests cover:

- **Orders**: server pricing, stock decrement, oversell refusal, invalid sizes, idempotency, cancel and restock, order privacy, and that the reduce-stock endpoint is gone.
- **Appointments**: guest booking, linking to the account, slot capacity, date and slot validation, and that a stranger's look can't be attached.
- **Studio**: look privacy and persistence, and that favourites are stored once.
- **Admin**: admin-only routes, and that a role can't be set at registration.
- **Recommendations**: matching with reasons and budget, and that unknown answers are rejected.

The stock example test now checks `/up`, because the API has no web home page.

**Browser check**: every public page loaded at 360, 390, 768, 1024, 1440 and 1920px, checking for horizontal overflow and a page heading.

- One overflow was found and fixed: the 404 page's buttons at 360px.
- The Home collections grid had a tile covering the "Wedding gowns" caption, fixed.
- A React warning about `fetchPriority` was fixed.

## Session 2 (2026-12-04)

Milestones, newest last. Resume from the first unchecked item.

- [x] **Registration error fixed.** "We can't reach the atelier" was a CORS rejection: the API only allowed http://localhost:5173 and 4173, and Vite moves to 5174 when 5173 is taken. With `APP_ENV=local` the API now accepts any localhost / 127.0.0.1 port; production still uses `CORS_ALLOWED_ORIGINS` only. Vite is pinned to port 5173 in `vite.config.js`. Verified by registering from port 5180.
- [x] **Failed background tasks reviewed.** The three tasks belonged to the previous session: the MySQL install (finished, exit 0), the MySQL server and `php artisan serve` (still running; reported as failed only because the session that started them ended). A stray Vite server on 5173 from that session was stopped. The browser-testing server now uses port 5180 (local preview settings, not in the repository) so `npm run dev` keeps 5173.
- [x] **Local config made consistent.** Missing keys appended to `backend/.env` (backup kept outside the repo). MySQL's X Protocol port now binds to 127.0.0.1 (`mysqlx-bind-address` in my.ini; applies on next MySQL start).
- [x] **Second database server found.** XAMPP's MariaDB (`C:\xampp`) also listens on port 3306, on all interfaces, with a password-less root and Windows Firewall "Allow" rules on the Public profile. Laravel is unaffected (`DB_HOST=127.0.0.1` reaches MySQL 8.4), but tools that connect to `localhost` over IPv6 reach MariaDB instead. Stopping or securing it is the owner's decision.
- [x] **Appointment flow tested end to end** at 390px: type, date, slot, pieces, details (with validation), review, send, slot shown full, cancel from account. Fixed: review step overflowed at 390px with a long email; step changes now move focus to the step heading and scroll it into view.
- [x] **API smoke test**: 35 of 35 checks pass (catalogue, filters, search, complete the look, recommendations, favourites, looks, style profile, journey, orders, reservations, contact validation, forgot password, admin access and denial, logout).
- [x] **Password recovery tested end to end** in the browser (request, emailed link to the frontend, new password, all sign-in tokens revoked).
- [x] **Customer emails added**: appointment request received, appointment confirmed or cancelled by the atelier, order placed. Sent directly (no queue worker needed); a mail failure is logged and never blocks the booking or order. 4 new tests; suite at 25 passing.
- [x] Responsive review: collections and filters at 768px, gown finder and admin dashboard at 1440px; earlier audit covered every public page at six widths.
- [x] Local database user password rotated; data intact (49 products, 3 users, 1 order).
- [x] Docs: email setup and credentials, payment evaluation, VS Code start commands.
- [x] Commit (`0e7a52f`, `d5a1ed2`); branch pushed to GitHub (not `main`).
- [x] **Deployment prepared** (first plan: Aiven free MySQL + Vercel GitHub app). The owner has since created the Vercel Hobby account and connected GitHub; nothing has been imported yet.
- [x] **Free database changed to TiDB Cloud Starter.** Aiven no longer creates free MySQL services (closed 6 November 2026, retired 21 December 2026). TiDB Cloud Starter is free with no card (5 GiB, 50 million request units a month per cluster), MySQL-compatible, and requires TLS. Its CA, Let's Encrypt ISRG Root X1, is committed as `backend/certs/isrgrootx1.pem` (fingerprint checked). The API is pinned to Vercel's Singapore region.
- [x] **Backend made ready for Vercel's read-only disk.**
  - Uploaded photos (admin product photos and customer profile photos) can now be kept in the database (`UPLOAD_DISK=database`, new `stored_images` table, served from `/api/media/...` with long-lived caching). Locally they still go to `storage/`. The account page now uses the photo URL the API returns. 4 new tests.
  - Appointment slots also take a short cache lock, so two simultaneous bookings can't both take the last place on a database without gap locks (TiDB).
  - `backend/api/index.php` points Laravel's caches at `/tmp`, and fixes a bug that would have broken every API call on Vercel: with the entry script in `/api`, Laravel treated `/api` as the base path and `/api/products` became `/products` (404).
- [x] **Production check, run locally.**
  - Copied only the files git would push and ran `composer install --no-dev`.
  - Started the API with the production settings on a throwaway database. Migrations ran from empty and the catalogue seeded.
  - 46 of 46 checks passed: production CORS (site and preview URLs allowed; localhost and look-alikes refused), no sample accounts, errors without stack traces, register, sign in, catalogue and filters, studio, order with server pricing and no duplicate on retry, appointment capacity, photo upload and display, password reset, contact, admin promotion and admin pages, admin product with photo, sign out.
  - Nothing was written to `storage/` or `bootstrap/`.
- [x] **Push exclusions.** A root `.gitignore` keeps out local tool settings, every `.env` file except the examples, local databases and dumps, dependencies, builds, logs and OS files. A scan of all 372 files that would be pushed found none of the real keys or passwords.
- [x] Checks: frontend lint clean, build passes; backend 29 tests, 92 assertions, all passing.
### Pre-push checks (2026-12-04, later)

- [x] **Backups** in `%USERPROFILE%\mysql-promise\backups\`: full dump of the old MySQL server, `promise_dev` dumps (01:28 and 01:40), and a copy of XAMPP's MariaDB data folder.
- [x] **Database moved to the new MySQL 8.4.13 server** (Windows service `MySQL84New`, port 3307), installed by the owner.
  - `promise_dev` imported from a fresh dump: 22 tables and 84 rows, with identical row counts and checksums. Columns (175), indexes (54), foreign keys (14) and table options are all identical.
  - New database user `promise`: only `promise_dev`, only the rights the app and its migrations need, no server-wide rights. Its random password lives only in `backend/.env` (previous `.env` kept in `mysql-promise\env-backups`).
  - Laravel connects on 3307; all 7 migrations recorded, nothing pending; new records land on 3307.
  - The owner's root password was never shown: it was typed into `mysql_config_editor` and used through a saved login, which was removed after the transfer.
- [x] **Old server (port 3306) kept**, untouched apart from its root account, which now has a random password (in `mysql-promise\old-server-3306-root-password.txt`, readable only by the owner's Windows account). The old password from git history works on no account on either server.
- [x] **XAMPP's MariaDB checked**: no data of the owner's (only phpMyAdmin's settings and an empty `test` database) and no project uses it. Cake-Shop isn't installed, and its settings would reach MySQL on 127.0.0.1 anyway. MariaDB was shut down cleanly; it was later started again from the XAMPP Control Panel.
- [x] **Lock-down script** `mysql-promise\secure-local-databases.ps1` run by the owner (01:45; config backups in `mysql-promise\backups\config-20261204-014513`). Checked afterwards:
  - the new MySQL (`MySQL84New`) listens on 127.0.0.1 only;
  - no inbound "Allow" firewall rules for `mysqld.exe` or XAMPP's Apache are left;
  - the firewall is on for every profile, and the Wi-Fi network is Public.
- [ ] **Two restarts left for the owner.** Both are blocked from outside by the firewall in the meantime.
  - XAMPP's MariaDB still listens on all interfaces: it was started at 01:33, before its `bind-address=127.0.0.1` was added. Fix: Stop, then Start, in the XAMPP Control Panel.
  - The old MySQL 8.4.9 server (port 3306, started from a PowerShell window on 3 December) listens on 127.0.0.1, except for its X protocol port 33060, open on all IPv6 interfaces. Its `my.ini` already says 127.0.0.1, so a restart fixes it. Since the new server is verified, it can also simply be stopped: its data folder stays as it is.
- [x] **Fixed: dates followed UTC instead of the atelier's day.** At 01:30 on 4 December in Manila the calendar offered 4 December (today), and order numbers carried the 3rd. "Today", the booking window, "upcoming" appointments, the wedding countdown and order-number dates now use `ATELIER_TIMEZONE` (default `Asia/Manila`); stored timestamps stay UTC. 4 new tests.
- [x] **Browser test on the new database**:
  - register, sign out, sign in;
  - save a gown and build a look in Bridal Studio;
  - bag and checkout: server price ₱58,000, stock 99 → 98;
  - book an appointment with the saved look: slot then full;
  - admin confirms it, and moves the order to "Being prepared" and "Paid";
  - admin overview, products, customers and messages;
  - emails for order, request and confirmation written to the mail log.
- [x] API smoke test on the new database: 35 of 35. Backend tests: 33 passing (101 assertions).
- [x] **TiDB review**: the schema and queries use nothing TiDB lacks (no full-text, `SKIP LOCKED`, triggers or procedures); locking uses `SELECT … FOR UPDATE` (TiDB Cloud is pessimistic) plus the slot cache lock.

### TiDB Cloud (2026-12-04)

The owner created the cluster `promise`: Starter plan, AWS Singapore, TiDB v8.5.3.

- [x] **TLS verified.** TLS 1.3, with the certificate checked against `certs/isrgrootx1.pem`; the owner's downloaded CA has the same fingerprint. Refused, as they should be:
  - a wrong CA;
  - the server's IP address instead of its name;
  - a connection without TLS.
- [x] **Two logins.**
  - `.env.production` (goes to Vercel) now holds a restricted user, `<prefix>.promise_app`: `SELECT, INSERT, UPDATE, DELETE` on `promise` only. Checked: it cannot create, alter or drop tables, create databases or read `mysql.user`.
  - The cluster's admin login moved to `.env.production.admin` (git-ignored, this computer only).
  - New `backend/tools/production-artisan.ps1` runs migrations with the admin login, and refuses `migrate:fresh` and `db:wipe`.
- [x] **Compatibility test** on a throwaway `promise_check` database, with the production copy of the API (`APP_ENV=production`) running as the restricted user:
  - all 7 migrations and the catalogue seed;
  - schema identical to local MySQL: 22 tables, 175 columns, 33 unique keys, 14 foreign keys. TiDB adds 6 plain indexes on foreign-key columns that MySQL covers with existing composite keys, and shows the `shipping_fee` default as `0` instead of `0.00`; both are harmless;
  - production smoke test 46 of 46: CORS, register and sign in, shop, Bridal Studio, checkout with idempotency and server pricing, booking, photo upload into the database, password reset, contact, `promise:make-admin`, every admin page, sign out;
  - race tests, run 3 times with two API servers on one database. 8 bookings for the same slot at once: exactly 1 accepted. 8 orders for the last piece in stock at once: exactly 1 accepted, stock ends at 0. No overbooked slot and no negative stock in the database;
  - nothing written to `storage/` or `bootstrap/` (Vercel's disk is read-only).
  - `promise_check` was then dropped and its grants removed.
- [x] **Real `promise` database**: migrated (7 of 7) and seeded with the catalogue only: 49 pieces and 4 collections. 0 users, orders, appointments, messages and photos; no local customer data was copied.
- [x] **CORS preview pattern** now uses `~` as its delimiter instead of `#`, so an `.env` import can't mistake the value for a comment.
- [x] **Secret scan**: the real values (local, TiDB app and admin passwords, `APP_KEY`, the cluster's user prefix, the old server's root password) appear in none of the 375 files that would be pushed, nowhere in git history, and nowhere in the local tool settings folder. The only hit is the old password from the first commit, already public and used by nothing.
- [ ] **Waiting on the owner**:
  1. Check in the TiDB console that the spending limit is $0. It can't be read from here: Starter hides billing settings from SQL.
  2. A TiDB user named `<prefix>.mariar_…` exists that this project did not create (probably made by the console's SQL editor or Chat2Query). Delete it in the console if it isn't yours.
  3. Permission to push the branch, then to merge it into `main` (Vercel deploys `main` when a project is imported). Then: create both Vercel projects (none exist yet), deploy, and test the live site.

## Known gaps and next steps

1. **Deployment**: not done yet. The TiDB Cloud database is live and loaded with the catalogue; site and API are ready for Vercel (free Hobby plan); see the steps above and README, *Deploying*. Vercel's Hobby plan is for non-commercial use, so a shop taking real orders needs a paid plan: the owner's decision.
2. **Image rights**: confirm or replace every product photo before a public launch.
3. **Email**: password reset, appointment and order emails are implemented and tested; locally they go to the log. Real sending needs SMTP credentials from the owner (README, *Email*).
4. **Payments**: evaluated (README, *Payments*): PayMongo hosted checkout plus a signed webhook. Not built; needs the owner's PayMongo test keys, and approval before live keys.
5. **Business details**: add the real address, hours, phone and social links to the footer and contact page once supplied.
6. **Secret rotation**: done for this machine. The app now uses a new `promise` user on the new server with a fresh random password (only in `backend/.env`); the old server's root has a password; the password exposed in git history works on no account. History is not rewritten, so treat that old password as public forever.
7. **Tests not yet written**: frontend unit or end-to-end tests (none existed before). An automated accessibility scan (axe or Lighthouse) is recommended on the deployed preview.
