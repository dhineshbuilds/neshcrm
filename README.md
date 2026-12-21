# NeshCRM

A clean, lightweight CRM built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Auth.js v5 (Google OAuth)**, **Neon PostgreSQL**, and **Drizzle ORM**.

## Architecture

Feature-based folder structure separating routing, domain logic, data access, and shared UI:

```text
src/
├── app/                         # Next.js App Router (thin routing layer)
│   ├── (auth)/login/            # Public sign-in route
│   ├── (dashboard)/             # Protected CRM routes (/, /b2b, /b2b/[id], /b2c, /followups, /settings)
│   ├── api/auth/[...nextauth]/  # Auth.js route handler
│   ├── error.tsx                # Global error boundary
│   ├── not-found.tsx            # 404 page
│   ├── icon.svg                 # App favicon
│   └── layout.tsx               # Root layout
├── components/
│   ├── brand/                   # NeshCRM icon & logo
│   └── layout/                  # AppShell sidebar/topbar & auth-guarded CrmLayout
├── config/
│   └── constants.ts             # Shared statuses, segments, and badge styles
├── db/
│   ├── index.ts                 # Neon serverless client + Drizzle instance
│   ├── schema.ts                # Auth + CRM PostgreSQL schema
│   └── seed.ts                  # Idempotent data import script
├── features/
│   ├── auth/components/         # Google sign-in button
│   ├── b2b/                     # B2B actions, queries, types, and components
│   └── b2c/                     # B2C queries, types, and components
└── lib/
    ├── auth.ts                  # Auth.js v5 config (trustHost + Drizzle adapter)
    ├── counts.ts                # Sidebar aggregate counters
    └── format.ts                # Date & WhatsApp URL helpers
```

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your credentials:
   - `DATABASE_URL` & `DATABASE_URL_POOLED` (Neon)
   - `AUTH_SECRET` (`npx auth secret`)
   - `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` (Google Cloud Console)
   - `ALLOWED_EMAILS` (optional comma-separated allowlist)
3. Push database schema:
   ```bash
   npx drizzle-kit push
   ```
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start local development server
- `npm run build` — Production build
- `npm run start` — Run production server
- `npm run lint` — ESLint checks

## Deployment (Vercel)

1. Import this repository in Vercel.
2. Add all environment variables from `.env.example`.
3. Add your live Vercel URL to Google Cloud Console OAuth settings:
   - **Authorized JavaScript origin:** `https://your-domain.vercel.app`
   - **Authorized redirect URI:** `https://your-domain.vercel.app/api/auth/callback/google`
