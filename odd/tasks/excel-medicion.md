# Feature: excel-medicion

## Objective
Measure the Facebook/Instagram ad traffic on `/excel` with the Meta Pixel, only after consent, and make the page honest and contactable before ads run.

## Problem / why
Ads will point to `/excel`. Without measurement they cannot be optimized; the privacy notice would become false once a pixel exists; `privacidad@kmneto.app` does not work (confirmed by the user).

## Scope and constraints
- Pixel on `/excel` only. ID from `NEXT_PUBLIC_META_PIXEL_ID`; unset or not all digits means no script and no banner.
- Events: PageView and InitiateCheckout. No personal data sent by our code.
- Banner with equal "Aceptar" / "Rechazar"; script not requested without acceptance; choice persisted and changeable from the `/excel` footer; never covers the sticky buy bar.
- Public contact: acadevly@gmail.com (mailto on `/excel`); it also replaces privacidad@kmneto.app.
- Copy in `src/lib/i18n/` (es-MX). No testimonials, counts or urgency.
- Do not touch `.env*`, `.claude/`, `public/excel/Portada_KmNeto_1080.png`. No push, no PR.

## TDD
Enabled (source: user global instructions). Runner: `npm test` (Vitest, run from the `C:` path).

## Tasks
- [x] T1 Consent store, pixel loader, consent UI, wired into `/excel` and the buy button. Route: delegated direct (this writer).
- [x] T2 Privacy notice: pixel disclosure, truthful ads statement, new contact address. Route: delegated direct.
- [x] T3 `/excel` copy (example badge, 15 minutes vs two weeks) and mailto contact. Route: delegated direct.
- [x] T4 Variable documentation and full verification. Route: delegated direct.

## Delivery
Strategy: `ask-on-risk`. Forecast: ~450 authored lines. One branch, `feat/excel-medicion`, from `chore/quitar-nombre-excel`.

## Evidence
- T1 `7a06508`: RED observed (unresolved imports, 3 files failed), GREEN 34 tests in the excel files. Assessed tier: not run (receipt-driven review not assessed).
- T2 `ca54451`: RED observed (3 privacy tests failed).
- T3 `51e6b24`: RED observed (3 page tests failed).
- T4 `465a7d0`: README variable table. `docs/lanzamiento.md` is not on this branch (it lives on `docs/launch-checklist`).
- Final: `npm run typecheck` and `npm run lint` exit 0; `npx vitest run --maxWorkers=2 --testTimeout=60000` 56 files, 508 tests passed; `npm run build` exit 0 with a pixel ID set.
- Unverified: behavior of the real Meta script (no events were sent), layout in a real browser.

## Next step
User: set the Vercel variable, redeploy, test in Events Manager. Push/PR are the user's decision. Add the variable to `.env.example` and `docs/lanzamiento.md`.
