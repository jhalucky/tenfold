# Tenfold

Attendance-to-payroll SaaS for frontline workforces. Launch market: India.
Phase 1 is the foundation: multi-tenant organizations, sites, employees, and
an audit log.

## Prerequisites

- Node.js 20+ (`nvm use` reads `.nvmrc`)
- Docker (for local Postgres)

## Setup

```bash
nvm use
cp .env.example .env
# Set AUTH_SECRET: openssl rand -base64 32
npm install
npm run db:up
npx prisma generate
```

Local Postgres is mapped to **host port 5434** so it does not collide with
other Postgres instances on this machine.

The Prisma schema is in `prisma/schema.prisma`. After the schema is approved:

```bash
npx prisma migrate dev --name init
# then apply prisma/employee_assignment_no_overlap.sql in that migration
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app redirects to
`/en` (Hindi is `/hi`). Sign up creates an organization, owner user, and
membership in one transaction.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm test` | Vitest |
| `npm run db:up` | Start local Postgres |
| `npm run db:down` | Stop local Postgres |
| `npm run db:generate` | Generate Prisma Client |

## Stack

Next.js (App Router) + TypeScript (strict) + Tailwind + shadcn/ui + Prisma +
PostgreSQL + next-intl (en, hi) + Vitest. Auth.js is added in Step 3.
BullMQ/Redis wait until the payroll phase.

## Layout

```
src/app/[locale]/          routes (locale-prefixed)
src/features/<feature>/    components, server, schema, tests
src/lib/                   tenancy, permissions, money
src/countries/in/          India country pack (empty contract in Phase 1)
messages/                  en.json, hi.json
prisma/                    schema (models in Step 2)
```
