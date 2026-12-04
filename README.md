# Promise: a bridal atelier

*Your love story, beautifully dressed.*

Promise is a bridal shop website: wedding gowns, veils, accessories and bridal robes, with private fitting appointments. It is a React single-page site (`frontend/`) backed by a Laravel JSON API (`backend/`) and MySQL.

| Part | Stack |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 7, Tailwind CSS 4, axios, react-hot-toast |
| Backend | Laravel 12, PHP 8.2+, Sanctum bearer tokens, MySQL 8 (SQLite for tests) |

## What the site does

- **Collections**: gowns, veils, accessories and robes, with filters for silhouette, neckline, fabric, style, size, price and stock, plus search and sorting.
- **Product pages**: gallery, sizes, stock, add to bag, save, compare, and **Complete the Look** (veils, jewellery and robes that suit the gown, chosen by style and shared motifs).
- **Find My Dream Gown**: a nine-question guide (date, venue, theme, silhouette, neckline, fabric, style, budget, coverage) that recommends gowns, with the reasons for each match. The rules live in `backend/app/Services/RecommendationService.php`.
- **My Bridal Studio**: saved pieces and named bridal looks, stored in the database per customer.
- **Gown comparison**: up to three gowns side by side.
- **Appointments**: a five-step booking flow (type, date, time, details, review) with per-slot capacity enforced on the server. Guests can book; signed-in customers see their history and can cancel.
- **Bag and checkout**: the server prices every order, checks stock and sizes, and decrements stock in one transaction. An `Idempotency-Key` header stops duplicate orders from a double click or retry. No card details are collected (see *Payments* below).
- **Account**: My Bridal Journey (wedding countdown and milestones), appointments, orders, profile, address and password.
- **Size guide** with an inch/cm toggle and a size estimator. **Contact** form saved to the database.
- **Admin** (`/admin`, admin role only): dashboard, products (with photo upload), orders, appointments, customers and messages.

## Run it locally (Windows, PowerShell)

You need PHP 8.2+ with the `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`, `curl` and `gd` extensions, Composer, MySQL 8, and Node.js 20+.

### 1. Database

Create an empty database and a user for it, for example in the MySQL shell:

```sql
CREATE DATABASE promise_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'promise'@'localhost' IDENTIFIED BY 'choose-a-password';
GRANT ALL PRIVILEGES ON promise_dev.* TO 'promise'@'localhost';
```

### 2. Backend

```powershell
cd backend
```

```powershell
composer install
```

```powershell
Copy-Item .env.example .env
```

Open `backend/.env` and set `DB_PASSWORD` to the password you chose. Then run:

```powershell
php artisan key:generate
```

```powershell
php artisan migrate --seed
```

```powershell
php artisan storage:link
```

```powershell
php artisan serve
```

The API runs at http://localhost:8000/api. `migrate --seed` loads the catalogue into an empty database. On a database that already has data, run `php artisan migrate` alone: the new migrations only add tables and columns, and fill in product details that are still empty.

Do not run `migrate:fresh` or `db:wipe` against a database whose data you want to keep: both delete every table.

### 3. Frontend

In a second terminal:

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

The site runs at http://localhost:5173. It calls `http://localhost:8000` unless you set `VITE_API_URL` (copy `frontend/.env.example` to `frontend/.env`).

### Local accounts

In the `local` and `testing` environments only, the seeder creates a customer, `test@example.com` (password `test`), and an admin, `admin@promise.test` (password `atelier-admin`). Neither account is created in production. To make any existing account an admin:

```powershell
php artisan promise:make-admin someone@example.com
```

### Starting everything in VS Code

**Database.** On this machine, MySQL 8.4 runs as the Windows service `MySQL84New` on port 3307 and starts with Windows, so there is nothing to start. `backend/.env` points at it (`DB_PORT=3307`, user `promise`, database `promise_dev`). To check it, open **Services** and look for `MySQL84New`, or run:

```powershell
Get-Service MySQL84New
```

