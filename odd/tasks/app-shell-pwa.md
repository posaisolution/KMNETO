# app-shell-pwa

## Objective
Make the logged-in area behave like an app: logo stays inside the app, logout lands on /login, and the app is installable (PWA) opening at /login.

## Tasks
- [x] T1 Logo in /dashboard and /dashboard/metricas links to /dashboard; logoutAction redirects to /login (tests updated)
- [x] T2 /login redirects to /dashboard when a session exists
- [x] T3 PWA: manifest (start_url /login, standalone), generated icons 192/512 + apple icon, metadata (theme color, apple web app)
- [x] T4 "Instalar app" button (beforeinstallprompt for Chrome/Edge/Android; iOS Safari instructions) in the dashboard header/account; messages in i18n

## Authorized scope
Files under src/app, src/components, src/lib/actions, src/lib/i18n, tests. No new dependencies, no deployment config.

## Checks
TDD on (Vitest, run from uppercase drive path C:\Users\...), npm run typecheck, lint, test, build.

## Route
T1-T2 inline (mechanical). T3-T4 delegated to one writer (2+ non-trivial files).
