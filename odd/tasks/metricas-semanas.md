# metricas-semanas

## Objective
Show periods saved as "Una semana" in `/dashboard/metricas`.

## Problem and why
The metrics page queries only `tipo: 'dia'`, so a saved week is stored but never shown (user report, 2026-12-10). The CSV export already includes weeks.

## Scope (approved by the user, 2026-12-10)
- Weeks count in the total, comparison, weekly chart, platform comparison, net per trip and net per hour.
- Weeks are excluded from best weekdays, net per day record and the costliest-day link.
- Show a visible notice when a week may overlap day records (possible double counting). Never delete or hide data.

## Constraints
No schema change, no calculation change in the engine formulas, every query filters by `userId`, copy lives in the messages file.

## Verification
TDD: enabled (user global instructions, "Strict TDD Mode"). Runner: `npx vitest run` from an uppercase-drive path.
`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

## Tasks
- [x] T1 Include weekly periods in metrics with the rules above, with tests. Route: delegated writer (2+ non-trivial files).

## Progress
Branch `fix/metricas-semanas` from `main` (cba8184). T1 done.

Evidence (2026-12-10):
- RED: targeted vitest run before the implementation, 23 failed, 68 passed (91).
- GREEN: same files, 89 passed and 2 failed because two new fixtures put the day outside the 7-day window; fixtures corrected (expected values unchanged), page tests 27 passed.
- `npm run typecheck`: no errors. `npm run lint`: no errors. `npm run build`: exit 0.
- `npm test`: 833 passed, 2 failed by 5 s timeout in `src/lib/billing/precio-pro.test.ts` (untouched, loaded machine).
- `npx vitest run --maxWorkers=2 --testTimeout=60000`: 82 files, 835 tests passed.
- Commit: the `fix(metricas)` commit that checks off T1.

Decisions taken during T1:
- The overlap notice looks only at the records behind the summary total.
- With only weekly records, net per day shows a dash and the day count shows 0.
- The 7-day query keeps `take: 60`, far above what a 7-day window needs.

Known limitation (existing behavior, not changed): with `7d`, the platform comparison and best weekdays use the latest 60 records, not only the 7-day window.

Review: commit 6c8aa96 assessed medium. Native review was granted, then Gentle AI status failed with `operation_timeout`; the user chose to continue without reporting and the review was declined for this candidate only (no receipt).

## Next step
None for T1. Push and pull request are the user's decision.
