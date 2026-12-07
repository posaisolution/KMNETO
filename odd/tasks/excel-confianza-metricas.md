# Feature: excel-confianza-metricas

## Objective
Raise trust and conversion on `/excel` for Facebook/Instagram ad traffic, and measure it without personal data.

## Problem / why
Cold ad traffic sees the price only near the bottom, has no face behind the product, and we cannot tell which button or section drives the purchase. No real reviews exist: no testimonials, ratings, counts or fake urgency.

## Scope and constraints
- Compact price block after the example figures (inside the hero), before "El problema". Hero buy button must stay on the first mobile screen at 375x740.
- Section "¿Quién hizo KmNeto?" before the FAQ: initial avatar (no photo, swappable), mailto contact.
- Free calculator end-of-results CTA to /excel with the price from one shared constant; must not conflict with the Pro save button.
- UTM: whole query string reaches Hotmart (tests for utm_content and fbclid); docs with the 5 ad URLs.
- Pixel events only after consent and only on /excel: InitiateCheckout with button placement, section visibility once each, mailto click. No consent-rate counter (needs a DB migration; out of scope).
- Copy in `src/lib/i18n/` (es-MX). Do not touch `.env*`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`. No push, no PR.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from the `C:` path.

## Tasks
- [ ] T1 Pixel: placement on InitiateCheckout, section and contact events (consent-gated, queued until loaded). Route: inline (writer).
- [ ] T2 /excel: price block, "quién hizo", placements, section tracker, contact link. Route: inline (writer).
- [ ] T3 Calculator CTA copy + shared price constant. Route: inline.
- [ ] T4 UTM forwarding tests + README ad URLs. Route: inline.

## Delivery
Strategy: `ask-on-risk`. Branch `feat/excel-confianza-metricas` from `fix/excel-cta-movil` (PR #41 is merged on GitHub but local main does not contain it; fetch not authorized).

## Evidence
(filled per task)

## Next step
T1.
