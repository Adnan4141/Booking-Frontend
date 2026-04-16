This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Catalog, database, and auth

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `AUTH_SECRET` (use a long random string for local dev).
2. Apply the schema and seed catalog plus bootstrap users:

```bash
cd frontend
npx prisma db push
npx prisma db seed
```

3. Default seed passwords (override with `SEED_ADMIN_PASSWORD` / `SEED_STAFF_PASSWORD`):

- **admin@example.com** — password `admin-dev-change-me` (role **ADMIN**; required for `/admin/**` and admin APIs).
- **staff@example.com** — password `staff-dev-change-me` (role **STAFF**).

4. Sign in at `/login` (redirects from `/admin` when unauthenticated). The dashboard loads rooms, picnic spots, and party venues from **`GET /api/resources`**.

5. Booking and availability use **`startAt` / `endAt` as ISO datetimes (UTC)**. Picnic rules require the interval to fall on a single **UTC calendar day**; see `.env.example` for a short timezone note.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

This repository keeps the Next.js app under **`frontend/`**, not at the Git root. Configure Vercel in one of these ways:

### Option A (recommended): Root Directory = `frontend`

1. In Vercel: **Project → Settings → General → Root Directory** → set to `frontend` and save.
2. Leave **Install Command** and **Build Command** empty (defaults: `npm install`, `npm run build` from that folder).
3. If you previously used a custom install/build, clear those overrides so they are not empty strings only — they must fall back to defaults.
4. **Environment variables** (Project → Settings → Environment Variables), for Production (and Preview if you use it):
   - `DATABASE_URL` — required at build time for Prisma. For a quick deploy you can use `file:./prisma/dev.db` (same as local), but **SQLite on Vercel serverless is ephemeral** (data resets, not ideal for production). Plan on **Postgres** (e.g. Neon) or **Turso** and switch `provider` in `prisma/schema.prisma` when you go live.
   - `AUTH_SECRET` — long random string (`openssl rand -base64 32`).
   - `AUTH_URL` — your production site URL, e.g. `https://your-project.vercel.app` (NextAuth v5 expects this in production).

5. After the first deploy, run migrations/seed from your machine against the production database URL, or use a CI job — `prisma db push` / `prisma db seed` are not run automatically on Vercel.

### Option B: Git root as Vercel root

The repository includes **`vercel.json`** at the Git root so install/build run in `frontend/` without changing Root Directory. If you instead use **Option A**, delete **`vercel.json`** at the repo root (or remove its `installCommand` / `buildCommand` in the Vercel dashboard) so Vercel does not run `npm ci --prefix frontend` from the wrong working directory.

### Common failures

| Symptom | What to check |
|--------|----------------|
| “No Next.js version detected” / wrong framework | Root Directory must be **`frontend`**, or use root **`vercel.json`** as in Option B. |
| Prisma / `DATABASE_URL` errors during **build** | Set `DATABASE_URL` in Vercel env vars for all environments that build. |
| Auth fails in production | `AUTH_SECRET` and `AUTH_URL` set; redeploy after changing env. |
| API routes 500 / DB empty on Vercel | SQLite file is not persisted across invocations; use a hosted database for real traffic. |

More detail: [Next.js on Vercel](https://nextjs.org/docs/app/building-your-application/deploying).
