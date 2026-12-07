# TRAVELNAV

TRAVELNAV is a database-backed travel discovery and booking application. It has a React/Vite frontend, an Express REST API, and a MySQL 8 database. Destination and package listings, authentication, bookings, payments, tickets, receipts, reviews, wishlists, stories, and dashboards use the API and database.

## Requirements

- Node.js 20 or newer and npm
- MySQL 8 running locally
- A MySQL account that can create a database and tables

## First-time setup (Windows PowerShell)

1. Configure the backend environment:

   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```

   Edit `backend/.env` with your MySQL connection settings, a random JWT secret (at least 32 characters), and seed-account passwords. Keep `.env` private; it is ignored by Git. The local demo environment created for this workspace uses the MySQL and seed settings requested for local development. Use stronger passwords before exposing the app to other people or networks.

2. Create the database, schema, accounts, and sample data:

   ```powershell
   npm install
   npm run db:init
   ```

   `db:init` creates `travelnav_db` if needed and applies the idempotent schema/seed. It does not drop tables. You can also apply `database/travelnav_db.sql` with the MySQL client; running `npm run db:init` afterward creates the accounts and sample records.

3. Start the API (keep this terminal open):

   ```powershell
   npm run dev
   ```

   The API is at `http://localhost:5000`. It checks MySQL before listening and reports a clear startup error if the database is unavailable.

4. In a second terminal, start the React app:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Open `http://localhost:5173`. In PowerShell, if the `npm` command is blocked by the local execution policy, use `npm.cmd` in place of `npm`.

The frontend defaults to `http://localhost:5000/api`. To change it, set `VITE_API_URL` in `frontend/.env` (for example, `VITE_API_URL=http://localhost:5000/api`) and restart Vite. Add any additional frontend origin to `CLIENT_ORIGIN` in `backend/.env`; the default local origins `localhost:5173` and `127.0.0.1:5173` are accepted.

## Demo accounts

The common sign-in page accepts either seeded role; the backend determines the role and redirects to the matching dashboard. Seed usernames and passwords are configured in the ignored `backend/.env` file and are intentionally not printed in this public setup guide. The initial local demo passwords are short for compatibility with the requested demo credentials; replace them before any non-local use.

Passenger registrations are available from the sign-in page. Passwords are hashed with bcrypt. API access uses signed, expiring JWTs. Passenger routes cannot access administrator APIs or data.

## What is included

- Responsive landing page, destination search/filter/sort, package browsing and details
- One shared sign-in page, registration, protected role-specific dashboards, profile editing and password changes
- Database-driven destinations (20 domestic and 15 international seed destinations) and 20 sample packages with itineraries
- Transactional package-seat reservation, future-date/passenger validation, booking idempotency keys, booking history and cancellation
- A clearly labelled demo payment endpoint; successful demo payments confirm a booking and create one QR-verifiable ticket and one receipt
- Print-only ticket/receipt views using browser printing, plus server-generated PDF downloads
- Admin destination/package CRUD, booking actions, passenger deactivation, moderation, analytics and CSV export
- Wishlists, reviews, moderated travel stories, likes, comments, newsletter subscriptions and contact messages
- Multer uploads for JPG, PNG and WebP files (5 MB maximum) stored under `backend/uploads`
- SQL foreign keys, unique constraints, indexes, reusable MySQL connection pool and bcrypt seed accounts

## API overview

All endpoints are prefixed with `/api`.

| Area | Routes |
|---|---|
| Auth/profile | `POST /auth/login`, `POST /auth/register`, `GET /auth/profile`, `PUT /auth/profile`, `PUT /auth/change-password` |
| Destinations | `GET /destinations`, `GET /destinations/:id`, administrator `POST /destinations`, `PUT/DELETE /destinations/:id` |
| Packages | `GET /packages`, `GET /packages/:id`, administrator `POST /packages`, `PUT/DELETE /packages/:id` |
| Bookings | authenticated `GET /bookings`, `GET /bookings/:id`, passenger `POST /bookings`, `PUT /bookings/:id/cancel`, administrator `PUT /bookings/:id/status` |
| Payments/documents | `POST /payments`, `GET /payments`, `GET /tickets`, `GET /tickets/:id`, `GET /tickets/:id/pdf`, `GET /tickets/verify/:token`, `GET /receipts`, `GET /receipts/:id`, `GET /receipts/:id/pdf` |
| Passenger features | `/wishlist`, `/reviews`, `/stories`, `/passenger/dashboard` |
| Administration | `/passengers`, `/admin/dashboard`, `/admin/reports`, `/admin/moderation` |
| Public forms | `POST /newsletter`, `POST /contact`, `GET /api/health` |

Use the bearer token returned from login for protected endpoints. A booking accepts an `Idempotency-Key` header; retry a submission with the same key to retrieve the original booking rather than reserving seats again. Demo payments accept `outcome: "success"` or `"fail"`; they do not process real cards. A receipt is only returned for a successful, currently paid transaction.

## Database and seed data

The seed command is safe to run more than once. It upserts seeded accounts/destinations, reuses named packages, and uses unique references for sample bookings, tickets and receipts. The schema contains:

`users`, `destinations`, `packages`, `package_itineraries`, `bookings`, `booking_passengers`, `payments`, `tickets`, `receipts`, `reviews`, `wishlists`, `travel_stories`, `story_likes`, `story_comments`, `notifications`, `newsletter_subscribers`, and `contact_messages`.

The local demo database is created with the configured seed accounts and sample travel data. Do not run ad hoc `DROP DATABASE`, table drops, or destructive cleanup against a database containing bookings you need to keep.

## Uploads and media

Uploads are stored locally in `backend/uploads` and exposed as `/uploads/...`. The API checks the image extension and MIME type and enforces a 5 MB limit. Seed destination photographs use remote Unsplash image URLs; a fallback image is used by cards when an image is unavailable. For deployment, configure persistent/private object storage and a content scanner appropriate to your environment.

## Build and verification

There is no standalone backend test script yet; use `npm run db:init` and the API smoke workflow during development. The backend API integration smoke suite was exercised against the local MySQL database during this build. For a production frontend bundle:

```powershell
cd frontend
npm run build
```

The API health check is `GET http://localhost:5000/api/health`. Check the backend terminal for MySQL, SQL, and request errors. On Windows, confirm that the MySQL service is running and that the configured user can create/use `travelnav_db`.

## Important deployment notes

- Demo payments are simulations, not a payment provider. Do not represent them as real card processing.
- The password-recovery interface creates an account-support contact request; email delivery and token-based password reset need an email provider before production.
- Update the demo seed passwords, JWT secret, database password, CORS allowlist, and upload storage for deployment. Serve over HTTPS and configure backups, request throttling, monitoring, and payment-provider webhooks.
- Passenger images and story images are local uploads in this development build; use authenticated storage and retention policies for production.
