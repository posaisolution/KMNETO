# bloque-confianza

## Objective
Add a trust block of verifiable facts to `/` and `/excel`.

## Problem
Neither landing has social proof and there are no real reviews yet.

## Scope (user request, 2026-12-04)
No testimonials, ratings, user counts or invented claims. es-MX copy in i18n files, no logos, mobile-first, existing page styles, near price/CTA. Do not touch `.env.example` or `public/excel/Portada_KmNeto_1080.png`. No push or PR.

## Execution
- Route: delegated writer. Branch: feat/bloque-confianza (from feat/guardar-solo-pro).
- TDD: enabled, runner `npm test` (Vitest, uppercase drive path).
- Delivery strategy: ask-on-risk. Forecast: about 120 authored changed lines.

## Tasks
- [x] T1 Trust block on `/` before the final CTA, with privacy link (RED 1, GREEN; commit 02bc95d)
- [x] T2 Trust block on `/excel` inside the price card (RED 1, GREEN; commit 0b48a65)

## Acceptance criteria
- Every claim is backed by code or existing published copy; none implies free saving.

## Checks
`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Progress and evidence
- RED: `vitest run` on both page tests, 2 failed, 5 passed (one shared run before implementation).
- Final: typecheck and lint clean, `npm test` 483 passed (53 files, with vitest-pool worker termination timeout warnings), build succeeded.
- Native review: not run. Manual browser check: pending.
- Not verifiable from the repository: Hotmart product settings (one-time payment, 7-day guarantee); backed only by existing published copy.
- Follow-ups outside scope: the privacy notice does not mention Mercado Pago; the hero stat "100% Gratis" is ambiguous now that saving requires Pro.
