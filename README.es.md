<a id="readme-top"></a>

<div align="center">
  <img src="static/favicon.svg" alt="Logo de Letrimo" width="88" height="88" />
  <h1>Letrimo</h1>
  <p><strong>Lee feeds RSS elegidos, escribe el guion de 30 segundos citando la fuente, lo lleva a revisión humana y publica en Telegram.</strong></p>
  <p>Hecho para creadores independientes, redacciones pequeñas y agencias de contenido en Cloudflare Workers + D1.</p>
  <p>
    <a href="#inicio-rapido">Inicio rápido</a> ·
    <a href="#que-es">Qué es</a> ·
    <a href="#que-valida">Qué valida</a> ·
    <a href="#como-probar">Cómo probar</a> ·
    <a href="#configuracion-y-despliegue">Deploy</a> ·
    <a href="LICENSE">Licencia</a>
  </p>
  <p><a href="README.md">English</a> · <a href="README.pt-BR.md">Português</a> · <strong><a href="README.es.md">Español</a></strong></p>
</div>

![Landing con la cabina de teleprompter interactiva de 30 segundos](docs/assets/landing-1440.png)

![Letrimo](docs/assets/cabine-1440.png)

> [!IMPORTANT]
> Letrimo genera borradores de guion solo a partir de los feeds RSS que la cuenta registra. Cada borrador señala los hechos ausentes (`[[ ]]`) y exige revisión humana antes de publicarse. Los proveedores externos (OpenRouter, Telegram Bot API, Mercado Pago y SMTP) se configuran por variables de entorno; las pruebas automatizadas corren localmente contra dobles determinísticos, sin red externa.

<a id="que-es"></a>

## Qué es

Letrimo transforma feeds RSS/Atom elegidos en guiones de 30 segundos listos para leer y publicaciones de canal en Telegram:

1. **Pauta (Fuentes RSS)**: registra feeds RSS/Atom, prueba la conexión, pausa/retoma fuentes, configura la frecuencia de recolección y recopila noticias bajo demanda.
2. **Cabine (Teleprompter y revisión humana)**: genera un guion de 5 frases (30 segundos) vía OpenRouter (con modelo principal y de reserva), léelo en un teleprompter con reloj de 30 s, regla segmentada (un bloque por frase, proporcional a su tiempo de lectura), scrubber interactivo, control de velocidad (`0,75×`–`1,5×`) y resaltado cruzado del texto original del feed. Los datos no informados por la fuente aparecen como lagunas clicables (`[[ ]]`) cuyos corchetes se abren cuando la frase llega a la línea de lectura, y aprobar con una laguna abierta pide confirmación explícita.
3. **Saída (Telegram y exportación)**: conecta y prueba un canal de Telegram, inspecciona una vista previa real del mensaje (activa o edita hashtags, pie de fuente y tarjeta de enlace), envía al instante, programa/reprograma/cancela el disparo por cron, reenvía fallos o exporta los guiones aprobados/todos en Markdown o CSV.
4. **Planes y facturación**: cambia de plan con pago al contado, cuotas de 2 a 12× o mitad ahora y el saldo en hasta 30 días vía checkout de Mercado Pago, webhook con firma verificada, recibos secuenciales y copia por correo.

## Qué no es

- No es un scraper ni un copiador automático: Letrimo solo lee feeds RSS/Atom públicos que la cuenta registra y siempre cita la fuente original.
- No publica sin revisión: los guiones pasan por `rascunho` → `revisao` → `aprovado` antes de entrar en la fila de envío.
- No renderiza video: entrega el guion cronometrado en el teleprompter, la publicación en Telegram y la exportación estructurada.

<a id="inicio-rapido"></a>

## Inicio rápido

Requisitos: **Node.js 22+** y **npm 10+**.

```bash
git clone <url-del-repo>
cd letrimo
npm ci
cp .env.example .dev.vars
npm run db:migrate:local
npm run build
npm run preview
```

Abre `http://127.0.0.1:8788` y crea una cuenta en `/criar-conta`.

Seed opcional de demostración para desarrollo local (nunca activado por defecto):

```bash
npm run seed:demo
```

## Funcionalidades

