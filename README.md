# BLOODLINK — Smart Blood Donor Matching System

> **Every Drop Connects a Life.**

BloodLink is a complete, production-quality full-stack platform that connects
people who need blood with eligible, verified blood donors — powered by a real,
backend-implemented smart matching algorithm.

This repository contains the complete project: Django REST backend, Next.js
frontend, JWT authentication, role-based dashboards (donor / receiver / admin),
emergency prioritization, rating system, notifications, and a custom admin
panel that uses Django's real superuser authentication.

---

## Table of contents

1. [Project Vision](#project-vision)
2. [Tech Stack](#tech-stack)
3. [Repository Structure](#repository-structure)
4. [Quick Start (Backend)](#quick-start-backend)
5. [Quick Start (Frontend)](#quick-start-frontend)
6. [Demo Data & Logins](#demo-data--logins)
7. [How to Create a Django Superuser](#how-to-create-a-django-superuser)
8. [How to Log In to the Custom Admin Panel](#how-to-log-in-to-the-custom-admin-panel)
9. [The Smart Matching Algorithm](#the-smart-matching-algorithm)
10. [Security Notes](#security-notes)
11. [Running Tests](#running-tests)
12. [Configuration Reference](#configuration-reference)
13. [Completed Features](#completed-features)
14. [Known Limitations](#known-limitations)

---

## Project Vision

Three user roles — **Donor**, **Receiver**, **Admin** — each with their own
secure dashboard. The heart of the platform is a backend matching engine that
ranks compatible donors for every blood request using the official blood
compatibility matrix, eligibility filters, and a weighted suitability score.

Brand identity:
- Primary Red: `#E63946`
- Deep Red: `#C1121F`
- Navy: `#14213D`
- Soft Pink: `#FFF0F1`
- Background: `#F8FAFC`
- Success Green: `#16A34A`
- Warning Amber: `#F59E0B`

---

## Tech Stack

### Frontend
- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind CSS + Framer Motion + Lucide React
- React Hook Form + Zod for validation
- Axios with JWT refresh interceptor
- Recharts for admin analytics
- Sonner for toast notifications

### Backend
- Python + Django 4.2 + Django REST Framework
- djangorestframework-simplejwt (JWT access + refresh + cookie support)
- django-cors-headers, django-filter, drf-spectacular (OpenAPI)
- Pillow (profile pictures), python-decouple, dj-database-url

### Database
- PostgreSQL for production
- SQLite fallback for local development / tests (configured automatically when
  `DATABASE_URL` is not a `postgres://` URL)

### Auth
- JWT access + refresh tokens, role-based permissions
- HTTP-only cookies (production) + Authorization header (dev)
- Password hashing, reset tokens, throttling on auth endpoints

---

## Repository Structure

```
BLOODLINK/
├── backend/
│   ├── config/             # Django settings, URLs, WSGI/ASGI
│   ├── accounts/           # Custom User model, JWT auth, roles, blood data, locations
│   ├── donors/             # DonorProfile + donor API
│   ├── receivers/          # ReceiverProfile + receiver API
│   ├── blood_requests/     # BloodRequest, DonorMatch, DonorResponse, DonationHistory
│   ├── matching/           # Smart matching engine + matching API
│   ├── notifications/      # In-app + email notifications
│   ├── reviews/            # Donor ratings & feedback
│   ├── analytics/          # Admin dashboard data, activity logs, follow-ups
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/            # Next.js App Router pages
│   │   │   ├── page.tsx               # Public home
│   │   │   ├── login/ register/ find-blood/
│   │   │   ├── how-it-works/ about/ contact/
│   │   │   ├── donor/                 # Donor dashboard
│   │   │   ├── receiver/              # Receiver dashboard (incl. smart donor search)
│   │   │   └── admin/                 # Custom admin panel
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── hooks/ services/ contexts/
│   │   ├── lib/ types/ styles/
│   ├── package.json
│   ├── tailwind.config.ts
│   └── .env.example
│
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── PROJECT_ARCHITECTURE.md
│
├── README.md   (this file)
└── .gitignore
```

---

## Quick Start (Backend)

### 1. Create & activate a virtual environment

```bash
cd BLOODLINK/backend
python -m venv venv
source venv/bin/activate         # Linux / macOS
# venv\Scripts\activate          # Windows
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env — at minimum set SECRET_KEY.
# Leave DATABASE_URL empty (or set to sqlite) for local dev, OR set:
# DATABASE_URL=postgres://USER:PASS@HOST:5432/DBNAME
```

### 4. Apply migrations

```bash
python manage.py migrate
```

### 5. Seed demo data (recommended)

```bash
python manage.py seed_db --reset-demo
```

### 6. Run the server

```bash
python manage.py runserver 0.0.0.0:8000
```

Backend is now live at `http://localhost:8000`.
- Swagger UI: `http://localhost:8000/api/docs/`
- Native Django admin: `http://localhost:8000/django-admin/`

---

## Quick Start (Frontend)

### 1. Install dependencies

```bash
cd BLOODLINK/frontend
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local — set NEXT_PUBLIC_API_BASE_URL to point at your backend.
# Default: http://localhost:8000
```

### 3. Run the dev server

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Production build (optional)

```bash
npm run build
npm run start
```

---

## Demo Data & Logins

After running `python manage.py seed_db`, these demo accounts exist:

| Role     | Email                                | Password        |
|----------|--------------------------------------|-----------------|
| Admin    | `admin@bloodlink.local`              | `bloodlink123`  |
| Donor    | `arif.donor@demo.bloodlink`          | `bloodlink123`  |
| Donor    | `nadia.donor@demo.bloodlink`         | `bloodlink123`  |
| Donor    | `tanvir.donor@demo.bloodlink`        | `bloodlink123`  |
| Receiver | `karim.receiver@demo.bloodlink`      | `bloodlink123`  |
| Receiver | `lubna.receiver@demo.bloodlink`      | `bloodlink123`  |

(12 donors across all 8 blood groups, 3 receivers, 3 active requests, 1
fulfilled request with a 5-star rating. All marked `is_demo=True`.)

---

## How to Create a Django Superuser

The custom admin panel authenticates against **Django's real superuser/staff
accounts** — there is no separate hardcoded admin.

```bash
python manage.py createsuperuser
# follow prompts (email + password)
```

The created user is automatically granted the `admin` role on the
`User` model. Users with `is_staff=True` or `is_superuser=True` can also log in
to the custom `/admin/login` page.

---

## How to Log In to the Custom Admin Panel

1. Start the backend and frontend (see Quick Start).
2. Visit `http://localhost:3000/admin/login`.
3. Sign in with your Django superuser email + password.
4. You will be redirected to `/admin/dashboard`.

Backend verification: `/api/auth/admin/login/` checks credentials against
Django's auth backend, then verifies the user has `is_staff`,
`is_superuser`, or `role == "admin"`. Anyone without admin rights receives a
403 — preventing privilege escalation.

The native Django admin is still available at `/django-admin/` for direct DB
editing.

---

## The Smart Matching Algorithm

Implemented entirely in `backend/matching/engine.py`. Runs automatically when a
`BloodRequest` is saved (via `post_save` signal) and on demand via
`GET /api/matching/{request_id}/`.

### Step A — Blood compatibility

Centralized in `accounts/blood_data.py`:

| Required | Compatible donor groups |
|----------|-------------------------|
| A+       | A+, A-, O+, O-          |
| A-       | A-, O-                  |
| B+       | B+, B-, O+, O-          |
| B-       | B-, O-                  |
| AB+      | all 8 groups            |
| AB-      | AB-, A-, B-, O-         |
| O+       | O+, O-                  |
| O-       | O-                      |

### Step B — Eligibility filter

A donor is excluded if any of:
1. `available = False`
2. Days since last donation < `DONATION_INTERVAL_DAYS` (default 120, configurable)
3. Missing blood group / division / district
4. Duplicate donor (handled by unique user FK)

### Step C — Suitability score (weighted)

| Condition                              | Points |
|----------------------------------------|--------|
| Exact blood group match                | +40    |
| Compatible but not exact               | +25    |
| Same location (same district)          | +30    |
| Nearby location (same division)        | +20    |
| Available donor                        | +20    |
| Donation interval completed            | +10    |

Tie-breaker: equal scores → earlier `DonorProfile.created_at` first.
Sort order: eligible by descending score → excluded donors below.

### Step D — Matching API

```
GET  /api/matching/{request_id}/          → ranked donor list
POST /api/matching/{request_id}/refresh/  → force re-run
```

Response payload:

```json
{
  "request": { ... },
  "total_compatible_donors": 3,
  "eligible_donors_count": 2,
  "excluded_donors_count": 1,
  "ranked_donors": [
    {
      "donor_id": 1, "name": "Arif Hossain",
      "blood_group": "O-", "division": "Dhaka", "district": "Dhaka",
      "location_relation": "same", "available": true,
      "suitability_score": 100,
      "score_breakdown": { "same_location": 30, "exact_blood_group": 40,
                           "available": 20, "interval_completed": 10 },
      "rating_avg": 0.0, "rating_count": 0,
      "consent_contact_sharing": true,
      "eligible": true,
      "contact": { "email": "...", "phone": "..." }   // only when authorised
    }
  ],
  "excluded_donors": [{ "donor_id": 4, "reason": "donation interval not complete (10/120 days)" }]
}
```

---

## Security Notes

- **Donor contact info is never public.** The `/api/donors/` endpoint is
  admin-only. Contact info is exposed in matching results only to the
  authenticated receiver who owns the request, and only for donors who set
  `consent_contact_sharing = True`.
- **Role-based permissions** enforced server-side via DRF permission classes
  (`IsDonor`, `IsReceiver`, `IsAdmin`, `IsOwnerOrAdmin`).
- **Throttling** on `/api/auth/*` endpoints (config: `auth: 10/min`).
- **JWT cookies** are HTTP-only, SameSite=Lax, Secure flag configurable.
- **Admin endpoints** require `is_staff` or `is_superuser` or `role == admin`.
- **No hardcoded passwords** in source. Demo password is configurable via the
  `DEMO_PASSWORD` env var.
- **Email** uses the console backend by default in development; production
  SMTP can be configured in `.env`. The app never crashes if SMTP is missing —
  in-app notifications are always created.

---

## Running Tests

The backend ships with a comprehensive test suite (49 tests covering
compatibility, eligibility, ranking, equal-score tie-breaking, request
workflow, duplicate-fulfilment prevention, privacy/contact masking, donor
responses, ratings, and admin auth).

```bash
cd BLOODLINK/backend
python -m django test --settings=config.test_settings
```

Expected output:

```
Found 49 test(s).
...
Ran 49 tests in ~8s
OK
```

---

## Configuration Reference

Backend `.env` (see `.env.example`):

| Variable                       | Default                       | Purpose |
|--------------------------------|-------------------------------|---------|
| `SECRET_KEY`                   | dev-insecure                  | Django secret key |
| `DEBUG`                        | False                         | Debug mode |
| `ALLOWED_HOSTS`                | localhost,127.0.0.1           | Comma-separated |
| `DATABASE_URL`                 | empty (sqlite)                | PostgreSQL URL |
| `CORS_ALLOWED_ORIGINS`         | http://localhost:3000         | Comma-separated |
| `JWT_ACCESS_LIFETIME_MINUTES`  | 60                            | Access token TTL |
| `JWT_REFRESH_LIFETIME_DAYS`    | 7                             | Refresh token TTL |
| `JWT_COOKIE_SECURE`            | False                         | Set True in prod |
| `EMAIL_BACKEND`                | console                       | SMTP backend |
| `EMAIL_HOST` / `EMAIL_PORT`    | smtp.gmail.com / 587          | SMTP server |
| `DONATION_INTERVAL_DAYS`       | 120                           | Eligibility window |
| `DONOR_RESPONSE_TIMEOUT_HOURS` | 24                            | Delayed-response threshold |
| `DEMO_PASSWORD`                | bloodlink123                  | Seed command password |

Frontend `.env.local`:

| Variable                       | Default                       | Purpose |
|--------------------------------|-------------------------------|---------|
| `NEXT_PUBLIC_API_BASE_URL`     | http://localhost:8000         | Backend API base URL |

---

## Completed Features

✅ Public website with animated hero, how-it-works, blood group info,
   why-choose, stats, testimonials, footer
✅ Donor registration (with consent + blood group + location)
✅ Receiver registration
✅ JWT login (email OR phone) + role-based redirects
✅ Password reset request + confirm
✅ Donor dashboard: profile snapshot, availability toggle, eligibility
   indicator, incoming requests, donation history
✅ Receiver dashboard: overview, create request, my requests with matched
   donors, rating flow
✅ Smart matching engine (backend) with full compatibility table, eligibility
   filter, weighted scoring, tie-breaker
✅ Matching API with privacy-gated contact info
✅ Donor responses: accept / reject / completed + receiver notifications
✅ Emergency prioritization (Critical → Urgent → Normal, older first)
✅ Request status workflow with duplicate-fulfilment prevention
✅ Custom admin panel using Django superuser auth
✅ Admin dashboard with live DB stats + Recharts charts
✅ Admin donor management (search/filter/suspend)
✅ Admin receiver management
✅ Admin request management with status changes
✅ Admin delayed-response workflow + follow-up recording
✅ Admin activity logs
✅ Rating system (1-5 stars) with duplicate prevention + aggregate avg
✅ In-app notifications + optional SMTP email
✅ Demo seed command (`seed_db`)
✅ 49 Django tests covering the matching engine, workflow, and permissions
✅ Frontend builds clean with TypeScript strict mode (25 routes)

---

## Known Limitations

- Geographic matching uses predefined division → district mappings
  (deterministic, no real lat/long). This is documented in the matching engine.
- Email is sent via the console backend by default; configure SMTP in `.env`
  to send real emails.
- Public homepage statistics are illustrative demo numbers (clearly labelled);
  live DB stats are available in the admin dashboard.
- Frontend dev tokens are stored in `localStorage` for convenience. Production
  should rely on HTTP-only cookies (already supported by the backend) plus CSRF
  protection.
- The contact form on `/contact` is a demo and does not persist messages.

---

## License

Educational/demo project. Not for use in real medical emergencies.
