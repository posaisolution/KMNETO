# Feature: excel-landing

## Objective
Add a sales landing page at `/excel` for the product "Calculadora de Ganancia Real para Choferes · KmNeto" sold through Hotmart.

## Problem / why
Paid traffic (Facebook/Instagram, mostly mobile) needs a dedicated sales page that forwards ad tracking parameters to the checkout.

## Scope and constraints
- Authorized: new files only (plus committing the provided images in `public/excel/`). No changes to existing pages, components or styles. No new dependencies.
- Next.js 16 App Router + Tailwind v4. `next/image` for images.
- Spanish (es-MX) copy verbatim from the request, centralized in `src/lib/i18n/excel.ts`.
- Root layout declares `lang="es"` and cannot be modified: `lang="es-MX"` goes on the page wrapper.
- Full spec: the user request in the originating session.

## TDD
Enabled (source: user global instructions). Runner: `npm test` (Vitest). RED before GREEN for the checkout URL logic and page behavior.

## Tasks
- [x] T1 Checkout URL builder + client buy button forwarding the query string, with tests. Route: delegated direct (writer trigger).
- [x] T2 Landing page (11 sections, mobile sticky CTA, SEO/Open Graph, images), with tests. Route: delegated direct (writer trigger).
- [x] T3 Verification: typecheck, lint, test, build; `/excel` at 375px and desktop; `/` and `/calculadora` unchanged. Route: parent.

## Delivery
Strategy: `ask-on-risk`. Forecast: ~500 authored lines (mostly copy and markup).

## Acceptance criteria
- Every buy button targets `https://pay.hotmart.com/S108751658K` and keeps incoming query parameters as-is.
- Sticky bottom CTA on mobile only, after scrolling past the hero.
- No horizontal scroll at 375px. Existing routes unaffected.

## Evidence
- T1 `bb24d0c`: RED observed (unresolved imports). The commit was made before GREEN was confirmed (a pipe hid the failing exit code; cause: lowercase drive letter in the shell cwd). Re-run with `C:\` cwd: 78 tests passed.
- T2: RED observed (unresolved imports). `npm run typecheck`, `npm run lint`: exit 0. `npm test`: 11 files, 85 tests passed.
- T3: `npm run build` passes, `/excel` prerendered as static (an earlier writer attempt wrapped in `powershell.exe` was denied; run plainly by the parent). Next.js 16.4.3 reports a known security vulnerability; not upgraded (out of scope).
- T3 headless Chrome, 375px and 1280px: no horizontal overflow or console errors on `/excel`; all four buy links keep the query string; sticky bar appears after the hero on mobile; FAQ opens; `/` and `/calculadora` load without console errors and no existing file changed.
- Review assessment (base `4fcdaa7`): medium, 797 changed lines.

## Next step
Review consent for the feature slice; then push/PR remain the user's decision.