| Área                  | Qué puedes verificar                                                                                                                                                                                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticación         | Registro, inicio y cierre de sesión, cookies de sesión (`HttpOnly`, `SameSite=Lax`), eliminación de cuenta (datos del workspace removidos) y recuperación de contraseña con enlace de un solo uso vía SMTP                                                                                      |
| Pauta (RSS)           | Agregar/editar/pausar/eliminar feeds, protección SSRF contra hosts privados, recolección bajo demanda y registro de errores por fuente                                                                                                                                                          |
| Cabine (Teleprompter) | Generación vía OpenRouter con modelo principal + reserva, reloj de 30 s, regla segmentada por frase, scrubber, control de velocidad, resaltado cruzado de la nota original, lagunas clicables, editor de frases en línea (rellenar una laguna la resuelve) y modal de confirmación al descartar |
| Saída (Telegram)      | Conexión y prueba de canal, vista previa real del mensaje de Telegram, hashtags/pie de fuente/tarjeta de enlace configurables, envío inmediato, programación con reprogramar/cancelar vía cron, reenvío de fallos y exportación Markdown/CSV                                                    |
| Facturación y recibos | Checkout de Mercado Pago, cuotas de 2 a 12×, mitad ahora + saldo en 30 días, webhook HMAC-SHA256, recibos secuenciales (`YYYY-NNNNNN`) y copia por correo                                                                                                                                       |
| Responsive y A11y     | Validado en `390px`, `768px`, `1366px` y `1440px` sin scroll horizontal, objetivos táctiles ≥ 44 px, `prefers-reduced-motion` y cero violaciones WCAG 2.0 AA                                                                                                                                    |
| Idiomas               | Interfaz en inglés (por defecto), portugués de Brasil y español, con selector (las exportaciones y el recibo por correo siguen la elección); los guiones y los mensajes de Telegram se escriben en portugués                                                                                    |

<a id="que-valida"></a>

## Qué valida

| Regla                       | Validación en servidor y cliente                                                                                                               | Pruebas                                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Registro e inicio de sesión | Nombre, correo válido, contraseña ≥ 10 caracteres, aceptación de términos, correo único                                                        | [auth.test.ts](test/integration/auth.test.ts), [auth.spec.ts](e2e/auth.spec.ts)                                         |
| Eliminación de cuenta       | `DELETE /conta` elimina usuario, sesiones, fuentes, noticias, guiones, envíos y cobros; el correo vuelve a quedar libre                        | [auth.test.ts](test/integration/auth.test.ts), [jornada.spec.ts](e2e/jornada.spec.ts)                                   |
| Rate limit                  | Bloqueo tras 5 intentos fallidos de inicio de sesión; límite en registro, recuperación y generación de guion en D1                             | [auth.test.ts](test/integration/auth.test.ts)                                                                           |
| Recuperación de contraseña  | Token con hash de un solo uso con vigencia enviado vía SMTP; falla visiblemente sin SMTP; invalidado tras el uso                               | [auth.test.ts](test/integration/auth.test.ts), [smtp.test.ts](test/unit/smtp.test.ts), [auth.spec.ts](e2e/auth.spec.ts) |
| URL de RSS y SSRF           | Solo HTTP(S); bloquea loopback, link-local y rangos de red privada en producción; parser RSS 2.0 y Atom                                        | [feeds.test.ts](test/unit/feeds.test.ts)                                                                                |
| Guion y tiempo              | 5 frases, verificación del límite de 30 s por tasa de palabras, detección de lagunas `[[ ]]`, modelo principal + reserva                       | [script.test.ts](test/unit/script.test.ts), [flow.test.ts](test/integration/flow.test.ts)                               |
| Aislamiento por propietario | Todas las consultas filtradas por `workspaceId`; lecturas, ediciones, aprobaciones, envíos y exportaciones entre cuentas son rechazados        | [flow.test.ts](test/integration/flow.test.ts), [flow.spec.ts](e2e/flow.spec.ts), [jornada.spec.ts](e2e/jornada.spec.ts) |
| Telegram y cron             | Validación de `@canal`, escape del mensaje, idempotencia de envío único por programación (aunque se reprograme o cancele) y reenvío tras fallo | [telegram.test.ts](test/unit/telegram.test.ts), [flow.test.ts](test/integration/flow.test.ts)                           |
| Facturación y webhook       | Plan válido, cuotas de 2 a 12×, saldo de la mitad restante, firma HMAC-SHA256 del webhook y aprobación idempotente                             | [billing.test.ts](test/integration/billing.test.ts), [flow.spec.ts](e2e/flow.spec.ts)                                   |
| Accesibilidad y anchos      | Cero errores de consola, cero solicitudes externas, cero overflow, objetivos ≥ 44 px, WCAG AA y `prefers-reduced-motion`                       | [responsive.spec.ts](e2e/responsive.spec.ts)                                                                            |

