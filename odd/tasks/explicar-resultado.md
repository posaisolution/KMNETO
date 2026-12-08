# Feature: explicar-resultado

## Objective
Explain the result in plain language, especially when it is negative (Phase 4), and make the weekly challenge useful when the net per trip or per hour is zero or negative (Phase 5). Source: Phases 4 and 5 of `KmNeto-mejoras-Claude-Code.md` (untracked, repo root).

## Problem / why
When a jornada ends negative the app only paints the number red; and the weekly challenge shows "—" with no explanation when net per trip or per hour is <= 0. These are the moments of highest product value.

## Decisions (delegated to the agent by the user: "continúa", same autonomy as Phases 1 and 2)
- Messages come from simple rules, NO AI and no network. Every number in a message is computed in pure functions under `src/lib/calc/` from the values the calculation already produces (neto, ingresoTotal, costos por rubro, puntoEquilibrioViaje, puntoEquilibrioHora, netoPorHora). Rounding only when formatting for display (AGENTS.md section 4: never in intermediate steps). Division by zero gives null and the corresponding sentence part is omitted, never "NaN" or "Infinity".
- Biggest cost = the largest of gasolina, renta, celular, imprevistos, otros gastos, expressed as a percentage of ingresoTotal; ties break in that fixed order; if ingresoTotal is 0/null or every cost is 0, omit the percentage/biggest-cost part.
- Phase 4 texts (period-aware wording: "Este día" / "Esta semana"). Negative: "{Este día} perdiste $X. {Rubro} se llevó el P% de lo que cobraste. Para salir tablas necesitabas al menos $A por viaje o $B por hora." (A = puntoEquilibrioViaje, B = puntoEquilibrioHora; omit a part when null). Positive: "Te quedaron $X limpios: $Y por hora. Tu gasto más grande fue {rubro} (P% del ingreso)." (omit the per-hour part when there are no hours). Exactly zero: a short "quedaste en tablas" sentence. Place it directly under "Ganancia neta" in the calculator results, visible to free users too, with sufficient contrast and no layout shift on mobile.
- Phase 5 (Métricas > Reto semanal, Pro area as today): if net per trip or per hour is <= 0, replace the "—" with: "Con tus números actuales no llegas a la meta: cada viaje te cuesta más de lo que te deja. Primero baja tus costos o sube tu ingreso por viaje." plus a link to the jornada with the highest total cost in the same window the page already uses (`/dashboard/periodos/[id]`). If there are fewer than 3 jornadas, show: "Estimado con pocas jornadas; mejora conforme registres más". Validate the weekly goal: only positive numbers, maximum 100000, on the server (action or wherever the goal is saved today) and in the form, with clear Spanish errors. Existing saved goals stay valid.
- No Prisma schema change is expected. If the goal storage needs one, STOP and report instead of improvising.
- Copy only in `src/lib/i18n/messages.ts` (es-MX), with formatter functions/templates, no loose strings in components. Reuse the existing money formatter.
- Do not touch `.env*`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`, `KmNeto-mejoras-Claude-Code.md`.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from the `C:` path. Acceptance example (from the source doc): ingreso $2,594.30, gasolina $500, renta $2,143 -> message says it was a loss, renta is the main cost with its percentage, and shows the two break-even minimums (hand-calculate every expected value).

## Tasks
- [x] T1 Pure `explicarResultado` (+ biggest cost, period-aware, null-safe) with hand-calculated tests. Route: delegated writer.
- [x] T2 Show the explanation under "Ganancia neta" in the calculator results (copy in messages.ts, component tests). Route: delegated writer.
- [x] T3 Pure reto evaluation (`<= 0` state, few-jornadas state, highest-cost jornada) with hand-calculated tests. Route: delegated writer.
- [x] T4 Métricas Reto semanal UI: explanatory message, link, few-jornadas notice. Route: delegated writer.
- [x] T5 Goal validation (positive, max 100000) server and form side, with tests. Route: delegated writer.
- [x] T6 Full checks (tests, typecheck, lint, build) and evidence below.

## Delivery
Strategy: `ask-on-risk`, forecast about 500 authored changed lines: one branch `feat/explicar-resultado` from `origin/main` (contains Phases 1 and 2), one work-unit commit per task. The user opens the PR; the branch is pushed because the user asked to be told when the PR is ready. No migration expected.

## Evidence
- T1: RED `npx vitest run src/lib/calc/explicar.test.ts` and `src/lib/i18n/explicar-resultado.test.ts` failed with "Failed to resolve import" (modules absent). GREEN: `npx vitest run src/lib/calc src/lib/i18n` -> 5 files, 52 tests passed. Acceptance example (viajes 10, horas 6, ingreso 2594.30, gasolina 500, renta 2143): costo 2643, neto -48.70, renta 2143/2594.30 = 82.6% -> 83%, minimos 264.30/viaje and 440.50/hora. Commit cd6e267.
- T2: RED `npx vitest run src/app/calculadora` -> 3 failed | 41 passed (new explanation tests). GREEN after rendering `<p role="status">` inside the net card: 44 passed. Existing selectors `/\$550\.00/` etc. became ambiguous (the figure now also appears in the message) and were anchored to `^...$`; expected values unchanged. Commit 40dae8b.
- T3: RED `npx vitest run src/lib/metricas.test.ts` -> 10 failed | 13 passed (evaluarReto/jornadaMasCara missing). GREEN: 23 passed. Pure functions live in `src/lib/metricas.ts` (`evaluarReto`, `jornadaMasCara`; `RegistroDia` gained optional `id` and `costoTotal`). Commit 6542f97.
- T4: RED `npx vitest run src/components/dashboard/reto-semanal.test.tsx src/app/dashboard/metricas` -> 6 failed | 10 passed. GREEN `npx vitest run src/components/dashboard src/app/dashboard/metricas` -> 4 files, 26 passed. The old `sinEstimacion` copy wrongly claimed a negative net when there was simply no data; it now asks for data, and the new `sinMargen` copy covers the <= 0 case. Commit 35537ab.
- T5: RED `npx vitest run src/lib/metricas.test.ts src/components/dashboard/reto-semanal.test.tsx` -> 9 failed | 31 passed. GREEN `npx vitest run src/lib/metricas.test.ts src/components/dashboard src/app/dashboard/metricas` -> 5 files, 59 passed. The weekly goal is NOT stored anywhere (React state in `RetoSemanal`, never sent to the server), so there is no server action to validate; the pure `validarMetaSemanal` runs in the form, and no schema change was needed. Commit 76c9dae.
- T6: `npx vitest run --maxWorkers=2 --testTimeout=60000` -> 70 files, 685 tests passed; `npm run typecheck` clean; `npm run lint` clean; `npm run build` succeeded. Visual 375px browser check not done (reasoned from markup only).

## Next step
Open the PR (user).
