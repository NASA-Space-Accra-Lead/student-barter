# Barter Hall — campus exchange ledger

A barter-trading web app for Ghanaian university students. Post what you have, name
what you need, read a match score against every other student's offer, propose a swap,
message the other side and mark it settled — no cedi changes hands.

## Stack

| Layer      | Technology                                                     |
| ---------- | -------------------------------------------------------------- |
| Front end  | Next.js 16 (App Router), React 19, Tailwind CSS 4, Framer Motion |
| Identity   | **Supabase Auth** (email + password) with a local Postgres fallback |
| Database   | PostgreSQL via **Drizzle ORM** — the same database Supabase owns |
| Sessions   | Signed, `httpOnly` cookie (`barter_session`)                   |
| Art        | Hand-written SVG mark and glyph set, four generated plates     |

## Wiring up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run [`supabase/schema.sql`](supabase/schema.sql). It creates
   `profiles`, `items`, `offers`, `messages`, the `auth.users` trigger that provisions a
   profile on sign-up, and every RLS policy.
3. Copy the project URL and anon key into `.env`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...      # server only, never exposed
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
SESSION_SECRET=some-long-random-string
```

4. `npm run build && npm start`.

With those variables set, sign-up/sign-in go through Supabase Auth and the access token
is stored in the `httpOnly` cookie, so every query runs under the caller's RLS claims.
`DATABASE_URL` can point at the Supabase Postgres connection string (Session pooler) so
Drizzle and Supabase share one database.

**Without** Supabase variables the app still runs end to end: credentials are kept in the
local `users` table (scrypt-hashed) and the board is seeded with six students and
sixteen items so the preview is never empty. The footer strip reports which mode is live.

## Running locally

```bash
npm install
npx drizzle-kit push      # create tables
npm run dev
```

Demo account (local mode): `ama.serwaa@st.knust.edu.gh` / `gari2026` — or use
**Enter as guest** on the landing page.

## Routes

| Route        | What it does                                                  |
| ------------ | ------------------------------------------------------------- |
| `/`          | Landing: live stats, sample board, sign-up                     |
| `/signup`    | Account creation (name, campus, level, password)              |
| `/signin`    | Sign in, or enter as guest                                    |
| `/board`     | Three-rail ledger: **A** you give · spine · **C** you get      |
| `/compose`   | Post an item with a live listing preview                      |
| `/offers`    | Deal slips: accept / decline / settle + message threads        |
| `/profile`   | Trust card, entries, edits, vouched-by list                   |
| `/admin`     | Administrator dashboard (allowlisted e-mails only, see below) |

## API

```
GET    /api/auth          current session
POST   /api/auth          { action: signup | signin | signout | guest }
GET    /api/items         ?q=&campus=&category=
POST   /api/items         create a listing
DELETE /api/items?id=     remove your own listing
GET    /api/offers        your deal slips
POST   /api/offers        { offerItemId, wantItemId, note }
PATCH  /api/offers        { id, action: accept | decline | complete }
GET    /api/messages      ?offerId=
POST   /api/messages      { offerId, body }
GET    /api/profile       profile + entries + partners
PATCH  /api/profile       { name, bio, university, level }
GET    /api/admin/overview ?range=7|30|90|all   dashboard data (admin only)
GET    /api/admin/report   ?range=30&format=csv|json   report export (admin only)
POST   /api/admin/moderate { action: verify-user | remove-item, … } (admin only)
```

## Administrator dashboard

`/admin` is a back-office ledger for whoever operates Barter Hall. It shows:

- **KPIs** — students, items listed, swap proposals, messages, each with its
  change vs the previous period; plus verification rate, completion and
  acceptance rates, average rating, and items per student.
- **Activity trend** — signups, listings, proposals and messages over time
  (daily for 7/30-day ranges, weekly for 90 days, monthly for all time).
  Click a legend chip to isolate a series.
- **Campus activity, offer pipeline, supply vs demand by category, top
  traders, rating distribution, condition mix, and a recent-activity feed.**
- **Needs attention** — unverified students (verify in one click) and
  proposals still waiting on a response.
- **People / Listings / Swaps tables** — search, filter, verify/unverify
  students, and remove listings (with the swaps/messages attached, via the
  schema's cascade).
- **Reports** — a printable activity report for the selected period, plus
  **CSV** and **JSON** downloads from `GET /api/admin/report`.

Access is granted by e-mail allowlist, not a database role, so no migration
is needed:

```bash
# .env — comma-separated; unset disables the back office entirely
ADMIN_EMAILS=you@example.edu.gh,ops@example.edu.gh
```

Signed-in users not on the list get a 403 from every `/api/admin/*` route and
an "Access denied" panel at `/admin`; the Admin nav link (05) only appears
for allowlisted accounts. In local demo mode the seeded account
`ama.serwaa@st.knust.edu.gh` is the administrator.

## Privacy: partial anonymity & coarse location

Two opt-in features (Profile → **Privacy & location**), designed following the
feature advice: anonymity is partial, location is broad-banded, and the app is
fully usable with both switched off.

**Partial anonymity.** A student can post under a nickname (auto-generated at
sign-up, editable any time). Other students then see the nickname, campus,
verified badge, rating and settled-swap count — but not the real name. The
masking happens **on the server** in the `PublicUser` projection
(`src/lib/store.ts`), so the real name never reaches the client in masked
contexts. It is revealed to the other side of a swap only once that swap is
**agreed** (offers and message threads), or after a swap is **settled**
(profile “Vouched by” list) — merely *sending* a proposal never unmasks
anyone. Barter Hall admins still see real identities in `/admin` (flagged
with an “Anon” badge in the People table); the profile copy says so.

**Coarse location.** Distance is shown only as a band relative to the viewer:
`Same hall` → `Within 2 km` → `Same campus` → `Within 5 km` → `Further away`.
Stage one needs no GPS at all: an optional free-text hall plus the campus both
students already have. Stage two is opt-in browser geolocation — coordinates
are **rounded to a ~1 km grid before storage** (`lat`/`lng` columns), the
server returns only the band, and location can be deleted in one click.
Exact distances and raw coordinates are never exposed to other students.
Location handling follows Ghana's Data Protection Act, 2012 (Act 843)
consent expectations; before launch, add the privacy notice for this feature
and check any Data Protection Commission registration obligations.

### Keeping conversations in Barter Hall

Chat messages and swap-proposal notes are checked server-side
(`src/lib/contact-guard.ts`, enforced in `sendMessage`/`createOffer`) for
phone numbers (Ghanaian local and international formats, spaced/dashed or
even spelled out in words), external links, e-mail addresses and social
handles. Hits are rejected with an explanation and never stored, and the
composer warns while typing. Ordinary numbers — quantities, room numbers,
prices, times — are unaffected. This blocks casual off-app contact sharing;
determined evasion (splitting digits across messages, letter-for-digit
substitutions) can still slip through, so treat it as friction plus a clear
norm, not a guarantee.

## Match score

`src/lib/match.ts` ranks a swap 12–99 deterministically: reciprocity (they want what I
have **and** I want what they have) is worth the most, then shared campus, then category
overlap, then the condition of the item I would receive. The board's centre spine shows
the score of whatever row you are hovering.