<a id="como-probar"></a>

## Cómo probar

Los mismos comandos corren en el [CI](.github/workflows/ci.yml) a partir de un clone limpio, sin secretos y sin acceso a la red externa:

```bash
npm run check        # svelte-check + eslint + prettier --check
npm run test         # 80 pruebas Vitest (unitarias e integración en D1/Miniflare)
npm run test:e2e     # 18 pruebas Playwright (flujos, jornada, 390/768/1366/1440 y WCAG AA)
npm run screenshots  # Capturas determinísticas en capturas/<pantalla>-<ancho>.png
npm run build        # Build de producción para Cloudflare Workers
```

<a id="configuracion-y-despliegue"></a>

## Configuración y despliegue

Antes de desplegar cualquier actualización, aplique las migraciones pendientes de D1, incluida `migrations/0001_order_locale.sql`, que añade `orders.locale` para guardar el idioma elegido en el checkout.

1. Copia `.env.example` a `.dev.vars` en desarrollo local, o configura los secretos de producción con `wrangler secret put`:
   - `APP_URL` — origen público (validación de `Origin`/CSRF, enlaces de recuperación de contraseña y callbacks de pago)
   - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODEL`
   - `TELEGRAM_BOT_TOKEN`
   - `PAYMENT_PROVIDER=mercadopago`, `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (`starttls` | `tls` | `none`), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - Opcionales (red interna y pruebas automatizadas): `FEED_ALLOW_PRIVATE`, `OPENROUTER_API_BASE`, `TELEGRAM_API_BASE`, `MERCADOPAGO_API_BASE`
2. Crea la base de datos D1 en Cloudflare y actualiza el `database_id` en `wrangler.toml`:
   ```bash
   npx wrangler d1 create cue-db
   npx wrangler d1 migrations apply cue-db --remote
   ```
   > **Nota:** El nombre de la base D1 sigue siendo `cue-db` (identificador legado de una marca anterior) para evitar una migración destructiva en instalaciones existentes. El nombre del worker ahora es `letrimo` (ver `wrangler.toml`). Camino de migración: crear una base nueva con `wrangler d1 create letrimo-db`, copiar las filas y cambiar el binding.
3. Compila y publica:
   ```bash
   npm run build
   npx wrangler deploy
   ```

## Estructura del proyecto

```text
src/
  lib/
    shared/          # Validadores puros, lógica de tiempo/lagunas del guion, planes, prompt versionado
    server/
      ai/            # Cliente OpenRouter + constructor de prompt
      auth/          # Middleware de sesión + servicio de autenticación (incl. eliminación de cuenta)
      db/            # Esquema Drizzle + cliente D1
      http/          # Parser de cuerpo, rate limit, auxiliares de respuesta
      providers/     # Telegram, Mercado Pago, mailer SMTP
      routes/        # Rutas de API Hono (auth, fuentes, noticias, salida, facturación, cuenta)
      services/      # Servicios de dominio (feeds, noticias, publicación, facturación, exportación)
    components/      # Componentes de UI Svelte 5 (Prompter, TimeRuler, StoryQueue, TelegramPreview, …)
    styles/          # Tokens CSS modulares y hojas de estilo por pantalla (Source Serif 4 + Schibsted Grotesk, self-hosted)
  routes/            # Páginas públicas SvelteKit y rutas autenticadas (app)
migrations/          # Migraciones SQL versionadas de D1
test/                # Pruebas unitarias y de integración Vitest + Miniflare
e2e/                 # Specs E2E Playwright + servidor de dobles local de los proveedores
scripts/             # Preparación de E2E, generador de capturas determinísticas, seed opcional de demostración
docs/                # Arquitectura, decisiones de ingeniería y diferenciación visual
```

Consulta [docs/decisions.md](docs/decisions.md) para las decisiones de arquitectura y [docs/diferenciacao.md](docs/diferenciacao.md) para el registro de la identidad visual.

## Contribución y seguridad

- Lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un pull request.
- Reporta vulnerabilidades de forma privada siguiendo [SECURITY.md](SECURITY.md).
- La participación se rige por [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Licencia

[MIT](LICENSE) — Edson Cantuaria A. Neto · [edsondev.com.br](https://edsondev.com.br)
