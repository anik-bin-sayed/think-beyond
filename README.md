# Think Beyond

Next.js App Router community app using TypeScript, Tailwind, Redux Toolkit/RTK Query, Auth.js, Prisma, and PostgreSQL.

## Implemented

- Credentials registration and login with scrypt password hashing, JWT sessions, Google OAuth, and server-side role checks.
- Database-backed feed, create/edit/archive posts, drafts, anonymous publishing, categories, tags, search, and cursor pagination.
- Post reactions, bookmarks, comments/replies, follows, blocks, reports, notifications, profile editing, and signed Cloudinary uploads.
- Admin metrics, user suspension/ban controls, report review, post moderation APIs, and category management APIs.
- Development seed users/posts/categories. Seed demo accounts do not have passwords and are not created in production.

Email verification and password-reset delivery need an email service configuration. Redis-backed shared rate limiting/realtime delivery and multi-image post uploads are not configured here. The current rate limiter is process-local. Cloudinary image public IDs are stored, but automatic asset deletion is not implemented.

## Requirements and setup

- Node.js 20.9+
- PostgreSQL
- npm

1. Keep the existing `.env` private. For a fresh setup, copy `.env.example` to `.env` and configure `DATABASE_URL`, `AUTH_SECRET`, and `AUTH_URL`.
2. Run `npm install`.
3. Generate the Prisma client: `npm run db:generate`.
4. Inspect the database migration state before applying. `npm run db:deploy` applies the checked-in migration and does not reset the database. For a non-empty database without migration history, baseline it first; do not use `migrate reset`.
5. Seed development data with `npm run db:seed` (`NODE_ENV` must not be `production`).
6. Run `npm run dev` and visit http://localhost:3000.

To grant the first administrator, update a trusted account directly in PostgreSQL after registration:

```sql
UPDATE "User" SET "role" = 'ADMIN' WHERE "email" = 'your-trusted-email@example.com';
```

`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` enable Google sign-in. Cloudinary needs `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`; the API secret is used only on the server. Configure secrets in the deployment platform, not in Git.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run typecheck` — TypeScript check
- `npm run lint` — ESLint
- `npm run db:generate` — Prisma Client generation
- `npm run db:deploy` — apply checked-in migrations
- `npm run db:migrate` — development migration workflow
- `npm run db:seed` — seed categories and development content

The health endpoint is `/api/health`. It reports whether `DATABASE_URL` is configured; database credentials and secrets are never returned.
