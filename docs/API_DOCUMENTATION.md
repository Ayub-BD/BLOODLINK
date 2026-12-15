# BLOODLINK API Documentation

Base URL: `http://localhost:8000`

All endpoints return JSON. Authentication uses JWT Bearer tokens
(`Authorization: Bearer <access>`). Tokens are also issued as HTTP-only
cookies (`bloodlink_access`, `bloodlink_refresh`).

Interactive docs: `http://localhost:8000/api/docs/` (drf-spectacular Swagger).
OpenAPI schema: `http://localhost:8000/api/schema/`.

## Contents

1. [Auth](#auth)
2. [Donors](#donors)
3. [Receivers](#receivers)
4. [Blood Requests](#blood-requests)
5. [Matching](#matching)
6. [Donor Responses](#donor-responses)
7. [Reviews](#reviews)
8. [Notifications](#notifications)
9. [Admin](#admin)

---

## Auth

### POST `/api/auth/register/donor/`
Register a new donor. Creates `User` (role=donor) + `DonorProfile`.

**Body:**
```json
{
  "email": "donor@x.com",
  "full_name": "Arif Hossain",
  "phone": "+8801711111111",
  "password": "StrongPass123",
  "password2": "StrongPass123",
  "blood_group": "O-",
  "division": "Dhaka",
  "district": "Dhaka",
  "city": "Mohakhali",
  "address": "optional",
  "last_donation_date": "2025-01-01",   // optional, nullable
  "available": true,
  "consent_contact_sharing": true,
  "profile_picture": null               // optional file
}
```
**201 Response:** the `User` object plus `access` and `refresh` tokens.

### POST `/api/auth/register/receiver/`
**Body:** `email, full_name, phone, password, password2`. Creates a `ReceiverProfile`.

### POST `/api/auth/login/`
**Body:** `{ "email": "...", "password": "..." }` — `email` may be an email or phone.
Returns `access` and `refresh` and sets cookies.

### POST `/api/auth/admin/login/`
Same as login but rejects users without admin rights (403 if not `is_staff`
/ `is_superuser` / `role=admin`).

### POST `/api/auth/refresh/`
**Body:** `{ "refresh": "..." }` (or read from cookie). Returns a new `access`.

### POST `/api/auth/logout/`
Blacklists the refresh token and clears auth cookies.

### GET `/api/auth/me/`
Returns the authenticated user's `User` object.

### POST `/api/auth/password-reset/`
**Body:** `{ "email": "..." }`. Returns a generic success message; in dev also
returns a `demo_token` for testing the next step.

### POST `/api/auth/password-reset/confirm/`
**Body:** `{ "token": "...", "new_password": "..." }`. Resets the password.

---

## Donors

### GET `/api/donors/`  *(admin only)*
List all donors. Filters: `blood_group`, `division`, `district`, `available`.
Search: `user__email`, `user__full_name`, `user__phone`, `city`.

### GET `/api/donors/me/`  *(donor)*
Returns the authenticated donor's `DonorProfile` including computed fields:
`days_since_last_donation`, `donation_interval_completed`, `eligible`.

### PATCH `/api/donors/me/`  *(donor)*
Update donor profile. Accepts nested `user` fields (`email`, `phone`,
`full_name`) plus profile fields.

### PATCH `/api/donors/availability/`  *(donor)*
**Body:** `{ "available": true }`. Toggles availability.

### GET `/api/donors/history/`  *(donor)*
Donation history for the authenticated donor.

### GET `/api/donors/incoming-requests/`  *(donor)*
Active matches where this donor is a candidate, including the donor's own
response status if any.

---

## Receivers

### GET `/api/receivers/me/`  *(receiver)*
### PATCH `/api/receivers/me/`  *(receiver)*
Receiver profile read/update.

---

## Blood Requests

### GET `/api/requests/`  *(auth)*
Receivers see only their own; donors see only requests they are matched to;
admins see all.
Filters: `emergency_level`, `status`, `required_blood_group`, `division`, `district`.

### POST `/api/requests/`  *(receiver)*
Create a new blood request. The matching engine runs automatically on save.
**Body:**
```json
{
  "patient_name": "Karim's father",
  "required_blood_group": "O-",
  "hospital_name": "Square Hospital",
  "hospital_location": "18/B ...",
  "division": "Dhaka",
  "district": "Dhaka",
  "city": "Mohakhali",
  "required_quantity": 2,
  "emergency_level": "critical",       // normal | urgent | critical
  "additional_instructions": "",
  "required_date": "2025-12-20",
  "patient_contact_number": "+8801900000000"
}
```

### GET `/api/requests/{id}/`
### PATCH `/api/requests/{id}/`
Receiver owner or admin may edit fields (NOT status).

### PATCH `/api/requests/{id}/status/`  *(receiver: cancel; admin: fulfill/cancel)*
**Body:** `{ "status": "fulfilled" | "cancelled" | "pending" }`. Prevents
double-fulfilment. Records `status_changed_by` and `status_changed_at`. On
fulfilment, marks accepted donor responses as completed and records
`DonationHistory` entries.

---

## Matching

### GET `/api/matching/{request_id}/`  *(auth — receiver owner or admin)*
Runs the matching engine idempotently and returns the ranked donor list.
Donors are blocked (403). Receivers other than the owner are blocked (403).
Contact information is included for donors who consented AND when the caller
is authorised.

### POST `/api/matching/{request_id}/refresh/`
Force a fresh run.

---

## Donor Responses

### GET `/api/responses/`  *(auth)*
List donor responses. Donors see their own; receivers see responses on their
requests; admins see all.

### POST `/api/responses/create/`  *(donor)*
**Body:** `{ "match": <id>, "status": "accepted" | "rejected" | "completed", "note": "..." }`.
The donor must own the match. Notifies the receiver.

### GET/PATCH `/api/responses/{id}/`
Owner donor or admin may update status / note.

---

## Reviews

### GET `/api/reviews/`  *(auth)*
List reviews. Filters: `donor`, `request`, `rating`.

### POST `/api/reviews/`  *(receiver)*
**Body:** `{ "donor": <id>, "request": <id>, "rating": 1-5, "feedback": "..." }`.
Validation: request must be `fulfilled`; reviewer must own the request;
one review per (donor, request). Updates the donor's aggregate `rating_avg`
and `rating_count`.

---

## Notifications

### GET `/api/notifications/`  *(auth)*
Optional query: `?unread=true`.

### PATCH `/api/notifications/{id}/read/`
### POST `/api/notifications/read-all/`

---

## Admin

All `/api/admin/*` endpoints require `IsAdmin` (superuser / staff / role=admin).

### GET `/api/admin/dashboard/`
Live database stats: `donors_total`, `receivers_total`, `requests_total`,
`active_requests`, `critical_requests`, `fulfilled_requests`,
`cancelled_requests`, `total_donations`, `successful_matches`,
`avg_donor_response_hours`, `available_donors`, `unavailable_donors`,
plus `requests_by_blood_group`, `requests_by_emergency`, `donors_by_blood_group`.

Alias: `GET /api/admin/analytics/` (same response).

### GET `/api/admin/donors/?blood_group=O-&division=Dhaka&available=true`
### PATCH `/api/admin/donors/{id}/suspend/`
Toggle donor suspension.

### GET `/api/admin/receivers/`
### GET `/api/admin/requests/?emergency_level=critical&status=pending`
### GET `/api/admin/delayed-responses/`
Lists donor matches that haven't been responded to within
`DONOR_RESPONSE_TIMEOUT_HOURS` (default 24), including donor and receiver
contact information for admin follow-up.

### POST `/api/admin/follow-ups/`
**Body:** `{ "match_id": <id>, "channel": "call" | "email" | "sms", "outcome": "...", "detail": "..." }`.
Records an `AdminActivityLog` entry + `AdminFollowUp`, and notifies the donor.

### GET `/api/admin/activity-logs/`
Returns the most recent 200 admin activity log entries.

---

## Error responses

Standard DRF error format. Common:
- `400 Bad Request` — validation error (with field-level messages)
- `401 Unauthorized` — missing/invalid token
- `403 Forbidden` — authenticated but not allowed
- `404 Not Found`
- `429 Too Many Requests` — throttled (auth endpoints)
- `500 Internal Server Error` — server-side error (no sensitive data exposed)
