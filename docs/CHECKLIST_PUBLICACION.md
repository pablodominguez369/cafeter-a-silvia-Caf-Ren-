# Checklist de publicación

Marca cada punto solo cuando esté hecho **y comprobado**.

## Antes de crear nada
- [ ] Autorización del cliente/usuario para crear Supabase cloud, Vercel y dominio, y para cualquier coste (ver `COSTES.md`).
- [ ] Decidir plan de Vercel (Hobby está pensado para uso personal; una web comercial puede requerir Pro: comprobar los términos vigentes).

## Contenido (ver `DATOS_PENDIENTES.md`)
- [ ] Logo original en alta resolución sustituido en `public/brand/` (+ `src/app/icon.png`, `apple-icon.png`, `favicon.ico` si procede) y `logoIsProvisional` a `false` en `src/config/brand.ts`.
- [ ] Datos del negocio y legales completos en el panel.
- [ ] Horario de apertura, turnos, capacidad real y duración configurados.
- [ ] Carta real con precios y alérgenos revisados por el local; sin productos DEMO.
- [ ] Traducciones en/de/fr revisadas por hablantes nativos.
- [ ] Textos legales (privacidad, cookies, aviso legal) revisados por un profesional y sin "[Pendiente…]".

## Infraestructura
- [ ] Proyecto Supabase en región UE; `supabase db push`; `seed.sql` ejecutado una vez.
- [ ] Registro público desactivado en Auth; Site URL y Redirect URLs con el dominio.
- [ ] Cuenta del propietario creada; contraseña cambiada.
- [ ] Security Advisor de Supabase sin avisos.
- [ ] Proyecto Vercel con todas las variables de `.env.example` (sin valores locales).
- [ ] `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `BOOKING_TOKEN_KEY`, `IP_HASH_SALT` generados nuevos para producción (no reutilizar los locales).
- [ ] Dominio conectado y HTTPS activo; `NEXT_PUBLIC_SITE_URL` con el dominio final.
- [ ] Cron diario visible en Vercel → Settings → Cron Jobs y ejecución correcta (respuesta `{"ok":true,…}`).

## Email y WhatsApp
- [ ] Dominio verificado en Resend; variables configuradas.
- [ ] Reserva de prueba: email al cliente y al local "Enviado" en el panel y recibido en bandeja (revisar spam).
- [ ] WhatsApp: solo si se ha autorizado su coste; plantillas aprobadas; mensaje de prueba recibido.

## Pruebas finales en producción
- [ ] Reserva → confirmación → modificación → cancelación desde el enlace del email.
- [ ] Reserva cuando no hay capacidad → mensaje "completo".
- [ ] Panel: login, cambio de un texto, alta de un producto con foto.
- [ ] Banner de cookies: Google Maps no carga hasta aceptar.
- [ ] `https://dominio/sitemap.xml` y `robots.txt` correctos.
- [ ] Rich Results Test de Google sobre la portada, la carta y FAQ.
- [ ] Lighthouse móvil (rendimiento, accesibilidad, SEO) revisado.

## SEO local
- [ ] Google Search Console: verificar dominio y enviar el sitemap.
- [ ] Google Business Profile: mismos nombre, dirección y teléfono que la web (NAP), categoría "Cafetería", horario, fotos reales, enlace a la web y a reservas.
- [ ] Enlace "dejar reseña" de Google en Datos del negocio.

## Mantenimiento
- [ ] Plan de copias de seguridad (plan gratuito de Supabase sin backups automáticos).
- [ ] El proyecto gratuito de Supabase se pausa tras una semana sin actividad: vigilar o pasar a Pro.
