# Panel de administración · documentación técnica

URL: `/admin` (layout raíz propio en español, `noindex`, `Cache-Control: private, no-store`).

## Autenticación y roles

- Supabase Auth con email y contraseña. **Sin registro público** (`enable_signup = false`); las cuentas se crean en *Usuarios* (propietario) o con `npm run create-admin`.
- `src/proxy.ts`: refresca la sesión y redirige a `/admin/login` si no hay sesión (comprobación optimista).
- `src/lib/admin/auth.ts`: cada página llama a `requireAdmin()` / `requireOwner()` y cada Server Action a `adminForAction()`. Verifican el JWT (`getClaims`) y que el usuario está en `admin_users`.
- La base de datos vuelve a comprobarlo todo con RLS (`is_admin()`, `is_owner()`): aunque alguien llamara a la API directamente con su sesión, no podría saltarse los permisos.
- Login con límite de intentos (10 por IP y 5 por email cada 15 min) y mensaje único para email o contraseña incorrectos.

| Sección | Propietario | Equipo |
|---------|-------------|--------|
| Resumen, Reservas (ver, confirmar, rechazar, cancelar, editar, alta manual) | ✅ | ✅ |
| Días cerrados y franjas bloqueadas | ✅ | ✅ |
| Horario, configuración de reservas, turnos y capacidad | ✅ | solo lectura |
| Carta, categorías, promociones, textos e imágenes, FAQ, galería, reseñas | ✅ | ✅ |
| Datos del negocio y legales, usuarios | ✅ | ❌ |

## Reservas

- Las operaciones sobre reservas usan funciones de Postgres ejecutables solo por `service_role` (`admin_set_reservation_status`, `admin_update_reservation`, `create_reservation` con `p_source = 'admin'`). La Server Action verifica primero que eres administrador y registra tu usuario en el historial.
- Transiciones permitidas: pendiente → confirmada/rechazada/cancelada; confirmada → cancelada; rechazada/cancelada → pendiente/confirmada (vuelve a comprobar la capacidad).
- "Ignorar capacidad" permite forzar una reserva (queda registrado como `forced` en el historial).
- Notificaciones: cada intento queda en `notification_log` y se ve en el detalle (Enviado / No enviado / Fallido). El panel nunca afirma que un email se envió si el proveedor no lo aceptó.

## Contenidos

- Productos, categorías, promociones, FAQ y galería guardan un registro por idioma (`*_translations`). El español es obligatorio; si falta otro idioma, la web muestra el español.
- Imágenes: se suben desde el navegador directamente a Supabase Storage (`media/<carpeta>/<uuid>.<ext>`), máx. 5 MB, JPG/PNG/WebP/AVIF. Las políticas de Storage solo permiten subir/modificar/borrar a administradores.
- Textos de la web: `content_blocks` guarda solo los textos modificados. Se validan con el parser ICU (mismas variables `{x}` y etiquetas `<x>` que el original); los textos con plurales no son editables desde el panel.
- Al guardar se llama a `revalidatePath('/', 'layout')`: la web pública se actualiza en segundos (además del ISR de 5 minutos).

## Mantenimiento automático

`/api/cron/daily` (protegido con `CRON_SECRET`):
1. Envía recordatorios a reservas **confirmadas** que empiezan dentro de las horas configuradas (cada reserva se marca de forma atómica para no duplicar).
2. Anonimiza los datos personales de reservas con más de 24 meses (coherente con la política de privacidad).

Con el cron diario de Vercel Hobby, un recordatorio de "24 h antes" llega entre 0 y 24 h antes de la reserva. Para más precisión haría falta Vercel Pro o un cron externo.

## Copias de seguridad

El plan gratuito de Supabase no incluye backups automáticos. Recomendado: exportar periódicamente con `npx supabase db dump --linked -f backup.sql` (esquema) y `--data-only` (datos) y guardar el archivo fuera del proyecto, o pasar a Pro (backups diarios).
