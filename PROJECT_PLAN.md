# PROJECT_PLAN · Café René

Fecha: 20/12/2026 · Entorno de trabajo: contenedor Linux con Node 22, Docker y Supabase CLI. Sin acceso a Vercel ni a un proyecto Supabase en la nube (decisión del usuario: **desarrollar y probar solo en local**).

## 1. Análisis del entorno y material recibido

- Briefing (PDF) y fotos del cliente en la carpeta del proyecto. Logo disponible solo como imagen de baja resolución (WhatsApp): se ha recortado una **versión provisional** (`public/brand/`) que debe sustituirse por el archivo original vectorial o PNG grande.
- Fotos: 21 propias del local usadas en la web (redimensionadas, sin EXIF/GPS). **Excluidas** por ser de proveedor/stock o maqueta: capturas de Medri, cannoli con fondo blanco, chocolate caliente "16.46.12 (1–4)", maqueta de rótulo con marca de agua, duplicado "6 2.jpeg".
- No se han recibido: dirección, teléfono, horario, precios, productos concretos, capacidad, datos legales, redes sociales, reseñas. **No se han inventado**; la web muestra estados "pendiente" y el panel permite completarlos.

## 2. Decisiones técnicas

| Decisión | Motivo |
|----------|--------|
| Next.js 16 App Router + ISR (`revalidate = 300`) y `revalidatePath` desde el panel | Páginas públicas rápidas y baratas; los cambios del panel se ven al instante. `cacheComponents` desactivado por simplicidad de mantenimiento. |
| next-intl con rutas traducidas (`/es/carta`, `/en/menu`, `/de/speisekarte`, `/fr/carte`) | SEO local multilingüe con hreflang y x-default. |
| Motor de reservas en Postgres (funciones `SECURITY DEFINER` solo para `service_role`) | La validación de capacidad, horario, bloqueos y duplicados se hace en una única transacción con bloqueo por fecha (`pg_advisory_xact_lock`): sin condiciones de carrera. |
| Idempotencia (`idempotency_key`) + índice único parcial | Un reintento por fallo de red nunca crea dos reservas. |
| Enlace personal de gestión (token aleatorio de 256 bits) | Se guarda solo su hash SHA-256 (búsqueda) y una copia cifrada AES-256-GCM (para incluirlo en recordatorios). Nadie puede ver reservas ajenas. |
| RLS en todas las tablas + `revoke all` y grants explícitos | El público solo lee contenido publicado; las reservas solo las leen administradores. |
| Roles `owner` / `staff` | El equipo gestiona reservas y contenido; solo el propietario cambia datos legales, configuración de reservas, turnos, horario y usuarios. |
| Antispam sin servicios externos | Honeypot + trampa de tiempo + límite por IP (hash con sal) y por email en BD. Sin coste ni cookies de terceros. |
| Email con Resend (API REST) | Plan gratuito suficiente; requiere dominio verificado. Sin credenciales, el envío queda registrado como "no enviado" y la interfaz **no** dice que se ha enviado. |
| WhatsApp: arquitectura preparada, desactivada | Requiere cuenta de Meta Business, número y plantillas aprobadas, y tiene coste por mensaje. No se declara funcional hasta probarlo. |
| Google Maps sin API key y solo tras consentimiento | Sin coste y sin cookies de terceros antes del consentimiento. |
| Textos editables con validación ICU | El panel impide guardar textos que rompan variables `{x}` o etiquetas `<link>`; además se ignoran en tiempo de ejecución si fueran inválidos. |

## 3. Fases y estado

| Fase | Contenido | Estado |
|------|-----------|--------|
| 1. Análisis y plan | Entorno, material, este documento | ✅ |
| 2. Base técnica | Next.js, Tailwind, next-intl, Supabase local, cabeceras de seguridad | ✅ |
| 3. Diseño y páginas públicas | Inicio, carta, desayunos y brunch, reservas, galería (lightbox), contacto, FAQ, legales, 404 | ✅ |
| 4. Base de datos y seguridad | Esquema, RLS, Storage, motor de reservas, tests SQL y de concurrencia | ✅ (45/45 tests SQL; concurrencia OK) |
| 5. Panel de administración | Login, roles, resumen, reservas (lista, calendario, detalle, alta manual), disponibilidad, carta, promociones, textos e imágenes, FAQ, galería, reseñas, negocio, usuarios, cuenta | ✅ probado de punta a punta en navegador |
| 6. Reservas y notificaciones | Formulario en 3 pasos, gestión por enlace (modificar/cancelar), emails (Resend), WhatsApp (preparado), cron de recordatorios | ✅ local · ⏳ email/WhatsApp reales pendientes de credenciales |
| 7. SEO | Metadatos por idioma, OG, hreflang, sitemap, robots, JSON-LD (CafeOrCoffeeShop, Menu, FAQPage) sin datos inventados | ✅ |
| 8. Pruebas | Lint, typecheck, build, tests BD, E2E Playwright (reserva, gestión, panel, permisos), 4 idiomas | ✅ |
| 9. Publicación | Supabase cloud, Vercel, dominio, Resend, Google Business Profile | ⏳ requiere autorización y datos del cliente |

## 4. Qué se ha probado (local)

- `npm run lint`, `npm run typecheck`, `npm run build`: sin errores.
- Tests SQL: reserva válida, idempotencia, duplicados por email/teléfono, capacidad exacta y completa, fuera de horario, fuera de rejilla, tamaño de grupo, antelación mínima/máxima, día cerrado, franja bloqueada, reservas desactivadas, token alterado/corto, modificación con capacidad, cancelación, transiciones del panel, autoconfirmación, rate limit, permisos de `anon` y de usuarios no administradores.
- Concurrencia: 25 solicitudes simultáneas de 3 personas con capacidad 10 → exactamente 3 aceptadas; 10 reintentos idénticos → 1 reserva.
- E2E navegador: reserva completa, modificación y cancelación desde el enlace, token manipulado → "no encontrada"; panel: login incorrecto/correcto, todas las secciones, horario, producto con subida de foto, validación de textos, alta manual, cancelación; usuario `staff` bloqueado en secciones de propietario.
- Acceso anónimo a la API de Supabase: denegado en reservas, eventos, logs, usuarios, configuración, turnos, rate limits, RPC del motor y subida a Storage.

## 5. Pendiente

Ver [`docs/DATOS_PENDIENTES.md`](docs/DATOS_PENDIENTES.md) (información del cliente) y [`docs/CHECKLIST_PUBLICACION.md`](docs/CHECKLIST_PUBLICACION.md) (pasos técnicos). Resumen:

1. Datos del negocio, horario, capacidad/turnos, carta con precios y alérgenos, datos legales.
2. Logo original en alta resolución.
3. Revisión de traducciones (en/de/fr) por hablante nativo y de textos legales por un profesional.
4. Crear proyecto Supabase en la nube (tu organización ya tiene 2 proyectos activos: el plan gratuito permite 2) y proyecto Vercel. **Requiere tu autorización.**
5. Dominio + verificación en Resend; WhatsApp Business si se decide asumir su coste.

## 6. Costes

Desarrollo realizado sin generar ningún coste. Detalle y riesgos en [`docs/COSTES.md`](docs/COSTES.md).