Open the `Bridal-Shop` folder in VS Code and open two PowerShell terminals (**Terminal → New Terminal**, then the **+** button). Leave each one running.

**Terminal 1: Laravel API** at http://localhost:8000:

```powershell
cd backend; php artisan serve
```

**Terminal 2: React site** at http://localhost:5173:

```powershell
cd frontend; npm run dev
```

Open http://localhost:5173. If port 5173 is busy, Vite picks the next one (5174…), and that works too: while `APP_ENV=local`, the API accepts any `localhost` port. Stop any server with **Ctrl+C**.

**If the site says "We can't reach the atelier":**

1. Check that Terminal 1 shows `Server running on [http://127.0.0.1:8000]`.
2. Open http://localhost:8000/api/products in the browser; it should show JSON.
3. After changing `backend/.env`, run `php artisan config:clear`.
4. Check the database service is running: `Get-Service MySQL84New` should say `Running`.

## Checks

| Command | Where | What it runs |
| --- | --- | --- |
| `npm run lint` | `frontend/` | ESLint, including the React hooks rules |
| `npm run build` | `frontend/` | Production build into `frontend/dist` |
| `php artisan test` | `backend/` | Feature tests on an in-memory SQLite database (never your MySQL data) |

The backend tests cover order pricing, stock, sizes, idempotency, cancelling and restocking, order privacy, appointment capacity and validation, look ownership, favourites, admin access, role escalation at registration, recommendations, the customer emails (including that a mail outage never loses a booking), photo uploads kept in the database, and that booking dates, order numbers and the wedding countdown follow the atelier's local day rather than UTC.

## Environment variables

Never commit `.env` files. Both `.env.example` files hold placeholders only.

**Frontend** (`frontend/.env`, or Vercel project settings)

| Name | Purpose |
| --- | --- |
| `VITE_API_URL` | Origin of the Laravel API, without `/api`, e.g. `https://api.example.com` |

