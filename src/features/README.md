# Features

Each product area lives in `src/features/<feature>/` with this layout:

```
components/   UI for this feature only
server/       service functions (business rules live here, not in routes)
schema/       Zod schemas shared by client and server
tests/        unit tests for this feature
```

Phase 1 features: `auth`, `organizations`, `sites`, `employees`, `audit`, `onboarding`.

Shared kernel (tenancy, money, permissions) lives in `src/lib/`, not in a feature folder.
