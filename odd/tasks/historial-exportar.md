# Feature: historial-exportar

## Objective
On `/dashboard/metricas` (Pro only) add: a period selector, a weekly-net chart, comparison against the previous period, and a CSV export that opens correctly in Spanish-locale Excel. Source: Phase 6 of `KmNeto-mejoras-Claude-Code.md` (untracked, repo root; never touch).

## Problem / why
Pro drivers can only see the last 7 days. They cannot see trends, compare months, or take their data to Excel.

## Decisions (delegated to the agent by the user: "toma la mejor decisión")
- Branch `feat/historial-exportar` from `origin/main` (already contains Phases 1, 2, 4, 5). No schema change, no migration.
- The whole `/dashboard/metricas` page is already Pro-gated on the server (`getAccesoPro`, `ProLock`) before any query. Keep that: free users see the lock, never an error or data. The CSV route must apply the same server gate.
- Period selector via query string `?p=7d|mes|mes-anterior|3m` (default `7d`), rendered as links (server component, no client state). Invalid value falls back to `7d`. Month boundaries in the same timezone logic the project already uses for dates (check `src/lib/format-date.ts`); do not introduce a date library.
- Period ranges and comparison are PURE functions (e.g. `src/lib/historial-metricas.ts`): `rangoDePeriodo(p, ahora)` -> `{desde, hasta}` plus the previous equivalent range (7d -> previous 7 days; mes -> previous month, same elapsed days is NOT required: compare against the full previous month total only when the period is complete, otherwise compare against the same number of elapsed days; document the choice in the code); `compararNeto(actual, previo)` -> percent change or `null` when previous is 0 or missing (never NaN/Infinity); show "+12% vs. el mes pasado" style copy, and hide the comparison when null.
- Stats keep using `tipo: 'dia'`, `deletedAt: null`, every query filters by `userId`. Remove the old `take: 60` limit for the selected range (bounded by the range itself; cap at a sane maximum, e.g. 1000 rows, for safety).
- Chart: net per ISO-ish week (Monday start) for the last 8-12 weeks, ending on the current week; zero-filled weeks shown as empty bars. No chart library exists in the project and none must be added: render an accessible inline SVG (or CSS) bar chart with an `aria-label`/text summary, positive bars in `text-gain`, negative in `text-danger`, readable at 375px. The weekly aggregation is a pure tested function reusing `resultadoDe`/the calc engine for net (never re-implement formulas). Round only at display.
- CSV export: GET route handler `src/app/dashboard/metricas/exportar/route.ts` (or equivalent) with `?p=` param. Server-side: `auth()`, `getAccesoPro`, filter by `userId`, `deletedAt: null`; return 401/redirect for no session and 403 for non-Pro (no data). Columns (Spanish headers from i18n): fecha, tipo (dia/semana), plataforma, viajes, horas, km, ingreso plataforma, propinas y efectivo, gasolina, renta, celular y recargas, imprevistos, otros gastos, ingreso total, costo total, neto, neto por hora, neto por km. All values come from the calc engine; empty cell for null/undefined (no NaN/Infinity). Numbers with `.` decimal and 2 decimals, `,` separator, CRLF line endings, UTF-8 with BOM (`\uFEFF`), `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="kmneto-<p>-<YYYY-MM-DD>.csv"`. Escape quotes/commas/newlines per RFC 4180 and neutralize CSV formula injection (cells starting with `=`, `+`, `-`, `@`, tab or CR in TEXT fields get a leading `'`; do not alter numeric cells, negative numbers stay numbers). CSV builder is a pure tested function (`src/lib/csv.ts`).
- Export button on the page: a plain link/anchor to the route with the current `p`, large tap target, label "Exportar a Excel (CSV)".
- Copy only in `src/lib/i18n/messages.ts` (es-MX), no loose strings in components. Neutral wording, no brand logos.
- Do not touch `.env*`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`, `KmNeto-mejoras-Claude-Code.md`, `.env.example`.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from `C:/Users/HTIJ/Desktop/KMNeto`.

## Tasks
- [x] T1 Pure period ranges + previous-period comparison with hand-calculated tests. Route: delegated writer.
- [x] T2 Pure weekly-net aggregation (8-12 weeks, zero-filled) with hand-calculated tests. Route: delegated writer.
- [x] T3 Pure CSV builder (BOM, CRLF, escaping, formula neutralization) with tests. Route: delegated writer.
- [x] T4 Export route handler (auth, Pro gate, userId filter) with tests incl. 401/403 and BOM/headers. Route: delegated writer.
- [x] T5 Metricas page: selector, comparison line, chart component, export button, i18n copy, page tests (free user still sees lock). Route: delegated writer.
- [x] T6 Full checks (tests, typecheck, lint, build) and evidence below.

## Delivery
Strategy `ask-on-risk`, forecast ~700 authored changed lines: one branch, one work-unit commit per task (conventional commits, NO Co-Authored-By or AI attribution per the user's global rule). The user opens the PR; the branch is pushed because the user asked to be notified when the PR is ready.

## Evidence
Route: single delegated writer for T1-T6 (triggers: 2+ non-trivial files per task). TDD: Vitest, RED then GREEN per task.

- T1 (ec3dd17): RED `Failed to resolve import "./historial-metricas"` (no tests ran); GREEN 12/12. Decisions: ranges are local-midnight `[desde, hasta)`; 7d = today + 6 days (prev = 7 days before); `mes` = day 1 to today, previous = same elapsed days of previous month capped at its end (current month is never complete); `mes-anterior` = full month vs full month before; 3m = 90 days (prev = 90 days before). `compararNeto` returns percent, null for previous 0/missing/non-finite, divides by |previous|.
- T2 (b55c0d3): RED `netoPorSemana is not a function` (4 failed); GREEN 16/16. 8 Monday-start weeks (`SEMANAS_GRAFICA`), zero-filled, Sunday belongs to the week of the preceding Monday.
- T3 (099fc9b): RED `Failed to resolve import "./csv"`; GREEN 7/7. Per-column decimals (default 2, viajes 0), BOM, CRLF, RFC 4180, `'` prefix only on text/headers.
- T4 (c7dcf54): RED `Failed to resolve import "./route"`; GREEN 6/6 (401, 403 with no query, userId/deletedAt/range filter, BOM bytes EF BB BF, headers, empty cells for null). Follow-up fix 5b5ae08: build rejected `export const dynamic` under cacheComponents; removed (route is dynamic anyway), 6/6 still green.
- T5 (09bb4de): RED 5 failed (selector, aria-current, export href, userId filter, chart/comparison); chart component 3/3. GREEN: metricas page + components 105 passed. One pre-existing assertion changed: `queries metrics for Pro users` expected `findMany` x1, now x2 (selected range + history window for chart/comparison); expected values unchanged otherwise.
- T6 (this docs commit; previous work-unit commit 5b5ae08): `npx vitest run --maxWorkers=2 --testTimeout=60000` 74 files / 724 tests passed; `npm run typecheck` exit 0; `npm run lint` exit 0; `npm run build` succeeded, `/dashboard/metricas/exportar` listed as dynamic route.
- Not done: no visual/browser check of the page at 375px; CSV not opened in real Excel.

## Decisions taken where the spec was open
- 7d keeps the legacy anchored-on-latest-jornada summary (take 60); other periods query the exact range (cap 1000). A second query (cap 1000) feeds the 8-week chart and the previous-period comparison (always relative to today).
- Weekly challenge (RetoSemanal) always uses the last 7 days; the summary card follows the selected period.
- CSV exports all non-deleted `dia` and `semana` rows in the selected range, ordered by date ascending.

## Next step
Independent verification, then the user opens the PR.
