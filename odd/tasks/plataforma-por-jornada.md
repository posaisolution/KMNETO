# Feature: plataforma-por-jornada

## Objective
Let a driver record which app (Uber, DiDi, inDrive, Varias) each saved jornada belongs to, and compare the apps in Métricas ("¿Qué app te deja más?"). Source: Phase 1 of `KmNeto-mejoras-Claude-Code.md` (untracked, repo root).

## Problem / why
The sales page promises comparing apps, but the web app does not know the platform of a jornada: the schema only has `ingresoPlataforma`.

## Decisions (delegated to the agent by the user: "toma la mejor decisión")
- Prisma: new enum `Plataforma { UBER DIDI INDRIVE VARIAS }` and `Periodo.plataforma Plataforma?` (nullable). Additive migration only; existing rows stay `null` and show as "Sin plataforma". No calculation changes for existing jornadas.
- Rent stays an open per-period field (AGENTS.md section 4; decision confirmed by the user on 2026-12-08). Phase 3 of the source doc is NOT part of this feature.
- Comparison is a pure function in `src/lib/calc/`: group saved periods by platform, excluding `VARIAS` and `null`; per platform compute the metrics from SUMMED totals (not an average of ratios) using the existing calc functions; divisions by zero give `null`. Best app = highest neto por hora among platforms with a non-null value; no highlight if none. "With data" = at least one jornada.
- Selector: large tap targets (min 48px), single choice, optional (tap again to clear), neutral text labels only (no logos or brand imitation, AGENTS.md section 5).
- Default platform on /calculadora: the platform of the user's most recent saved jornada (server-side); none for free users or when there is no history. No localStorage.
- Saving stays Pro-only and server-gated as today (`src/lib/actions/periodos.ts`). Métricas stays Pro-locked as today.
- Copy only in `src/lib/i18n/messages.ts` (es-MX). Exact texts: section title "¿Qué app te deja más?"; empty state "Registra jornadas de al menos dos apps para compararlas"; small note that "Varias" is excluded from the comparison.
- Do not touch `.env*`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`, `KmNeto-mejoras-Claude-Code.md`.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from the `C:` path.

## Tasks
- [x] T1 Schema + migration + validation + save/edit action persist `plataforma` (Pro gate intact). Route: delegated writer.
- [x] T2 Pure `compararPlataformas` in `src/lib/calc/` with hand-calculated tests (weighted totals, VARIAS/null excluded, zero divisions, best pick, <2 platforms). Route: delegated writer.
- [x] T3 Selector in /calculadora and /dashboard/periodos/[id]; default = last used. Route: delegated writer.
- [x] T4 Platform shown on each historial card ("Sin plataforma" for null). Route: delegated writer.
- [x] T5 Métricas section "¿Qué app te deja más?" using T2. Route: delegated writer.
- [x] T6 Full checks (tests, typecheck, lint, build) and evidence below.

## Delivery
Strategy: `ask-on-risk`, forecast about 450-550 authored changed lines: one branch `feat/plataforma-por-jornada` from `origin/main`, one work-unit commit per task. The user opens the PR; the agent pushes the branch only because the user asked to be notified when the PR is ready.
Production note: the migration must be applied in production (`prisma migrate deploy`) before the deploy that uses it.

## Evidence
- T1 (commit b34656a "feat(db): add optional plataforma to periodos"): RED = validation.test.ts + actions/periodos.test.ts, 5 failed / 23 passed (plataforma not accepted/persisted). GREEN = 2 files, 28 passed; `tsc --noEmit` clean. Docker unavailable locally, so migration `20261208120000_periodo_plataforma` was written by hand (CREATE TYPE "Plataforma"; ALTER TABLE "Periodo" ADD COLUMN "plataforma" "Plataforma" nullable) and `prisma generate` run; it was NOT applied to any DB.
- T2 (commit 4a7cfc3 "feat(calc): compare platforms by net per hour, trip and km"): RED = plataformas.test.ts failed to load (module `./plataformas` missing, "no tests"). GREEN = src/lib/calc 2 files, 26 passed; `tsc --noEmit` clean.
- T3 (commit 9f70a5c "feat(calculadora): add platform selector"): RED = 10 failed / 23 passed across selector, calculadora page and periodos/[id] page tests (component and props missing). GREEN = 3 files, 37 passed; `tsc --noEmit` clean.
- T4 (commit 7758a23 "feat(historial): show the platform on each jornada"): RED = 2 failed / 5 passed in dashboard/page.test.tsx (platform label absent). GREEN = 7 passed; `tsc --noEmit` clean.
- T5 (subject "feat(metricas): add the "¿Qué app te deja más?" comparison"): RED = 3 failed / 5 passed in metricas/page.test.tsx (section absent). GREEN = 8 passed; `tsc --noEmit` clean.

- T5 commit 48a0543. T6 (final checks, from C:/Users/HTIJ/Desktop/KMNeto): full vitest 61 files / 581 tests passed; `npm run typecheck` clean; `npm run lint` clean; `npm run build` OK. No visual browser check was done (layout reasoned from markup at 375px).

## Next step
Open the PR (user). Apply migration 20261208120000_periodo_plataforma in production with `prisma migrate deploy` before deploying.
