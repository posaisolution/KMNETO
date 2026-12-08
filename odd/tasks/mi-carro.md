# Feature: mi-carro

## Objective
Let a logged-in driver save the data of their car once ("Mi carro") and have the calculator prefill it, so registering a day takes about 20 seconds. Source: Phase 2 of `KmNeto-mejoras-Claude-Code.md` (untracked, repo root).

## Problem / why
Today rent, phone and fuel-estimation data are typed on every jornada.

## Decisions (delegated to the agent by the user: "toma la mejor decisión")
- Rent is NEVER derived or prorated (AGENTS.md section 4; user confirmed on 2026-12-08). Therefore the profile stores each money field twice, both optional and independent: per day and per week (rent and phone/recargas). The calculator prefills the one that matches the selected period ("Un día" -> per day, "Una semana" -> per week). Nothing is divided or multiplied anywhere.
- Profile fields (all optional except the type): `esRentado` (rented vs own; own means no rent prefill), `rentaDia`, `rentaSemana`, `rendimientoKmPorLitro`, `precioLitro`, `celularDia`, `celularSemana`. Gasoline prefill only fills the "Estimar" inputs (rendimiento and precio); the real-gas-spend mode and every other field are untouched.
- Storage: new Prisma model `PerfilCarro` with a unique `userId` (1:1 with User), all columns nullable or defaulted. Additive migration only (new table). Every query filters by `userId` (AGENTS.md section 10).
- Availability: any registered user (free or Pro) can save the profile; it is not Pro-gated because it does not store history (saving jornadas remains Pro-only and server-gated as today).
- UI: new page `/dashboard/mi-carro` reachable from the dashboard navigation; mobile-first form with large inputs and numeric keyboard (`inputMode="decimal"`), a rented/own toggle, "Por día" and "Por semana" pairs, one save button, clear success/error feedback. Validation: money >= 0 and a sane maximum, rendimiento > 0 and <= 50, precio por litro > 0 and <= 100 (shared pure schema with tests).
- Calculator: when the user is logged in and has a profile, prefill per period and show the line "Usando los datos de Mi carro · Editar" (link to /dashboard/mi-carro). When switching Día/Semana, update only fields the user has not edited. Editing a field in the calculator NEVER changes the profile. When logged in without a profile, show the invitation "Guarda los datos de tu carro y registra tu día en 20 segundos" with a link. Anonymous visitors see neither (the free calculator must keep working unchanged for them).
- Prefill logic lives in a pure, tested function (for example `src/lib/perfil-carro.ts`): input profile + period -> prefilled values (strings or undefined). Prefilled values must stay clearly editable.
- Copy only in `src/lib/i18n/messages.ts` (es-MX), no loose strings in components. Neutral wording, no brand logos.
- Do not touch `.env*`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`, `KmNeto-mejoras-Claude-Code.md`.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from the `C:` path.

## Tasks
- [x] T1 Prisma model `PerfilCarro` + additive migration + shared validation schema (pure, tested). Route: delegated writer.
- [x] T2 Server actions to read and save the profile (auth required, filter by userId, validation, tests). Route: delegated writer.
- [x] T3 `/dashboard/mi-carro` page + form + navigation link. Route: delegated writer.
- [x] T4 Pure prefill function (profile + period -> values) with hand-calculated tests. Route: delegated writer.
- [ ] T5 Calculator prefill UI: line "Usando los datos de Mi carro · Editar", invitation, untouched-field rule, profile never mutated. Route: delegated writer.
- [ ] T6 Full checks (tests, typecheck, lint, build) and evidence below.

## Delivery
Strategy: `ask-on-risk`, forecast about 600 authored changed lines: one branch `feat/mi-carro` from `origin/main` (which already contains Phase 1, PR #45), one work-unit commit per task. The user opens the PR; the branch is pushed because the user asked to be told when the PR is ready.
Production note: the migration must be applied in production (`prisma migrate deploy`) before the deploy that uses it. The Vercel Preview build fails on this repo without `DATABASE_URL` (known, accepted by the user).

## Evidence
- T1: RED = `npx vitest run src/lib/perfil-carro-schema.test.ts` failed (module missing, no tests ran); GREEN = 11/11 passed. Docker unavailable, so migration `20261209120000_perfil_carro` was generated from `prisma migrate diff --from-schema origin/main schema --to-schema prisma/schema.prisma --script` (byte-identical to migration.sql). Commit: 2a2ef4c.

- T2: RED = actions test failed to resolve `./perfil-carro` (no tests ran); then 8/9 with one fixture error (mock returned id/userId although the query uses `select`; fixed the mock, expectation unchanged); GREEN = 9/9. Commit: 0a7113e.

## Next step
T3.
