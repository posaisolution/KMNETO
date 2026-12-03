# Lista de verificación de lanzamiento (producción)

Para el día en que KmNeto Pro empiece a cobrar de verdad. Marca cada paso al terminarlo. Detalles de Mercado Pago y del cron: `docs/pro-mercadopago.md`.

Regla del día: **primero la base y las variables, después el tráfico**. No anuncies nada hasta pasar la sección 4.

## 1. Base de datos de producción (vacía)

- [ ] En Neon crea una base **nueva y vacía** (rama sin datos o proyecto nuevo). No copies la de pruebas: traería usuarios y suscripciones de prueba.
- [ ] Copia su `DATABASE_URL` (con `sslmode=verify-full`).
- [ ] Desde tu equipo, con **solo esa URL** en el entorno de la terminal: `npx prisma migrate deploy`. Verifica que lista todas las migraciones aplicadas, incluidas `pro_billing`, `billing_notice` y `pro_sync`.
- [ ] Confirma en el SQL editor de Neon, **en esa base**, que existen `User` y `MpNotification`.

La base de pruebas actual se conserva para Preview y pruebas locales.

## 2. Variables de entorno en Vercel → Production

| Variable | Valor para producción |
|---|---|
| `DATABASE_URL` | La base nueva del paso 1 |
| `AUTH_SECRET` | Un secreto nuevo, distinto al de pruebas |
| `AUTH_URL` | El dominio final con HTTPS (por defecto es `http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | El dominio final con HTTPS |
| `MP_ACCESS_TOKEN` | Access token de **producción** de Mercado Pago |
| `MP_WEBHOOK_SECRET` | Clave secreta del webhook de **producción** |
| `CRON_SECRET` | Secreto largo y aleatorio (puede ser el actual) |
| `NEXT_PUBLIC_PRO_PRICE_MXN` | Precio vigente (por defecto 149). Cambiarla requiere Redeploy |
| `RESEND_API_KEY`, `EMAIL_FROM` | Llave real y remitente de un dominio verificado en Resend |

- [ ] Todas definidas para el entorno **Production**.
- [ ] Ninguna credencial de prueba de Mercado Pago queda en Production.
- [ ] Redeploy después de cambiar variables (las `NEXT_PUBLIC_*` se incrustan en el build).

## 3. Mercado Pago en producción

- [ ] Activa las credenciales de producción de la aplicación (puede pedir completar datos de la cuenta).
- [ ] En Webhooks, configura la **URL de producción**: `https://<tu-dominio>/api/webhooks/mercadopago`.
- [ ] Marca los eventos **Pagos** y **Planes y suscripciones**.
- [ ] Copia la clave secreta de **producción** a `MP_WEBHOOK_SECRET` y haz Redeploy.
- [ ] Usa el simulador del panel: debe responder 200.

## 4. Prueba con dinero real (antes de abrir)

- [ ] Regístrate con una cuenta propia y verifica que ves el candado de Pro y el historial limitado a 10.
- [ ] Activa Pro y paga el precio real con tu propia tarjeta.
- [ ] En `/pro/confirmando` aparece "¡Listo, ya eres Pro!".
- [ ] En Neon (base de producción) revisa `MpNotification`: deben aparecer filas `subscription_*` o `payment`, con `result` igual a `ok`. **Esta es la primera vez que se confirma el webhook real**: si no aparecen, la activación sigue funcionando por la sincronización y el cron, pero repórtalo.
- [ ] Revisa `User.paidUntil`: debe ser la fecha del pago más un mes.
- [ ] Cancela desde "Mi cuenta": conserva Pro hasta `paidUntil` y en Mercado Pago la suscripción queda cancelada.
- [ ] Si quieres recuperar el pago de la prueba, hazlo desde el panel de Mercado Pago.

## 5. Tareas programadas y correos

- [ ] En Vercel → Settings → Cron Jobs aparece `/api/cron/revisar-suscripciones`. Solo corre en Production.
- [ ] Ejecútalo una vez con "Run" y revisa en los logs que responde 200.
- [ ] Prueba el envío de un correo real (por ejemplo, recuperar contraseña) y confirma que llega y no cae en spam.

## 6. Cumplimiento y datos

- [ ] El aviso de privacidad está publicado y enlazado donde se captura contacto.
- [ ] No hay valores de ejemplo presentados como datos reales.
- [ ] No hay secretos en el repositorio ni en los logs.

## 7. Después de abrir

- [ ] Durante la primera semana, revisa a diario los logs de Vercel (errores 500 y 401 en `/api/webhooks/mercadopago`) y `MpNotification` con `result` distinto de `ok` o `ignored`.
- [ ] Revisa que ningún usuario con pago aprobado quede sin Pro.
- [ ] Cada mes, verifica que una renovación real extiende `paidUntil`.

## Si algo sale mal

- **No llega el webhook:** la activación sigue funcionando por la sincronización de la pantalla y el cron diario. No es urgente.
- **Un usuario pagó y no tiene Pro:** abre "Mi cuenta" (sincroniza al cargar) o ejecuta el cron manualmente. Nunca edites `paidUntil` a mano sin confirmar el pago en Mercado Pago.
- **Error grave después del lanzamiento:** en Vercel, restaura el despliegue anterior desde Deployments. Los datos no se pierden: las migraciones solo agregan columnas y tablas.

## Si te mudas a un VPS (Hetzner o Hostinger)

- Lleva las mismas variables de entorno al nuevo host. `DATABASE_URL` sigue apuntando a Neon, así que no hay que migrar datos.
- `vercel.json` se ignora fuera de Vercel: crea una tarea programada diaria con `curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<tu-dominio>/api/cron/revisar-suscripciones`.
- Actualiza la URL del webhook en Mercado Pago y `NEXT_PUBLIC_APP_URL` al dominio nuevo.
