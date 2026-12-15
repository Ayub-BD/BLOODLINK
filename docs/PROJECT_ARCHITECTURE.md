# BLOODLINK Project Architecture

## High-level

```
┌────────────────────────────────────────────────────────────────┐
│                       Next.js 14 Frontend                       │
│  (App Router, React 18, TS, Tailwind, Framer Motion, Recharts) │
│   public site  •  auth  •  donor dash  •  receiver dash        │
│   custom admin panel at /admin/*                                │
└──────────────────────────┬─────────────────────────────────────┘
                           │ HTTPS + JWT (Bearer or cookie)
                           ▼
┌────────────────────────────────────────────────────────────────┐
│                     Django REST Framework                       │
│                  (DRF + SimpleJWT + CORS + filters)             │
│                                                                 │
│   accounts/     donors/    receivers/    blood_requests/        │
│   matching/     reviews/   notifications/   analytics/          │
└──────────────────────────┬─────────────────────────────────────┘
                           │ Django ORM
                           ▼
┌────────────────────────────────────────────────────────────────┐
│              PostgreSQL (prod) / SQLite (dev, tests)            │
└────────────────────────────────────────────────────────────────┘
```

## Backend apps

| App              | Responsibility |
|------------------|----------------|
| `config`         | Django settings (env-driven), root URL conf, WSGI/ASGI, test settings |
| `accounts`       | Custom `User` (email + role), `PasswordResetToken`, `roles.py`, `blood_data.py` (compatibility table), `locations.py` (BD divisions/districts), JWT auth views, role-based permissions |
| `donors`         | `DonorProfile` model, donor API (`/api/donors/`) |
| `receivers`      | `ReceiverProfile` model, receiver API (`/api/receivers/`) |
| `blood_requests` | `BloodRequest`, `DonorMatch`, `DonorResponse`, `DonationHistory` models; request lifecycle API; donor-response API; post_save signal to trigger matching |
| `matching`       | Smart matching engine (`engine.py`) + matching API |
| `notifications`  | `Notification` model + `notify()` helper (in-app + best-effort SMTP) |
| `reviews`        | `Review` model + create/list API; updates donor aggregate rating |
| `analytics`      | `AdminActivityLog`, `AdminFollowUp`; admin dashboard, donor/receiver/request management, delayed responses, follow-ups, activity logs; `seed_db` management command |

## Data model relationships

```
User (custom, email-based, role discriminator)
├── DonorProfile     1:1  (only when role=donor)
│     ├── DonorMatch       1:N  (per BloodRequest)
│     │     └── DonorResponse  1:1
│     ├── DonationHistory  1:N
│     └── Review           1:N  (as recipient)
└── ReceiverProfile  1:1  (only when role=receiver)
      └── BloodRequest     1:N
            ├── DonorMatch       1:N
            ├── DonorResponse    1:N
            ├── DonationHistory  1:N
            ├── Review           1:N
            └── Notification     1:N

Notification     N:1 User (receiver)
AdminActivityLog N:1 User (actor) · N:1 BloodRequest · N:1 User (target)
AdminFollowUp    1:1 AdminActivityLog
```

Constraints enforced at DB layer:
- `DonorMatch.unique_together = (request, donor)` — no duplicate matches.
- `DonationHistory.unique_together = (donor, request)` — no duplicate donations.
- `Review.unique_together = (donor, request)` — no duplicate ratings.
- `DonorResponse.OneToOne(match)` — one response per match.

## Authentication flow

1. User registers via `/api/auth/register/{donor|receiver}/` → `User` + profile created, JWT returned (and set as cookies).
2. Subsequent requests send `Authorization: Bearer <access>` (or rely on cookie).
3. On 401, the frontend axios interceptor calls `/api/auth/refresh/` with the refresh token, then retries.
4. Logout blacklists the refresh token via SimpleJWT's token_blacklist app.

## Matching pipeline

```
Receiver creates BloodRequest
    │
    ▼  post_save signal
matching.engine.run_match_for_request(request)
    │
    ├── find_and_score_donors(request)
    │     │
    │     ├── 1. Filter donor pool by compatible blood groups
    │     │      (accounts.blood_data.compatible_donor_groups)
    │     │
    │     ├── 2. For each candidate: score_donor(donor, request)
    │     │      - Check eligibility (available, interval, location set)
    │     │      - If ineligible → mark excluded + reason, score = 0
    │     │      - Else compute score:
    │     │          exact (+40) | compatible (+25)
    │     │          same_location (+30) | nearby (+20)
    │     │          available (+20)
    │     │          interval_completed (+10)
    │     │
    │     └── 3. Sort by (excluded asc, score desc, created_at asc)
    │
    ├── persist_matches(request, scored)
    │     - Updates or creates DonorMatch rows; deletes stale ones.
    │
    ├── If emergency_level == CRITICAL:
    │     notify every eligible donor (in-app + best-effort email)
    │
    └── Return serialised payload (with contact info masked unless
        caller is authorised and donor consented)
```