**Backend** (`backend/.env`, or the host's settings). The standard Laravel variables (`APP_KEY`, `APP_ENV`, `APP_DEBUG`, `APP_URL`, `DB_*`, `MAIL_*`, `FILESYSTEM_DISK`, `AWS_*`) apply, plus:

| Name | Purpose | Default |
| --- | --- | --- |
| `FRONTEND_URL` | Site address used in password-reset emails | `http://localhost:5173` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins allowed to call the API | `http://localhost:5173,http://localhost:4173` |
| `CORS_ALLOWED_ORIGIN_PATTERN` | Optional PHP regex for preview URLs, e.g. `~^https://promise-bridal-[a-z0-9-]+-team\.vercel\.app$~`. Use `~` as the delimiter: some `.env` importers read a value starting with `#` as a comment | empty |
| `APPOINTMENT_SLOT_CAPACITY` | Appointments allowed per time slot | `1` |
| `SHIPPING_FEE` | Flat delivery fee added to orders, in PHP | `0` |
| `ATELIER_TIMEZONE` | The atelier's local time zone: decides "today", the booking window, "upcoming" and order-number dates. Stored timestamps stay in UTC | `Asia/Manila` |
| `UPLOAD_DISK` | Where uploaded photos (admin product photos, profile photos) are kept: `public` (storage folder), `database` (for Vercel, whose disk doesn't last) or `s3`. `PRODUCT_IMAGE_DISK` is the older name and still works | `public` |

## Deploying

Everything runs on free plans, with no card needed:

| Part | Where | Notes |
| --- | --- | --- |
| Site | Vercel project `promise-bridal`, root directory `frontend` | Vite build; `frontend/vercel.json` sets rewrites, caching and security headers |
| API | Vercel project `promise-api`, root directory `backend` | Laravel on the community PHP runtime `vercel-php@0.7.4` (PHP 8.3); see `backend/vercel.json` and `backend/api/index.php` |
| Database | TiDB Cloud Starter (MySQL-compatible) | Free: 5 GiB and 50 million request units a month per cluster. TLS is required; the CA is `backend/certs/isrgrootx1.pem` |

Why these: Aiven's free MySQL can no longer be created (Aiven stopped new free MySQL services on 6 November 2026 and retires the rest on 21 December 2026). TiDB Cloud's free Starter tier speaks MySQL, so the Laravel code and migrations work unchanged.

Limits to know:

- **Commercial use.** Vercel's fair-use guidelines limit the Hobby plan to personal, non-commercial use. That is fine for a preview or a portfolio; a shop that takes real orders should move to a paid plan (Vercel Pro) first. That is the owner's decision.
- **Database quota.** If the monthly free quota runs out, TiDB refuses new connections until the next month. Check usage in the TiDB console; a spending limit can be set there (paid).
- **Cold starts.** The API sleeps when idle; the first request afterwards takes a second or two.
- **Photos.** Vercel's disk is read-only, so `UPLOAD_DISK=database` keeps uploaded photos in the database (4 MB limit per photo). Catalogue photos are part of the site and are unaffected.
- **Email** goes to Vercel's logs until SMTP details are added (see *Email*).

### 1. Database (TiDB Cloud)

1. Sign up at https://tidbcloud.com and create a **Starter** cluster on AWS. Choose **Singapore (ap-southeast-1)** if it is offered: the API runs in Vercel's Singapore region (`"regions": ["sin1"]` in `backend/vercel.json`). If you pick another region, change `sin1` to the nearest Vercel region.
2. Open **Connect**, generate a password, and put the host and the admin login (the user starts with the cluster prefix, like `4AbCdEf.root`) into `backend/.env.production.admin`:

   ```
   DB_HOST=gateway01.ap-southeast-1.prod.aws.tidbcloud.com
   DB_PORT=4000
   DB_USERNAME=4AbCdEf.root
   DB_PASSWORD=...
   MYSQL_ATTR_SSL_CA=certs/isrgrootx1.pem
   ```

   This file is git-ignored, stays on this computer and never goes to Vercel.
3. In the cluster's **SQL Editor**, create the database and a restricted user for the API. It can read and write rows, but cannot create, change or drop tables:

   ```sql
   CREATE DATABASE promise;
   CREATE USER '4AbCdEf.promise_app'@'%' IDENTIFIED BY '<a long random password>';
   GRANT SELECT, INSERT, UPDATE, DELETE ON promise.* TO '4AbCdEf.promise_app'@'%';
   ```

4. Put that user and its password in `backend/.env.production` (`DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`). That file is git-ignored and already holds the other production settings and its own `APP_KEY`. It is the file Vercel gets.

Two logins, so that a leaked Vercel setting can't delete or reshape the database.

| File | Login | Used for |
| --- | --- | --- |
| `.env.production` | restricted `promise_app` | the live API on Vercel, `promise:make-admin` |
| `.env.production.admin` | cluster admin (`root`) | migrations, from this computer only |

### 2. Tables and catalogue (from this computer, once)

`tools/production-artisan.ps1` runs artisan with `.env.production` and the admin login from `.env.production.admin`. It passes the login through environment variables for that one command, then clears them. It refuses `migrate:fresh`, `migrate:reset`, `migrate:refresh` and `db:wipe`.

```powershell
cd backend; .\tools\production-artisan.ps1 migrate --force
```

```powershell
cd backend; .\tools\production-artisan.ps1 db:seed --force
```

Seed only an empty database: it loads the catalogue (49 pieces, 4 collections) and nothing else. The seeder does not create the local sample accounts in production, and no customer data from the local database is copied. If `php` is not on PATH, first set `$env:PHP` to the full path of `php.exe`.

### 3. The API on Vercel

In Vercel: **Add New → Project**, import `Bridal-Shop`, and set:

- Project name `promise-api`, root directory `backend`, framework preset **Other**.
- **Environment Variables**: use **Import .env** and paste the whole of `backend/.env.production`. Never paste `.env.production.admin`.

Deploy, then open `https://promise-api.vercel.app/api/products`: it should list the catalogue as JSON. If Vercel gives the project a different address, update `APP_URL` in the project's variables and redeploy.

### 4. The site on Vercel

Import the repository again:

- Project name `promise-bridal`, root directory `frontend`, framework preset **Vite**.
- Environment variable `VITE_API_URL=https://promise-api.vercel.app`.

If the site's address isn't `https://promise-bridal.vercel.app`, put the real one in the API's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS`, and redeploy the API. Preview deployments of the site are allowed by `CORS_ALLOWED_ORIGIN_PATTERN`.

Vercel deploys the repository's production branch (`main`) when a project is imported, so merge the redesign into `main` first. New Vercel projects protect preview deployments with Vercel Authentication; the production addresses stay public.

### 5. After the first deploy

- Create your own account on the live site, then make it an admin from this computer:

  ```powershell
  cd backend; php artisan promise:make-admin you@example.com --env=production
  ```

- Test: register, sign in, browse and filter, bag and checkout, book an appointment, account pages, admin.
- Later migrations: run step 2's `migrate` command again (never `migrate:fresh`). Check first with `.\tools\production-artisan.ps1 migrate:status`.

## Email

The site sends four emails:

- password reset
- appointment request received
- appointment confirmed or cancelled by the atelier (sent when the admin changes the status)
- order placed

Locally, `MAIL_MAILER=log` writes them to `backend/storage/logs/laravel.log` instead of sending them. A failed send is logged and never blocks a booking or an order.

To send real email, choose an SMTP provider and set these in the backend's environment:

```
MAIL_MAILER=smtp
MAIL_HOST=…            # from the provider
MAIL_PORT=587
MAIL_USERNAME=…        # from the provider
MAIL_PASSWORD=…        # an SMTP key or app password, never your account password
MAIL_SCHEME=null       # leave null for port 587 (STARTTLS); use smtps for port 465
MAIL_FROM_ADDRESS=…    # an address the provider has verified for you
MAIL_FROM_NAME="Promise"
```

Free options:

- **Brevo**: free plan with a daily sending limit; verify a sender address.
- **Gmail**: requires 2-step verification and an *app password*; suitable for testing only.
- **Resend**: free tier; needs a domain you control for production sending.

**Credentials the owner must provide:** an account with one of these, an SMTP username and key, and a verified "from" address. After setting them, test with **Forgot your password?** on the live site.

## Payments

Checkout does not collect card numbers. Orders are placed as **pay on confirmation**: the order is saved as pending and the atelier arranges payment with the customer, then marks the order paid in the admin. Do not add card fields to this site.

**Evaluation for online payment** (nothing has been activated):

- **PayMongo** suits a Philippine atelier. It takes GCash, Maya, cards and online banking in PHP through a hosted *Checkout Session*, so card details never touch this site. Test mode is free and uses test keys; live mode needs business verification. Fees are per transaction, with no monthly fee.
- **Stripe** is an option only if the business is registered in a country Stripe supports. It does not onboard Philippine businesses directly.

How it would fit:

1. **Create the checkout session.** At "Place order", the backend creates a Checkout Session for the order's server-side total and returns its URL; the customer pays on the provider's page.
2. **Receive the webhook.** The provider calls a signed webhook (for example `POST /api/payments/webhook`). Verify the signature with the webhook secret, then set `payment_status=paid` on the order. Never trust the browser's redirect alone.
3. **Keep the fallback.** "Pay on confirmation" stays available as a fallback.

**Needed from the owner before building it:** a PayMongo account, the test secret key and test webhook secret (stored only in the backend's environment), and later the owner's approval to switch to live keys.

## More documentation

- `REDESIGN_PROGRESS.md`: what changed in the Promise redesign, decisions, known gaps and test results.
- `IMAGE_SOURCES.md`: where every image comes from and what still needs licence confirmation.
