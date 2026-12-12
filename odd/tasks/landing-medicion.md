# landing-medicion

## Objective
Measure the main landing (`/`) with the Meta Pixel only after explicit consent, reusing the `/excel` consent flow.

## Problem and why
`/` receives the general traffic and has no measurement. The Pixel is limited to `/excel` (`PIXEL_ROUTE`), and the privacy notice says the Pixel is only for the Excel page.

## Decisions (user, 2026-12-11)
- Previous consent given on `/excel` does NOT carry over: use a new versioned storage key so everyone is asked again with the updated text.

## Scope
- Allow the Pixel on `/` and `/excel` only (strict allow-list). Never on `/calculadora`, `/dashboard`, `/login`, `/registro`, `/recuperar`, `/restablecer`, `/pro`, account pages.
- Events on `/`: PageView, SectionView once per section (fixed labels), and a custom click event for the calculator button with a fixed placement label (hero, sticky, bottom). No personal data in events.
- Consent banner and "Cambiar preferencias de cookies" on `/`.
- Update the privacy notice (3 sentences) to cover both pages and the new events.
- Pixel ID still from `NEXT_PUBLIC_META_PIXEL_ID`; unset or invalid means nothing loads and no banner.

## Constraints
No schema change. Copy in the messages files. No personal data, no tracking before consent. Do not change the `/excel` events.

## Verification
TDD enabled. Runner `npx vitest run` from an uppercase-drive path. `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Tasks
- [x] T1 Pixel allow-list ['/', '/excel'] and versioned key `kmneto.consent.v2`, with tests. Route: delegated writer. Commit c4b448a. RED 8 failed, GREEN 75 passed (src/lib/excel, src/components/excel).
- [x] T2 Mount consent banner, pixel, section views and click events on `/`, with tests. Route: delegated writer. Commit 553760d. RED 9 failed, GREEN 349 passed (src/app, src/lib/excel, src/components).
- [x] T3 Privacy notice update, README and tests. Route: delegated writer. Commit e643688. RED 3 failed, GREEN 9 passed (privacidad).

## Progress
Branch `feat/landing-medicion` from `main`.

## Next step
Final checks and browser check of the banner on 375x740 (not done by the writer).
