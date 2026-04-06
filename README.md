# Breville Giveaway Page (Internal OpenAI App)

A production-ready internal web app for secure, one-time Breville discount code claiming.

This implementation is optimized for **Vercel deployment** with:
- **Next.js App Router + TypeScript + Tailwind CSS**
- **NextAuth** for Slack OAuth, internal SSO OAuth scaffolding, and local-dev fallback
- **Postgres (Neon/Vercel Postgres compatible)** via `postgres` for serverless-friendly SQL transactions

---

## Why this architecture

### Frontend
- Single-page App Router experience designed to match the provided premium mockup:
  - muted neutral palette
  - large editorial serif headline
  - centered claim card
  - restrained UI and spacing
  - responsive side imagery framing the card

### Backend
- API routes keep all entitlement logic server-side (`/api/status`, `/api/claim`).
- Coupon assignment uses a DB transaction + row locks (`FOR UPDATE SKIP LOCKED`) to prevent race-condition double assignment.

### Database
- Uses Postgres because it is robust, simple, and first-class on Vercel/Neon.
- Schema supports users, coupon codes, and an audit log.

---

## Core behavior implemented

- One employee can receive exactly one code.
- If already assigned, the same code is always returned.
- New eligible user gets the next available code.
- Claim assignment happens server-side only.
- No full code list is exposed to the client.
- Audit events are logged for claims/errors.
- Unauthorized identities are blocked.
- Graceful handling for exhausted code pool.

---

## Auth modes

Supported sign-in options:
1. **Slack OAuth** (`SLACK_CLIENT_ID` + `SLACK_CLIENT_SECRET`)
2. **Internal SSO OAuth** (`INTERNAL_SSO_*` env vars)
3. **Local development fallback** (`ALLOW_DEV_AUTH=true`, Credentials provider)

> TODO: Replace placeholder env values with real Slack/SSO credentials before production rollout.

---

## Data model

Defined in `frontend/db/schema.sql`:

- `users`
  - `id`, `email`, `slack_username`, `auth_provider`, `auth_subject`, `notes`
- `coupon_codes`
  - `code`, `code_status`, `claimed_at`, `assigned_to`, `import_batch`, `notes`
- `claim_audit_log`
  - `user_id`, `coupon_code_id`, `action`, `auth_provider`, `request_id`, `details`

---

## Spreadsheet import support

Import scripts live in `frontend/scripts`.

### Expected schema
See: `frontend/docs/import-schema.md`

### Features
- Reads `.xlsx` or `.csv`
- Validates malformed rows and duplicate codes
- Handles pre-assigned vs unused vs disabled codes
- Supports `--dry-run`

### Commands

```bash
cd frontend
npm run import:coupons -- --file ./data/sample-import.csv --batch sample-seed --dry-run
npm run import:coupons -- --file ./data/sample-import.csv --batch sample-seed
```

---

## Local development

1. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```

2. Copy env file:
   ```bash
   cp .env.example .env.local
   ```

3. Set `DATABASE_URL` and auth env vars.

4. Initialize DB schema:
   ```bash
   npm run db:init
   ```

5. Seed mock data (optional):
   ```bash
   npm run db:seed
   ```

6. Run app:
   ```bash
   npm run dev
   ```

Open `http://localhost:3000`.

---

## Vercel deployment

1. Create a Postgres database (Neon or Vercel Postgres).
2. Add environment variables from `.env.example` in Vercel Project Settings.
3. Ensure at least one production auth path is configured (Slack and/or internal SSO).
4. Deploy.
5. Run DB initialization once (CI job, one-time script, or secure admin workflow):
   ```bash
   cd frontend
   npm run db:init
   ```

---

## Security notes

- Entitlements are based on authenticated identity (email + provider metadata), not client-only Slack text input.
- Claiming logic is server-only.
- Coupon pool is never sent client-side.
- API only returns the current authenticated user’s assignment.
- Audit records capture claim events and system failures.

---

## Nice-to-have included

- Subtle premium hover/transitions
- Admin-only remaining code count (`ADMIN_EMAILS`)
- Spreadsheet import dry-run mode

