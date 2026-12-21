# Café René · web y sistema de reservas

Web gastronómica de **Café René** (cafetería, pastelería y panadería en Burgos) con carta dinámica, reservas online en tiempo real, panel de gestión y cuatro idiomas (es, en, de, fr).

> Estado: **funciona en local** (Supabase en Docker). **No está publicada** ni conectada a servicios externos: no hay proyecto Supabase en la nube, ni proyecto Vercel, ni dominio, ni envío real de emails o WhatsApp. Ver [`docs/CHECKLIST_PUBLICACION.md`](docs/CHECKLIST_PUBLICACION.md).

## Stack

| Capa | Tecnología |
|------|------------|
| Framework | Next.js 16.5 (App Router, Turbopack, `proxy.ts`), React 19.3, TypeScript |
| Estilos | Tailwind CSS v4 (`@theme` en `src/app/globals.css`) |
| Idiomas | next-intl 4 (URLs traducidas, hreflang, textos editables desde el panel) |
| Base de datos, auth y archivos | Supabase (Postgres + RLS, Auth, Storage) |
| Validación | zod 4 |
| Email | Resend (API REST) — pendiente de credenciales |
| WhatsApp | WhatsApp Business Platform (Cloud API de Meta) — preparado, pendiente |
| Despliegue | Vercel (+ Vercel Cron diario) |

## Puesta en marcha local

Requisitos: Node.js 20.9+ (probado con 22), Docker en marcha.

```bash
npm install
npx supabase start            # levanta Postgres, Auth, Storage… y aplica migraciones + seed
cp .env.example .env.local    # rellena con los valores de `npx supabase status`
openssl rand -base64 32       # ejecútalo 3 veces: IP_HASH_SALT, CRON_SECRET, BOOKING_TOKEN_KEY
npm run create-admin -- tu@email.com owner "Tu nombre"   # crea la cuenta del panel (imprime la contraseña una vez)
npm run dev                   # http://localhost:3000  ·  panel: http://localhost:3000/admin
```

Guía completa (local y producción): [`docs/INSTALACION.md`](docs/INSTALACION.md).

## Scripts

| Comando | Qué hace |
|---------|----------|
| `npm run dev` / `build` / `start` | Desarrollo, build de producción, servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Genera tipos de rutas y ejecuta `tsc --noEmit` |
| `npm run db:start` / `db:reset` | Supabase local / reaplicar migraciones y seed |
| `npm run db:seed:generate` | regenera `supabase/seed.sql` desde `src/content/*.json` |
| `npm run test:db` | Tests SQL del motor de reservas (45 comprobaciones, todo en una transacción que se deshace) |
| `npm run test:concurrency` | 25 reservas simultáneas contra la capacidad + 10 reintentos idénticos (solo BD local) |
| `npm run create-admin -- <email> [owner\|staff] ["Nombre"]` | Crea una cuenta del panel |

## Estructura

```
src/
  app/[locale]/…        páginas públicas (es/en/de/fr, rutas traducidas)
  app/admin/…           panel (/admin, layout propio, solo español)
  app/api/cron/daily    recordatorios + anonimización (Vercel Cron)
  actions/              Server Actions (reservas públicas y panel)
  components/           UI pública, reservas y panel
  lib/                  datos, seguridad, notificaciones, SEO, utilidades
  messages/*.json       textos por idioma (sobrescribibles desde el panel)
  proxy.ts              idioma + protección de /admin
supabase/
  migrations/           esquema, motor de reservas, seguridad (RLS)
  seed.sql              datos iniciales reales (generado desde src/content)
  tests/booking_test.sql
scripts/                create-admin, test-concurrency
docs/                   instalación, panel, manual, checklist, pendientes
```

## Documentación

- [`PROJECT_PLAN.md`](PROJECT_PLAN.md) — plan por fases, decisiones y estado
- [`docs/INSTALACION.md`](docs/INSTALACION.md) — instalación local y despliegue
- [`docs/PANEL.md`](docs/PANEL.md) — documentación técnica del panel y la seguridad
- [`docs/MANUAL_PROPIETARIO.md`](docs/MANUAL_PROPIETARIO.md) — manual de uso para el local
- [`docs/CHECKLIST_PUBLICACION.md`](docs/CHECKLIST_PUBLICACION.md) — pasos antes de publicar
- [`docs/DATOS_PENDIENTES.md`](docs/DATOS_PENDIENTES.md) — información que debe aportar Café René
- [`docs/COSTES.md`](docs/COSTES.md) — servicios, planes gratuitos y posibles costes
