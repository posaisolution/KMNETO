# Feature: mi-cuenta

## Objective
Complete `/dashboard/cuenta` ("Mi cuenta"): show email and name, change password (asking for the current one), show plan and access dates, support contact by email, a richer cancel confirmation, and delete account with typed confirmation. Source: Phase 7 of `KmNeto-mejoras-Claude-Code.md` (untracked, repo root; never touch).

## Problem / why
The page only shows the plan and a cancel button. Drivers cannot change their password or delete their data, and cancelling has no warning about what they lose.

## Decisions (delegated to the agent by the user: "toma la mejor decisión")
- Branch `feat/mi-cuenta` from `origin/main` (contains Phases 1, 2, 4, 5, 6). No schema change expected. If one becomes necessary, STOP and report.
- Auth model: Auth.js v5, credentials, JWT sessions, `passwordHash` on `User`. Reuse the existing hashing/verification and `passwordSchema` from `src/lib/validation.ts` and `src/lib/actions/auth.ts` (read them first; do not invent a new hash scheme). Every query filters by `userId` from `auth()`; never trust a client-sent id.
- Account info: show email (read-only) and name (read-only; no edit in this phase). Plan label and "Acceso hasta" already exist; keep them. Do NOT invent a "next charge date" or payment-method/billing-history links: the provider is Mercado Pago, not Stripe. Leave one clear `// TODO(billing-portal)` comment where those would go and nothing in the UI.
- Change password: form with current password, new password, confirm. Server action: validate with shared pure schema (new != current, confirm matches, same strength rules as register), verify the current password against the stored hash, update the hash, return a clear Spanish success or error. Wrong current password must not reveal anything else; reuse the existing failed-login/lockout counters only if that is simple and already present, otherwise apply a minimal, tested limit; document the choice. JWT sessions cannot be invalidated server-side in this app: do not claim they are; just note it in the doc. Success message: "Contraseña actualizada". Inputs use `autoComplete` (`current-password` / `new-password`), large tap targets, 375px friendly.
- Support: show the existing contact email already used by the project (search `src/lib/i18n/` for the contact address; do not invent one). The WhatsApp button belongs to Phase 8, not this task.
- Cancel confirmation: keep the existing `CancelarSuscripcion` flow (it already has a confirm step) and extend its confirmation body to list what the driver loses when Pro ends: métricas y comparación de plataformas, historial mensual y gráfica, exportar a Excel (CSV); and what is kept: saved jornadas and Mi carro (consistent with the existing text "tus datos se conservan"). No reason survey (it would need storage). Copy in `src/lib/i18n/messages.ts`.
- Delete account: section "Eliminar cuenta" with explanation and a text input; the destructive button is enabled only when the typed text is exactly `ELIMINAR`. Server action: `auth()`, re-check the typed confirmation SERVER-SIDE too, then if the user has an active/pending Mercado Pago subscription cancel it FIRST using the existing `cancelarSuscripcion` logic; if that cancel fails, DO NOT delete and show an error that asks the user to retry. Only then hard-delete the user row (`prisma.user.delete`) so existing `onDelete: Cascade` relations remove periodos, imprevistos, perfil, etc. Verify every relation to `User` cascades (read prisma/schema.prisma) and that nothing is left orphaned (e.g. reset tokens); if something does not cascade, delete it explicitly in a transaction. After deleting, sign the user out and redirect to the landing page with no leftover session. Never log the password or email in error output.
- Privacy notice: add one short sentence in `src/lib/i18n/messages.ts` privacy text stating that the user can delete their account and all saved data from Mi cuenta (find "Cuánto tiempo los conservamos"). Keep es-MX neutral.
- Copy only in `src/lib/i18n/messages.ts`; no loose strings in components; no brand logos.
- Do not touch `.env*`, `.env.example`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`, `KmNeto-mejoras-Claude-Code.md`.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from `C:/Users/HTIJ/Desktop/KMNeto`.

## Tasks
- [x] T1 Pure change-password schema + `cambiarContrasenaAction` (auth required, verify current, update hash) with tests incl. wrong current, same as current, mismatch, no session. Route: delegated writer.
- [x] T2 Account page: email/name section, support email, change-password form, TODO comment for billing portal; page tests. Route: delegated writer.
- [x] T3 Cancel confirmation lists what is lost/kept; tests. Route: delegated writer.
- [x] T4 Delete account: pure confirm-text check, server action (cancel MP first, abort on failure, hard delete, sign out), UI with `ELIMINAR`, privacy sentence; tests incl. cancel-fails-no-delete and wrong confirmation. Route: delegated writer.
- [x] T5 Full checks (tests, typecheck, lint, build) and evidence below.

## Delivery
Strategy `ask-on-risk`, forecast ~600 authored changed lines: one branch, one work-unit commit per task (conventional commits, NO Co-Authored-By or AI attribution per the user's global rule). The user opens the PR; the branch is pushed because the user asked to be notified when the PR is ready.

## Evidence
- T1 (7854681): RED = cuenta.test.ts failed to import ./cuenta, validation.test 5 failures (schema undefined). GREEN = 65 tests pass in src/lib/actions + validation. Lockout: reused the login counters (5 failures = 15 min lock), extracted to src/lib/login-lockout.ts and reused by src/lib/auth.ts. JWT sessions already issued stay valid after a password change (not revocable server-side).
- T2 (fd73a5f, after 7854681): RED = form test import failure, page tests for email/name, form and support link failed. GREEN = 13 tests pass. Page test needed new mocks for prisma and the form (page now reads the user). Contact email: acadevly@gmail.com (already used in privacy text and /excel).
- T3 (401815b, after fd73a5f): RED = list-of-loses/keeps test failed. GREEN = 21 tests in src/components/pro pass.
- T4 (5d8478c, after 401815b): RED = 3 new test files failed to import, privacy and delete-section tests failed. GREEN = full suite pass. Cascade verified in prisma/schema.prisma: PasswordResetToken, Periodo (and Imprevisto via Periodo), PerfilCarro all onDelete: Cascade. MpNotification has no User relation (raw webhook payloads keyed by resourceId), so it is not removed. Sign-out: signOut({ redirectTo: '/' }) after delete. buildDeps moved from pro.ts to src/lib/billing/activar-runtime.ts.
- T5: `npx vitest run --maxWorkers=2 --testTimeout=60000`: Test Files 79 passed (79), Tests 772 passed (772). `npm run typecheck`: no errors. `npm run lint`: no output (clean). `npm run build`: exit code 0. Not done: no visual/browser check.

## Next step
Independent verification, then the user opens the PR.
