# mp-cancel-status

## Objective
Cancelling from KmNeto fails because we send status "canceled"; Mercado Pago only accepts "cancelled" (log: "Invalid preapproval status param: canceled"). Also, a cancellation made inside Mercado Pago is never reflected in the app.

## Tasks
- [x] T1 Send and store "cancelled"; keep reading both spellings
- [x] T2 cancelarSuscripcion: if the PUT fails, read the preapproval; if it is already cancelled in MP, record the cancellation locally and succeed
- [x] T3 On-demand sync also checks Pro users whose status is not yet cancelled, so a cancellation made in MP shows up; the Mi cuenta page triggers the (throttled) sync on load
- [x] T4 Mi cuenta shows a clear "cancellation in progress / access until <date>" state (existing pro-canceled copy) once detected

## Checks
TDD on (Vitest from uppercase path), typecheck, lint, test, build. No DB/migration commands.
