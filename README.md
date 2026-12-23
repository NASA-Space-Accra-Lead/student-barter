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
```

## Match score

`src/lib/match.ts` ranks a swap 12–99 deterministically: reciprocity (they want what I
have **and** I want what they have) is worth the most, then shared campus, then category
overlap, then the condition of the item I would receive. The board's centre spine shows
the score of whatever row you are hovering.
