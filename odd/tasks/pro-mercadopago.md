# Feature: KmNeto Pro (Mercado Pago subscription)

Branch: feat/pro-mercadopago
TDD: enabled (source: orchestrator config "Strict TDD Mode"), runner: `npm test` (vitest)
Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`
Delivery strategy: ask-on-risk

## Objective
Monthly $149 MXN subscription via Mercado Pago (MX). Free calculator without account keeps working.

## Free/Pro split (approved)
- No account: calculator (day/week).
- Free account: save calculations, recent history (last 7 days or 10 records, to be tuned).
- Pro: full history, /dashboard/metricas (averages, best days, weekly goal), reports.

## Constraints
- Never assume payment: only an approved payment extends `paidUntil` (= payment date + 1 month).
- Pro if today <= paidUntil + PRO_GRACE_DAYS (default 3).
- Cancel keeps access until paidUntil. Losing Pro never deletes data.
- Webhook: validate signature (MP_WEBHOOK_SECRET), never trust payload, fetch resource from MP API, idempotent.
- Portable cron: `GET /api/cron/revisar-suscripciones` with CRON_SECRET (no vercel.json by default).
- Test credentials only. Cancel status string in MP API is `canceled` (one "l").
- Unconfirmed in docs (verify with sandbox): signature manifest/algorithm, payment and authorized_payment status enums.

## Tasks
- [x] T1 Prisma migration (User billing fields, MpNotification) + env vars + ci.yml placeholders
- [x] T2 Pure access logic `src/lib/billing/` (`tienePro`, paidUntil calc) with tests
- [x] T3 Mercado Pago API client + "activar Pro" action (reuse pending/active)
- [x] T4 Webhook POST /api/webhooks/mercadopago (signature, idempotency, fetch, update)
- [x] T5 Cron route (CRON_SECRET) re-sync of expiring/expired users
- [x] T6 Server-side Pro gating (metricas, history limit, Pro API routes)
- [x] T7 Screens: /pro, /pro/confirmando, locks, banners, Mi cuenta + cancel
- [x] T8 `next` redirect param in login/register (same-origin validated)
- [x] T9 Payment-failed / access-lost emails (Resend, fail-open)
- [x] T10 Docs: env vars, test-user steps, MP panel webhook setup

## Progress / evidence
T1+T2: tests 96/96, lint clean, tsc clean in src (only stale .next/types errors). Migration hand-written, not yet applied to a DB. Route: delegated writer.
T3: tests 116/116, lint clean, tsc clean in src. Route: delegated writer.
T4: tests 164/164, lint clean, tsc clean in src. Signature spec from official SDK source; authorized_payment shape and status enums to verify in sandbox. Route: delegated writer.
T5: tests 186/186, lint clean, tsc clean in src. Payment recovery uses GET /authorized_payments/search?preapproval_id (query semantics to verify in sandbox). Route: delegated writer.
T6: tests 203/203, lint clean, tsc clean in src. Non-Pro: history limited to 10 (query-level), metricas locked without querying data. Route: delegated writer.
T7: tests 258/258, lint clean, tsc clean. next build compiles all routes but aborts at the end with a Next.js security advisory (16.4.3, fixed in 16.4.6) - pending user decision. Removed runtime/dynamic exports from webhook and cron routes (incompatible with cacheComponents). Route: delegated writer.
T8: tests 318/318, lint clean, tsc clean. safeNextPath rejects //, backslashes, schemes and (multi-)encoded variants; actions re-sanitize server-side. Reset-password flow does not keep next (known gap). Next upgraded to 16.4.6, build passes. Route: delegated writer.

T9: tests 358/358, lint clean, tsc clean. Migration 20261202060012_billing_notice applied on docker DB (5434) via migrate dev; also applied the pending pro_billing one. Route: delegated writer.
T10: docs/pro-mercadopago.md written (env vars, panel setup, cron for Vercel and Hetzner, sandbox test steps, items to verify). Route: inline (single doc).

## Next step
Done. Handoff: sandbox verification list in docs/pro-mercadopago.md section 6.
