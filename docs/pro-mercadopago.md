# KmNeto Pro con Mercado Pago: guía de configuración y pruebas

Suscripción mensual (por defecto $149 MXN, configurable con `NEXT_PUBLIC_PRO_PRICE_MXN`) cobrada con Mercado Pago (México).
Regla central: la app **nunca supone que el cliente pagó**. Solo un pago con estado exacto `approved`, confirmado consultando la API de Mercado Pago, extiende `paidUntil` (fecha del pago aprobado + 1 mes). Tiene Pro quien cumple `hoy <= paidUntil + PRO_GRACE_DAYS`.

## 1. Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `MP_ACCESS_TOKEN` | Sí (para cobrar) | Access token de Mercado Pago. Usa el de **PRUEBA** hasta salir a producción. |
| `MP_WEBHOOK_SECRET` | Sí (para el webhook) | Clave secreta de las notificaciones (panel de Mercado Pago). Sin ella el webhook responde 401. |
| `CRON_SECRET` | Sí (para el cron) | Secreto largo y aleatorio. Sin él el cron responde 401. |
| `NEXT_PUBLIC_PRO_PRICE_MXN` | No (149) | Precio mensual de Pro en MXN (número positivo, hasta 2 decimales). Es **pública** (se incrusta en el build): cambiarla requiere **Redeploy**. Valores inválidos usan 149. Las suscripciones ya creadas conservan su precio original. |
| `PRO_GRACE_DAYS` | No (3) | Días de gracia después de `paidUntil`. |
| `PRO_TRIAL_DAYS` | No (0 = apagado) | Días de prueba gratis. Ver "Pendiente de verificar". |
| `MP_PUBLIC_KEY` | No | Hoy no se usa: el pago ocurre en la página de Mercado Pago (`init_point`). Reservada. |
| `NEXT_PUBLIC_APP_URL` | Sí | URL pública con HTTPS. Se usa para `back_url` (`/pro/confirmando`) y los enlaces de los correos. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Recomendadas | Correos de aviso (pago fallido, acceso perdido). Sin llave, solo se registra en consola en desarrollo. |

Genera `CRON_SECRET` con: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
Nunca subas valores reales al repositorio.

## 2. Base de datos

Tres migraciones nuevas: `pro_billing` (campos de suscripción en `User` y tabla `MpNotification`), `billing_notice` (`User.lastBillingNotice`) y `pro_sync` (`User.lastSyncAt`, limitador de la sincronización bajo demanda).

- Local: `npm run db:up` y `npx prisma migrate dev`.
- Vercel / Hetzner: ejecutar `npx prisma migrate deploy` contra la base de datos de ese entorno en cada despliegue.
- Usa una base de datos de prueba separada de la de producción.

## 3. Configurar las notificaciones en el panel de Mercado Pago

1. Entra a Mercado Pago Developers, "Tus integraciones", y selecciona tu aplicación (con credenciales de prueba).
2. Webhooks, "Configurar notificaciones".
3. URL de prueba: `https://<tu-dominio>/api/webhooks/mercadopago` (HTTPS y dominio estable, no un preview).
4. Eventos: `payment`, `subscription_preapproval` y `subscription_authorized_payment` (los nombres exactos pueden variar en el panel; elige los de pagos y suscripciones).
5. Copia la **clave secreta** y guárdala como `MP_WEBHOOK_SECRET`.
6. Mercado Pago espera respuesta 200 o 201 en menos de 22 segundos; si no, reintenta cada 15 minutos.

## 3.1 El webhook ya no es el único camino

Mercado Pago puede no entregar el webhook (en sandbox pasó). Hay tres caminos que usan la misma lógica y las mismas reglas (solo `approved` extiende `paidUntil`, con la fecha del pago):

1. **Webhook** (`/api/webhooks/mercadopago`): el camino rápido.
2. **Sincronización bajo demanda** (`POST /api/pro/sincronizar`): mientras el usuario está en `/pro/confirmando`, la pantalla la llama de inmediato y a los ~8, 20, 45, 90 y 180 s (máximo 6 veces, tope de 5 minutos). Solo sincroniza la suscripción del usuario con sesión, usando el `mpPreapprovalId` guardado en la base de datos; cualquier id enviado por el cliente se rechaza si no coincide. No consulta a Mercado Pago si el usuario ya tiene Pro (y su suscripción no está `pending`), si no tiene suscripción, o si ya se sincronizó en los últimos 10 s (`User.lastSyncAt`, actualización atómica). Si Mercado Pago falla, responde el estado actual con `syncError: true`.
3. **Cron diario**: red de seguridad para todo lo demás.

## 4. Cron diario

Ruta: `GET /api/cron/revisar-suscripciones`, con el encabezado `Authorization: Bearer <CRON_SECRET>`.
Corrige estado y `paidUntil` de usuarios que vencen en 3 días o ya vencieron y envía el aviso de acceso perdido.

