# Shared kernel

Cross-cutting modules used by every feature. Implemented in later Phase 1 steps:

- `db/` — Prisma client and tenant-scoped `getDb(organizationId)`
- `permissions/` — central `can(user, action, resource)` policy
- `money/` — integer minor-unit arithmetic (paise/cents). Not used until payroll.
- `utils.ts` — shadcn `cn` helper

Do not query tenant tables from here without going through `getDb`.
