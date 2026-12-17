# HerIdea

Turn hidden skills into opportunities.

HerIdea is a mobile-first community, learning and opportunity platform for women. The product specification lives in [`spec.md`](./spec.md).

## Stack

- Next.js 16 + TypeScript + App Router
- Tailwind CSS
- Neon Postgres + Drizzle ORM
- Managed Neon Auth
- Neon Object Storage and Realtime wiring
- Docker-ready standalone build
- Render or AWS ECS/Fargate deployment target

## Local setup

Requirements: Node.js 22+, npm and a Neon Postgres connection for database work.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. The health endpoint is <http://localhost:3000/api/health>.

Authentication UI is available at `/auth/sign-up` and `/auth/sign-in`; successful sign-in lands on `/dashboard`.

For database commands, set `DATABASE_URL` or `DATABASE_URL_DIRECT` in `.env.local`:

```bash
npm run db:generate
npm run db:migrate
```

`DATABASE_URL` should normally be Neon’s pooled connection string for application traffic. Keep `.env.local` out of git.

Neon Auth uses `NEON_AUTH_BASE_URL` plus the locally generated `NEON_AUTH_COOKIE_SECRET`. Object Storage uses the private `uploads` bucket through signed URLs. Realtime uses a server-side sealed-query client; the browser URL is exposed only as `NEXT_PUBLIC_NEON_REALTIME_URL` when a live-query component is added.

## Quality checks

```bash
npm run typecheck
npm run lint
npm run build
```

## Docker

```bash
docker build -t heridea .
docker run --rm -p 3000:3000 --env-file .env.local heridea
```

The image uses Next.js standalone output, runs as a non-root user, and listens on `PORT` (default `3000`). User uploads must use object storage; container disk is not persistent production storage.

## Project structure

```text
src/app/              Next.js routes and UI
src/app/api/health/   deployment health endpoint
src/db/               Neon/Drizzle database client and schema
drizzle/              generated migrations (after db:generate)
spec.md               product and technical specification
Dockerfile            production container
```

## Team workflow

1. Read [`spec.md`](./spec.md) before implementing a feature.
2. Create a feature branch and, when Neon access is configured, use an isolated Neon branch for schema work.
3. Keep authorization and validation in server-side code; do not put database credentials in client components.
4. Add or update tests and run all quality checks before opening a pull request.
