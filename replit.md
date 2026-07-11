# Offshore Shift Tracker

A production-quality PWA for offshore workers to log rotations, track transit days, and calculate day-rate earnings — with a native iPhone (Apple HIG) look and full offline support.

## Run & Operate

- `pnpm --filter @workspace/offshore-tracker run dev` — run the web app (uses `PORT`/`BASE_PATH` from the workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/offshore-tracker run typecheck` — typecheck the web app
- `pnpm run typecheck` — full typecheck across all packages
- `PORT=19822 BASE_PATH=/ pnpm --filter @workspace/offshore-tracker run build` — production build (see Gotchas: both env vars are required even for a build)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React 19 + Vite 7, wouter (routing), TanStack Query, react-hook-form + Zod, Tailwind + shadcn/ui, Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (generates `@workspace/api-client-react` hooks + query-key getters)

## Where things live

- `artifacts/offshore-tracker/` — the web PWA (served at base path `/`)
  - `src/pages/` — route pages (dashboard, shifts/index, shifts/new, shifts/[id], calendar, earnings, settings, not-found)
  - `src/components/` — shared UI (page-header, stat-card, status-pill, segmented-control, shift-card, live-status-banner, save-rotation-dialog, upcoming-rotations, earnings-chart) + `ui/` shadcn primitives
  - `src/lib/` — pure logic, no React: `dates.ts`, `format.ts`, `rotation.ts` (predictions), `shift-status.ts` (onboard/home), `earnings.ts` (aggregation), `constants.ts`
  - `src/hooks/` — `use-theme.ts` (default `auto`), `use-live-status.ts`
  - `src/index.css` — iOS design tokens (system blue accent, system font stack, safe-area utils)
  - `public/` — PWA assets: `manifest.json`, `sw.js`, `offline.html`, `icons/` (copied to `dist/public` on build)
- `artifacts/api-server/` — Express API (`/api/*`); routes in `src/routes/`
- `lib/db/src/schema/` — Drizzle schema (source of truth for `settings`, `shifts`, `travel_days`)
- `lib/api-client-react/` — generated React Query hooks (do not hand-edit generated files)

## Architecture decisions

- **Predicted rotations are never persisted.** `src/lib/rotation.ts` projects on-duty windows from the user's rotation scheme; each prediction is tap-to-save into a real *planned* shift via the shared `SaveRotationDialog`. Saved shifts are matched to predictions by start date so saved ones drop off the upcoming list.
- **Live "onboard vs home" status is derived, not stored.** `src/lib/shift-status.ts` computes it purely from shift date ranges vs today. The Logbook's **Current** tab only appears while onboard.
- **Earnings model:** onboard days pay 1.0× the day rate, transit/travel days pay 0.5×. The server computes and stores the totals; the client only displays and breaks them down.
- **PWA is hand-rolled** (no `vite-plugin-pwa`, no extra deps). The service worker is registered PROD-only from `main.tsx`.
- **Business logic is isolated in `src/lib/`** as pure functions so pages stay declarative and the maths is unit-testable.

## Product

- **Dashboard** — live onboard/home banner with rotation progress, key stats, earnings chart, and the next 6 predicted rotations (tap to save).
- **Logbook** — Current (only when onboard) · Planned · Completed shifts.
- **Shift detail** — earnings breakdown, inline edit, travel-day itinerary (add/remove), delete.
- **Calendar** — a full rotation year; real shifts, travel days, and predicted rotations; tap a prediction to save it.
- **Earnings** — by year, by month, and per shift.
- **Settings** — default day rate/currency and rotation scheme (preset or custom).
- Installable on iOS + Android, works offline (cached shell + last-known API reads), adaptive light/dark theme.

## User preferences

- Accent color is iOS system blue (`#007AFF` light / `#0A84FF` dark); use the system font stack (no Google Fonts).
- Keep the app installable and zoomable — never set `maximum-scale` on the viewport.
- No scope creep: implement what is asked, preserving all existing functionality.

## Gotchas

- **The Vite build requires `PORT` and `BASE_PATH` env vars** — `vite.config.ts` throws at config load if either is missing, even for `vite build` (not just dev). The workflow provides them; when building by hand, pass `PORT=19822 BASE_PATH=/`.
- **The service worker only runs in a production build**, not in Vite dev. Verify offline/installability with a build + static serve of `dist/public`, not the dev server.
- **Radix `Select` + async form values:** if a Select's value is set *after* mount (react-hook-form `reset`/`setValue`/`values` fed by fetched data), the trigger shows the placeholder instead of the selected label. Fix by keying the Select on its resolved value (`<Select key={field.value} …>`) so it remounts with the value as its initial state. See `.agents/memory/radix-select-async-value.md`.
- **Base path is `/`.** In app code use `import.meta.env.BASE_URL` (has a trailing slash) for asset/SW URLs; don't hardcode root-relative paths that could escape the artifact.
- **All date values are calendar dates, not instants.** Shift start/end, travel days, and `rotationStartDate` represent whole days. Some are stored as UTC-midnight ISO (e.g. `2026-07-01T00:00:00.000Z`). Never parse them with `new Date(str)` for display or comparison — in negative-offset timezones the day shifts back by one. Always go through `lib/dates.ts` (`parseISODate` reads the leading `yyyy-MM-dd` directly) and `lib/format.ts`. Write dates as date-only `yyyy-MM-dd`.
