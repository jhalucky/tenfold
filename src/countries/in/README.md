# India country pack (`IN`)

Empty in Phase 1. Core attendance and payroll engines must never import
India-specific identifiers (PF, ESI, PT, LWF, Form 16, and so on) directly.
They consume this pack through the shared country-pack contract only.

Selected per organization via `Organization.countryCode` (default `IN`).
Currency and timezone stay on the organization (`INR`, `Asia/Kolkata`); they
are not constants inside this pack or the core engines.

## Contract

A country pack may export only the following concerns. Names below are the
intended public surface; implementations land in later phases as clearly
marked configurable data (no invented statutory rates or slabs).

| Module | Responsibility | Must not live in core |
| --- | --- | --- |
| `statutory/` | Deduction definitions, eligibility, contribution bases | PF, ESI, professional tax |
| `tax/` | Income-tax / TDS rule tables | Slabs, regimes, surcharge |
| `holidays/` | National and state holiday calendars | Gazette holiday lists |
| `payslip/` | Payslip sections, labels, statutory footnotes | Form 12BB, Form 16 layout |
| `labour/` | Default week-off, overtime ceilings, min-wage hooks | Factory Act / S&E defaults |
| `currency/` | Display/rounding conventions for the country's currency | Assuming INR in engines |

Each submodule should expose:

- `countryCode: "IN"`
- versioned, data-driven rule records (effective-dated where the law changes)
- a `TODO: verify against official sources` on every numeric rate or slab

## Import rules

- Allowed: `src/countries/<code>/` imported from a country-pack **registry**
  (`src/countries/index.ts`, added later) keyed by `organization.countryCode`.
- Forbidden: `src/features/payroll/**` or attendance engines importing
  `src/countries/in/**` or mentioning PF/ESI in identifiers.
- Adding a country is a new folder (`src/countries/ae/`, …) plus a registry
  entry. No core `switch (country)` on statutory concepts.

## Phase 1 status

This folder is a placeholder so the import boundary exists before payroll.
`index.ts` only exports `countryCode`.