- **Vercel:** el repo incluye `vercel.json` con la ejecución diaria a las 9:00 UTC. Define `CRON_SECRET` en Vercel (Preview y Production); Vercel envía `Authorization: Bearer $CRON_SECRET` automáticamente. El plan Hobby permite una ejecución al día, sin hora exacta.
- **Hetzner / Hostinger / Coolify:** `vercel.json` se ignora fuera de Vercel. Crea una tarea programada diaria con
  `curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<tu-dominio>/api/cron/revisar-suscripciones`.

## 5. Cómo probar con usuarios de prueba

1. En "Cuentas de prueba" del panel crea un **vendedor** (el dueño de la app) y un **comprador** de prueba, ambos de México. Usa las credenciales de prueba del vendedor como `MP_ACCESS_TOKEN`.
2. Registra un usuario en la app. Verifica que `/dashboard/metricas` muestra el candado, que `/dashboard` muestra lo que incluye Pro y que la calculadora ofrece "Activa Pro para guardar" en lugar de guardar.
3. Toca "Activar KmNeto Pro". Sin sesión, te lleva a registro/login y regresa al pago automáticamente.
4. En Mercado Pago, paga con la cuenta compradora de prueba y una tarjeta de prueba (lista en la documentación de Mercado Pago, sección de pruebas). Si Mercado Pago rechaza el correo, prueba usando como `payer_email` el correo de la cuenta compradora de prueba.
5. Vuelves a `/pro/confirmando`: "Estamos confirmando tu pago…" y luego "¡Listo, ya eres Pro!" cuando llegue el webhook.
6. Revisa en la base de datos: `User.subscriptionStatus`, `paidUntil`, `lastPaymentStatus`, y la tabla `MpNotification` (`result` debe ser `ok`).
7. Prueba un rechazo (tarjetas de prueba con resultado rechazado): no debe extenderse `paidUntil`, debe aparecer el aviso de pago fallido y llegar el correo.
8. Prueba "Mi cuenta" → "Cancelar suscripción": conserva Pro hasta `paidUntil`.
9. Prueba el cron: `curl` con el Bearer correcto (200 con conteos) y sin él (401).

## 6. Pendiente de verificar en sandbox

La documentación de Mercado Pago no confirma estos puntos; el código es defensivo y solo da acceso con `approved`, pero hay que comprobarlos con notificaciones reales:

- Forma exacta de la respuesta de `GET /authorized_payments/{id}` y valores de estado de pagos (`src/lib/billing/estados-pago.ts` concentra las listas de estados fallidos y pendientes).
- Que los pagos de la suscripción traigan `external_reference` o `preapproval_id`. Si no, el resultado queda `unresolved` y el cron lo corrige.
- Que `GET /authorized_payments/search?preapproval_id=...` funcione solo con ese parámetro.
- Firma del webhook: `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` con HMAC-SHA256 (tomado del SDK oficial de Node). Verifica también si `data.id` llega en minúsculas.
- `PRO_TRIAL_DAYS`: el campo `free_trial` está aislado en `src/lib/mercadopago/client.ts` y marcado para verificar. Déjalo en 0 hasta probarlo.
- Pago en efectivo (OXXO): solo cuenta cuando el pago queda `approved`.

## 7. Pasar a producción (Hetzner)

1. Cambia `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` a los de **producción** y registra el webhook de producción con la URL final.
2. Define `CRON_SECRET` y la tarea programada.
3. `npx prisma migrate deploy` contra la base de producción.
4. Variables en Coolify, HTTPS activo y `NEXT_PUBLIC_APP_URL` con el dominio final.
5. Haz un pago real del precio vigente con una cuenta propia y revisa el flujo completo antes de abrirlo.

## 8. Mapa de archivos

- Cálculo de acceso: `src/lib/billing/acceso.ts`, `acceso-usuario.ts`, `plan.ts`.
- Cliente de Mercado Pago: `src/lib/mercadopago/` (`client.ts`, `signature.ts`, `webhook-handler.ts`).
- Webhook: `src/app/api/webhooks/mercadopago/route.ts` y `src/lib/billing/procesar-notificacion.ts`.
- Cron: `src/app/api/cron/revisar-suscripciones/route.ts`, `cron-handler.ts`, `recuperar-pagos.ts`.
- Avisos por correo: `src/lib/billing/avisos.ts`, `src/lib/email.ts`.
- Pantallas: `src/app/pro/`, `src/app/pro/confirmando/`, `src/app/dashboard/cuenta/`, `src/components/pro/`, `src/components/plan-banner.tsx`.
- Control de acceso en el servidor: `src/lib/billing/acceso-usuario.ts` (`getAccesoPro`, `requirePro`). Crear y editar jornadas exige Pro (`src/lib/actions/periodos.ts`); verlas y eliminarlas no.
- Redirección segura tras login/registro: `src/lib/safe-next-path.ts`.
