# guardar-solo-pro

## Objective
Saving and editing periods becomes a Pro feature. Calculating stays free.

## Problem
Free accounts can save history (limited to 10 visible records); the approved plan removes free saving.

## Scope (user approved, 2026-12-03)
Registration lands on /pro, server-side Pro guard for create/edit, calculator and dashboard UI, copy and docs. Delete stays allowed. Login unchanged. Every query keeps filtering by userId.
Constraints: es-MX strings in message files; do not touch `.env.example` or `public/excel/`; no push, PR or merge.

## Execution
- Route: delegated writer. Branch: feat/guardar-solo-pro (from main).
- TDD: enabled, runner `npm test` (Vitest, uppercase drive path).
- Delivery strategy: ask-on-risk. Forecast: about 350 authored changed lines.

## Tasks
- [x] T1 Registration lands on /pro (safe `next` respected); /pro shows "Seguir sin Pro" (RED 3 failing, GREEN)
- [x] T2 savePeriodoAction and updatePeriodoAction require Pro (RED 6 failing, GREEN 9/9; commit T1 d7709d8)
- [x] T3 Calculator: "Activa Pro para guardar" without Pro (RED 4 failing, GREEN 20/20; commit T2 36a2a4f)
- [x] T4 Dashboard and edit page: no 10-record limit, read-only without Pro, Pro pitch when empty (RED 7 failing, GREEN 25/25; commit T3 7630081)
- [x] T5 Copy, privacy notice and docs (copy only, no new test; commit T4 bde2838)

- [x] T6 Calculator still renders when the plan read fails (RED 1, GREEN 21/21; commit a874492)
- [x] T7 Remove the 50-record history cap, approved 2026-12-04 so "sin límite" is true (RED 3, GREEN 6/6; commit a3fb0be)

## Acceptance criteria
- New account without `next` lands on /pro and can continue to /dashboard.
- Non-Pro cannot create or edit through actions or URL; can delete and see all their records (no cap).
- No UI or doc text promises free history.

## Checks
`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Progress and evidence
- Note: `docs/lanzamiento.md` exists only on docs/launch-checklist (commit d4bb672), not on main.
- Final run: typecheck clean, lint clean, `npm test` 480 passed (52 files), build succeeded. Native review: not run.
- Pending: update docs/lanzamiento.md line 44 once it reaches main; manual check in a browser.
- Follow-up run (2026-12-04): typecheck clean, lint clean, `npm test` 481 passed (52 files), build succeeded.
- Known limits, unchanged: metrics read the latest 60 day records; the dashboard has no pagination.
