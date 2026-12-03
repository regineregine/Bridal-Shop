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

Open the `Bridal-Shop` folder in VS Code and open three PowerShell terminals (**Terminal → New Terminal**, then the **+** button). Leave each one running.

**Terminal 1: MySQL 8.4.** This is the database this machine was set up with: its data lives in `%USERPROFILE%\mysql-promise`.

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --defaults-file="$env:USERPROFILE\mysql-promise\my.ini" --console
```

Wait for `ready for connections`. If XAMPP is installed, don't start XAMPP's MySQL at the same time: it also uses port 3306.

**Terminal 2: Laravel API** at http://localhost:8000:

```powershell
cd backend; php artisan serve
```

**Terminal 3: React site** at http://localhost:5173:

```powershell
cd frontend; npm run dev
```

Open http://localhost:5173. If port 5173 is busy, Vite picks the next one (5174…), and that works too: while `APP_ENV=local`, the API accepts any `localhost` port. Stop any server with **Ctrl+C**.

**If the site says "We can't reach the atelier":**

1. Check that Terminal 2 shows `Server running on [http://127.0.0.1:8000]`.
2. Open http://localhost:8000/api/products in the browser; it should show JSON.
3. After changing `backend/.env`, run `php artisan config:clear`.

## Checks

| Command | Where | What it runs |
| --- | --- | --- |
| `npm run lint` | `frontend/` | ESLint, including the React hooks rules |
| `npm run build` | `frontend/` | Production build into `frontend/dist` |
| `php artisan test` | `backend/` | Feature tests on an in-memory SQLite database (never your MySQL data) |

The backend tests cover order pricing, stock, sizes, idempotency, cancelling and restocking, order privacy, appointment capacity and validation, look ownership, favourites, admin access, role escalation at registration, recommendations, and the customer emails (including that a mail outage never loses a booking).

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
| `CORS_ALLOWED_ORIGIN_PATTERN` | Optional regex for preview URLs | empty |
| `APPOINTMENT_SLOT_CAPACITY` | Appointments allowed per time slot | `1` |
| `SHIPPING_FEE` | Flat delivery fee added to orders, in PHP | `0` |
| `PRODUCT_IMAGE_DISK` | Disk for admin photo uploads (`public`, `s3`, …) | `public` |

## Deploying

**Frontend on Vercel.** Import the repository, set the root directory to `frontend`, and add `VITE_API_URL`. `frontend/vercel.json` sets the Vite build, the single-page-app rewrites, caching and security headers. Try a preview deployment before promoting to production.

**Backend.** Vercel does not run a Laravel and MySQL backend. Use a PHP host with a managed MySQL database (for example Laravel Cloud, Railway, Render with an external MySQL, or a VPS with Laravel Forge). On the host:

1. Set `APP_ENV=production`, `APP_DEBUG=false`, a new `APP_KEY`, the `DB_*` values, `FRONTEND_URL`, and `CORS_ALLOWED_ORIGINS` set to the Vercel address.
2. Run `composer install --no-dev --optimize-autoloader`, then `php artisan migrate --force`, then `php artisan config:cache` and `php artisan route:cache`.
3. Seed the catalogue once with `php artisan db:seed --force` on an empty database only. The seeder does not create the local admin in production: create a real account and run `php artisan promise:make-admin`.
4. Use a persistent disk or S3-compatible storage for product photos (`PRODUCT_IMAGE_DISK`), and a real mailer (`MAIL_*`) for password-reset emails.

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