## Privacy controls

- `/api/donors/` list endpoint is **admin-only**.
- Matching endpoint exposes donor `contact` only when:
  1. Caller is the receiver who owns the request, OR an admin; AND
  2. The donor has `consent_contact_sharing = True`.
- Donor role users are blocked from `/api/matching/{id}/` (403).
- Receivers other than the owner are blocked (403).
- Donor responses can only be created/updated by the match's donor or an admin.

## Frontend structure

```
src/
├── app/
│   ├── layout.tsx                 # RootLayout + AuthProvider + Toaster
│   ├── page.tsx                   # Public homepage (wrapped in PublicLayout)
│   ├── login/                     # Login (Suspense for useSearchParams)
│   ├── register/                  # Donor/Receiver registration (tabbed)
│   ├── find-blood/ how-it-works/ about/ contact/   # Public pages
│   ├── donor/
│   │   ├── layout.tsx             # Donor sidebar + header
│   │   ├── page.tsx               # Overview
│   │   ├── requests/              # Incoming blood requests
│   │   ├── history/               # Donation history table
│   │   └── profile/               # Edit profile
│   ├── receiver/
│   │   ├── layout.tsx
│   │   ├── page.tsx               # Overview
│   │   ├── new-request/           # Create request + smart donor search results
│   │   ├── requests/              # List with detail + matched donors + rating
│   │   └── profile/
│   └── admin/
│       ├── layout.tsx             # Admin sidebar (skipped for /admin/login)
│       ├── login/                 # Custom admin login
│       ├── dashboard/             # Live stats + Recharts
│       ├── donors/                # Donor management table
│       ├── receivers/
│       ├── requests/              # Request management + status changes
│       ├── delayed-responses/     # Delayed donor responses + follow-ups
│       └── activity-logs/
├── components/
│   ├── public/                    # PublicNavbar, PublicFooter
│   ├── ui/                        # Reveal, AnimatedCounter, StarRating, Badges
│   └── ProtectedRoute.tsx         # Role-gated client wrapper
├── contexts/AuthContext.tsx       # Auth provider (login, logout, refresh)
├── services/
│   ├── api.ts                     # Axios instance + JWT refresh interceptor
│   └── endpoints.ts               # All API endpoint wrappers
├── lib/utils.ts                   # cn, blood groups, divisions/districts, formatters
├── types/index.ts                 # TypeScript interfaces mirroring Django models
└── styles/globals.css             # Tailwind layers + design system
```

## Custom admin panel — Django superuser integration

The `/admin/login` page posts to `/api/auth/admin/login/`. That view uses
Django's `authenticate()` against the configured auth backend (default:
`ModelBackend`), so it accepts real Django superuser credentials. After auth
it checks the user has admin rights; if not, it returns 403 (preventing
privilege escalation). The native Django admin remains at `/django-admin/`
for direct DB operations.

## Testing strategy

- `backend/matching/tests/test_compatibility.py` — the 8 blood groups & all
  compatibility pairs.
- `backend/matching/tests/test_ranking.py` — eligibility, score weights,
  nearby vs same vs distant, ranked order, tie-breaker by registration date,
  API payload shape, persistence.
- `backend/blood_requests/tests/test_workflow.py` — emergency priority,
  status transitions, duplicate-fulfilment prevention, privacy/contact
  masking, donor response ownership.
- `backend/accounts/tests/test_auth.py` — donor/receiver registration,
  password mismatch, consent required, email + phone login, admin-only
  login.
- `backend/reviews/tests/test_reviews.py` — rating creation, aggregate
  update, duplicate prevention, fulfilled-only check.

The test settings (`config/test_settings.py`) use in-memory SQLite and
disable migrations for speed.

## Production hardening checklist (NOT implemented in this demo)

- Switch `DEBUG=False`, `JWT_COOKIE_SECURE=True`, `SESSION_COOKIE_SECURE=True`,
  `CSRF_COOKIE_SECURE=True`.
- Run behind HTTPS (e.g. Nginx + Let's Encrypt).
- Use managed PostgreSQL with connection pooling.
- Configure real SMTP (e.g. SendGrid/SES).
- Enable Django's `SECURE_*` settings, HSTS, CSP.
- Add Sentry / structured logging.
- Move JWT storage to HTTP-only cookies exclusively (frontend axios already
  supports reading from the cookie via `withCredentials`).
