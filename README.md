# KmNeto

Calculadora de rentabilidad real para choferes de plataformas de transporte (Uber, DiDi, inDrive y otras) en México.

La app responde una pregunta simple: **¿cuánto gano de verdad después de gasolina, mantenimiento, depreciación y gastos fijos?**

## Alcance actual

- **Hito A — Motor de cálculo:** funciones puras para calcular ingreso neto, costos, margen y punto de equilibrio, con pruebas automatizadas.
- **Hitos B-D:** formulario móvil, pantalla de resultados, captura de contacto, cuenta, historial y pagos (por definir).

## Stack

- [Next.js](https://nextjs.org/) (App Router)
- [TypeScript](https://www.typescriptlang.org/) (modo estricto)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vitest](https://vitest.dev/)

## Cómo correrlo localmente

```bash
# 1. Instalar dependencias
npm install

# 2. Correr el servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Medición de las páginas `/` y `/excel`

| Variable | Obligatoria | Descripción |
|---|---|---|
| `NEXT_PUBLIC_META_PIXEL_ID` | No | ID numérico del píxel de Meta. Sin ella (o si no son solo dígitos) no se carga nada ni aparece el aviso de cookies. Es **pública** (se incrusta en el build): cambiarla requiere **Redeploy**. |

El píxel solo se usa en `/` y `/excel` (lista cerrada en `src/lib/excel/pixel.ts`) y solo si el visitante acepta. La elección se guarda en `localStorage` con la clave versionada `kmneto.consent.v2`; las elecciones guardadas con la clave anterior se ignoran y se vuelve a preguntar. Eventos en `/excel`:

- `PageView`.
- `InitiateCheckout` con el parámetro `button`: `hero`, `price-top`, `sticky`, `price-bottom` o `bottom`.
- `SectionView` (personalizado, una vez por sección) con el parámetro `section`: `price-top`, `about`, `faq` o `bottom`.
- `ContactClick` (personalizado): clic en el correo de contacto.

Eventos en `/`:

- `PageView`.
- `SectionView` (personalizado, una vez por sección) con el parámetro `section`: `que-es`, `como-funciona`, `preguntas` o `confianza`.
- `CalculatorClick` (personalizado) con el parámetro `placement`: `hero`, `sticky` o `bottom` (botón principal, barra fija móvil y botón final hacia `/calculadora`).

No se envían datos personales.

### URLs para los anuncios

Toda la cadena de consulta (`utm_*`, `fbclid`, ...) se reenvía tal cual al enlace de pago de Hotmart. Cambia solo `utm_content` por anuncio (`<tu-dominio>` es el dominio de producción):

```
https://<tu-dominio>/excel?utm_source=facebook&utm_campaign=lanzamiento&utm_content=uber-vs-didi
https://<tu-dominio>/excel?utm_source=facebook&utm_campaign=lanzamiento&utm_content=imagen
https://<tu-dominio>/excel?utm_source=facebook&utm_campaign=lanzamiento&utm_content=contraste
https://<tu-dominio>/excel?utm_source=facebook&utm_campaign=lanzamiento&utm_content=renta
https://<tu-dominio>/excel?utm_source=facebook&utm_campaign=lanzamiento&utm_content=10-12-horas
```

Meta agrega `fbclid` por su cuenta al hacer clic. Los nombres de parámetros que Hotmart acepta para atribución no están verificados aquí: solo se garantiza que la cadena llega completa.

## Pruebas y calidad

```bash
# Pruebas
npm run test

# Tipos
npx tsc --noEmit

# Lint
npm run lint
```

## Convenciones de ramas

La rama `main` está protegida. **No se permite subir directamente a `main`.**

Cada cambio debe pasar por una rama y un pull request:

```bash
git checkout -b feat/nombre-de-la-funcionalidad main
# ... commits ...
git push -u origin feat/nombre-de-la-funcionalidad
```

Tipos de rama comunes:

- `feat/...` — nueva funcionalidad
- `fix/...` — corrección de errores
- `docs/...` — documentación
- `test/...` — pruebas
- `chore/...` — mantenimiento o herramientas

## Licencia

Por definir.
