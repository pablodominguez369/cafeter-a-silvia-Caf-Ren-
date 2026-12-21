# Instalación y despliegue

## 1. Desarrollo local

Requisitos: Node.js ≥ 20.9 (probado con 22), Docker en marcha, Git.

```bash
npm install
npx supabase start
```

`supabase start` levanta Postgres, Auth, Storage, Studio (http://127.0.0.1:54323) y Mailpit (http://127.0.0.1:54324), y aplica `supabase/migrations/*` y `supabase/seed.sql`. Al terminar imprime la URL de la API y las claves `Publishable` y `Secret`.

```bash
cp .env.example .env.local
# Rellena NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY y SUPABASE_SECRET_KEY
# con lo que muestra `npx supabase status`, y genera los tres secretos:
openssl rand -base64 32   # IP_HASH_SALT
openssl rand -base64 32   # CRON_SECRET
openssl rand -base64 32   # BOOKING_TOKEN_KEY
npm run create-admin -- tu@email.com owner "Tu nombre"
npm run dev
```

- Web: http://localhost:3000 (redirige a `/es`)
- Panel: http://localhost:3000/admin

### Probar las reservas en local

Las reservas vienen **desactivadas** porque la capacidad y los turnos del local no se conocen. Para probar: panel → Disponibilidad → añade un turno con una capacidad de prueba, indica la duración y activa las reservas. No copies esa configuración de prueba a producción.

### Tests

```bash
npm run test:db            # motor de reservas (se ejecuta dentro de una transacción que se deshace)
npm run test:concurrency   # carreras simultáneas; se niega a ejecutarse contra una BD no local
npm run lint && npm run typecheck && npm run build
```

## 2. Producción (cuando lo autorices)

> Nada de esto se ha hecho todavía. Antes de crear recursos revisa [`COSTES.md`](COSTES.md).

### 2.1 Supabase

1. Crea un proyecto en la región UE (p. ej. Frankfurt o París). Tu organización ya tiene 2 proyectos activos y el plan gratuito permite 2: tendrás que pausar uno, usar otra organización o pasar a Pro.
2. Enlaza y aplica las migraciones:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
3. Carga los datos iniciales: abre `supabase/seed.sql` en el SQL Editor del dashboard y ejecútalo. Es idempotente (se puede repetir sin duplicar filas). Se genera desde `src/content/*.json` con `npm run db:seed:generate`.
4. Authentication → Sign In / Providers → Email: **desactiva "Allow new users to sign up"** (el panel no tiene registro público; las cuentas se crean desde el panel o con `create-admin`). Contraseña mínima 10.
5. Authentication → URL Configuration: `Site URL` = tu dominio; añade `https://tu-dominio/**` a Redirect URLs.
6. Comprueba en Storage que existe el bucket `media` (lo crea la migración).
7. Crea la cuenta del propietario:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=<secret> \
     node scripts/create-admin.mjs propietario@dominio.es owner "Nombre"
   ```
8. Advisors (Security y Performance) del dashboard: revisa que no haya avisos.

### 2.2 Vercel

1. Sube el código a un repositorio privado de GitHub e impórtalo en Vercel (framework Next.js, sin cambios de build).
2. Variables de entorno (Production y Preview): todas las de `.env.example`. `NEXT_PUBLIC_SITE_URL` = `https://tu-dominio` sin barra final.
3. `vercel.json` define un cron diario (`/api/cron/daily` a las 07:00 UTC) para recordatorios y anonimización. Vercel envía `Authorization: Bearer $CRON_SECRET` si la variable `CRON_SECRET` existe. En Hobby los cron solo pueden ejecutarse una vez al día (verifica los límites actuales en la documentación de Vercel Cron).
4. Añade el dominio en Project → Domains y configura los DNS que indique Vercel. HTTPS es automático.

### 2.3 Email (Resend)

1. Crea cuenta en resend.com, añade tu dominio y publica los registros DNS (SPF/DKIM) que te dé.
2. Cuando el dominio esté verificado, crea una API key con permiso de envío y añade en Vercel: `RESEND_API_KEY`, `EMAIL_FROM` (`Café René <reservas@tu-dominio.es>`), `EMAIL_REPLY_TO` (email del local).
3. Panel → Disponibilidad → Avisos: email del local y casillas de notificación.
4. Haz una reserva de prueba y comprueba en el detalle de la reserva que aparece "Enviado". Hasta entonces **no** se debe decir al cliente que el email funciona.

### 2.4 WhatsApp Business Platform (opcional, de pago)

Requisitos: cuenta de Meta Business verificada, número dedicado no usado en la app de WhatsApp, app en developers.facebook.com con el producto WhatsApp, token permanente (usuario del sistema) y **plantillas aprobadas** en cada idioma que vayas a usar (es, en, de, fr).

Plantillas que espera el código (categoría *Utility*), con estos parámetros de cuerpo en orden:

| Variable de entorno | Parámetros |
|---------------------|-----------|
| `WHATSAPP_TEMPLATE_CUSTOMER_CREATED` / `_CONFIRMED` / `_CANCELLED` / `_REMINDER` | {{1}} nombre, {{2}} fecha, {{3}} hora, {{4}} personas, {{5}} código |
| `WHATSAPP_TEMPLATE_OWNER_NEW` / `_OWNER_CANCELLED` | {{1}} código, {{2}} nombre, {{3}} fecha, {{4}} hora, {{5}} personas, {{6}} teléfono |

Añade `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_API_VERSION` y los nombres de plantilla, activa las casillas de WhatsApp en el panel y prueba. Cada mensaje de plantilla tiene coste según la tarifa de Meta para el país del destinatario.

### 2.5 Después de publicar

Sigue [`CHECKLIST_PUBLICACION.md`](CHECKLIST_PUBLICACION.md).
