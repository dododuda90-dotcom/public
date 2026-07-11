---
name: Offshore-tracker build & PWA quirks
description: Non-obvious build-time env requirement and PROD-only service worker behavior for the offshore-tracker web artifact.
---

# Offshore-tracker build & PWA quirks

**Build needs env vars even for `vite build`:** `artifacts/offshore-tracker/vite.config.ts`
throws at config load if `PORT` or `BASE_PATH` is missing — this fires for a plain
`vite build`, not just the dev server. Build by hand with `PORT=19822 BASE_PATH=/
pnpm --filter @workspace/offshore-tracker run build`. The workflow already sets them.

**Service worker is PROD-only:** the SW is registered from `main.tsx` gated on
`import.meta.env.PROD`, so it does **not** run under Vite dev. To verify offline
behavior, installability, manifest, or icons, do a production build and statically
serve `dist/public` — screenshots of the dev preview will never exercise the SW.

**Why:** avoids a stale service worker interfering with HMR during development.

**How to apply:** when asked to verify PWA/offline features or debug caching, reach
for a build + serve of `dist/public`; don't expect the dev workflow to reflect SW
changes.
