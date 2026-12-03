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

## Known gaps and next steps

1. **Deployment**: not done yet. The frontend is ready for a Vercel preview. The backend needs a PHP host with MySQL, which needs the owner's choice of host and approval of any cost (see README, *Deploying*).
2. **Image rights**: confirm or replace every product photo before a public launch.
3. **Email**: password reset emails go to the log locally. A production mailer must be set up. Appointment and order confirmation emails are not implemented.
4. **Payments**: integrate a provider's hosted checkout and a webhook if online payment is wanted.
5. **Business details**: add the real address, hours, phone and social links to the footer and contact page once supplied.
6. **Secret rotation**: the database password in the old `.env.example` is still in git history. If it was ever a real password, change it.
7. **Tests not yet written**: frontend unit or end-to-end tests (none existed before). An automated accessibility scan (axe or Lighthouse) is recommended on the deployed preview.
