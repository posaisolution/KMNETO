# Feature: boton-whatsapp

## Objective
Floating WhatsApp contact button on the landing (`/`), the Excel page (`/excel`) and `/dashboard/cuenta`, configurable from environment variables so it can be shown or hidden without a code change. Source: Phase 8 of `KmNeto-mejoras-Claude-Code.md` (untracked, repo root; never touch).

## Problem / why
Prospects and users have no quick way to ask a question. The owner has a WhatsApp number and wants it as the human support channel.

## Decisions (delegated to the agent by the user: "toma la mejor decisión")
- Branch `feat/whatsapp-boton` from `origin/main` (contains Phases 1-7). No schema or migration changes. No new dependencies.
- Env vars (both `NEXT_PUBLIC_*` so the client component can read them; Next inlines them at build time, so a change requires a redeploy):
  - `NEXT_PUBLIC_WHATSAPP_NUMBER`: digits only, international format without `+` (Mexico mobile: `52` + 10 digits, e.g. `52` followed by the 10-digit number; the legacy `521` form is NOT required). If missing or invalid, the button does not render.
  - `NEXT_PUBLIC_WHATSAPP_ENABLED`: master switch. The button is hidden when it is `false` or `0` (case-insensitive); any other value, or unset, means enabled (as long as the number is valid).
  - The real phone number MUST NOT be written in the repo, tests, docs, `.env.example` or fixtures (tests use an obviously fake number such as `5255000000`... use a clearly fake value). It lives only in the Vercel environment.
- Pure, tested helper (e.g. `src/lib/whatsapp.ts`): `normalizarNumero(raw)` -> digits-only string or `null` (accept spaces, `+`, dashes, parentheses; reject too short/long, non-digits leftovers), `whatsappHabilitado(env)` -> boolean from the two vars, `enlaceWhatsapp(numero, mensaje)` -> `https://wa.me/<numero>?text=<encodeURIComponent(mensaje)>`.
- Component `src/components/whatsapp-button.tsx` (client or server-friendly): props `contexto: 'excel' | 'app'` choosing the prefilled message from i18n: excel -> "Hola, tengo una duda sobre el Excel de KmNeto"; app -> "Hola, soy usuario de KmNeto y tengo una duda". `<a target="_blank" rel="noopener noreferrer">`, `aria-label`, min 48px tap target, high contrast, icon as inline SVG (a generic chat bubble, NOT the WhatsApp/Meta logo, per AGENTS.md no-brand-logos rule), fixed bottom-right with safe-area inset, `z-index` below modals/consent. Returns `null` when disabled.
- Placement:
  - `/` (landing) and `/dashboard/cuenta`: `contexto` app on cuenta; landing `/` uses app wording too unless it is clearly the Excel page (the Excel page is `/excel`).
  - `/excel`: `contexto` excel. On mobile there is a fixed sticky buy bar at the bottom (`src/components/excel/sticky-buy-bar.tsx`, `md:hidden`, ~4.5rem tall + safe area). The button MUST NOT cover it or the cookie consent banner: offset it above the bar on mobile (e.g. `bottom-24`) and use the normal offset from `md` up. Assert the class contract in a test (like `consent.test.tsx` does).
- Do NOT add any Meta Pixel event, analytics, or tracking for clicks (Pixel is consent-gated and only for `/excel`; do not extend it). Do not change the privacy text in this task (report whether a privacy sentence is advisable).
- Copy only in `src/lib/i18n/messages.ts` (or the existing i18n file for /excel if that is where its copy lives); no loose strings in components.
- Document the two env vars in a short comment in `src/lib/whatsapp.ts` and in this file. Do NOT edit `.env.example` (the user has uncommitted changes there).
- Do not touch `.env*`, `.env.example`, `.claude/`, `.playwright-mcp/`, AGENTS.md, `public/excel/Portada_KmNeto_1080.png`, `KmNeto-mejoras-Claude-Code.md`.

## TDD
Enabled (source: user global instructions, AGENTS.md). Runner: `npx vitest run --maxWorkers=2 --testTimeout=60000` from `C:/Users/HTIJ/Desktop/KMNeto`.

## Tasks
- [x] T1 Pure helpers (`normalizarNumero`, `whatsappHabilitado`, `enlaceWhatsapp`) with hand-calculated tests. Route: delegated writer.
- [x] T2 `WhatsAppButton` component + i18n copy + tests (hidden without number, hidden with ENABLED=false, correct href/message per context, target/rel/aria-label, class contract). Route: delegated writer.
- [x] T3 Wire into `/`, `/excel` (offset above sticky bar) and `/dashboard/cuenta`; page tests. Route: delegated writer.
- [x] T4 Full checks (tests, typecheck, lint, build) and evidence below.

## Delivery
Strategy `ask-on-risk`, forecast ~250 authored changed lines: one branch, one work-unit commit per task (conventional commits, NO Co-Authored-By or AI attribution per the user's global rule). The user opens the PR; the branch is pushed because the user asked to be notified when the PR is ready. After merge the user must set the two env vars in Vercel and redeploy.

## Evidence
- T1 RED: `npx vitest run src/lib/whatsapp.test.ts` -> 1 file failed, no tests (module `./whatsapp` missing). GREEN: 19 passed (19). Rules: digits after stripping space/+/-/./(); first digit 1-9; 11-15 digits (E.164 max); switch hidden on `false`/`0` trimmed, case-insensitive.
- T1 commit: 4cb04d2.
- T2 RED: `npx vitest run src/components/whatsapp-button.test.tsx` -> 1 file failed, no tests (component missing). GREEN: 11 passed (11). Copy in `messages.whatsapp`. Offsets: `bottom-[calc(1.5rem+env(safe-area-inset-bottom))]`; excel `6rem` on mobile, 1.5rem from md. `z-40` (sticky bar is `z-50`). Component is server-friendly (no hooks), reads literal `process.env.NEXT_PUBLIC_*`.
- T2 commit: d9e95c4.
- T3 RED: page tests for `/`, `/excel`, `/dashboard/cuenta` -> 3 failed | 34 passed (positive cases; link absent). GREEN after wiring: 3 files, 37 passed (37). Landing `/` and cuenta use `contexto="app"`, `/excel` uses `contexto="excel"` (offset above sticky bar).
- T3 commit: b87bdc3.
- T4 (run twice, same result): `npx vitest run --maxWorkers=2 --testTimeout=60000` -> Test Files 81 passed (81), Tests 808 passed (808). `npm run typecheck` (tsc --noEmit) -> exit 0, no output. `npm run lint` (eslint) -> exit 0, no output. `npm run build` -> compiled; routes `/`, `/excel` static, `/dashboard/cuenta` dynamic.
- Not done: no visual/browser check of the button.

## Env vars to set in Vercel after merge (then redeploy)
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: `52` + 10 digits, digits only.
- `NEXT_PUBLIC_WHATSAPP_ENABLED`: optional; `false` or `0` hides the button.

## Next step
Independent verification, then the user opens the PR and sets the env vars in Vercel.
