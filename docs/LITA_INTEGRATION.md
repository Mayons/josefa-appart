# Josefa Appart ↔ Lita House Keeping — integración

_Revisión: 20/11/2026. Implementado en `lita-house-keeping-back` (módulo `src/modules/website/`, detalle en `docs/WEBSITE_CMS.md`)._

Lita House Keeping es la fuente de verdad. La web pública **nunca** accede a la base de Lita: solo consume
endpoints públicos (sin sesión) de su API, a través de `src/services/property-api/`. Ningún componente hace HTTP.

## 1. Quién edita qué

Los anfitriones administran todo desde **Lita → Sitio web** (roles OWNER/MANAGER): textos (portada, presentación,
experiencia), fotos (Cloudinary, con categoría, orden, portada, texto alternativo y punto focal), comodidades,
servicios visibles (del mismo catálogo que el portal del huésped), normas, preguntas, ubicación, recomendaciones,
canales de reserva, WhatsApp, secciones visibles y SEO. Los cambios quedan en **borrador** hasta que se publican.

Las solicitudes de reserva llegan a **Lita → Solicitudes de reserva**; aprobar crea la estadía.

## 2. Endpoints que usa la web

Todos públicos (`@Public()`), con rate limiting y sin datos personales en las respuestas.

| Endpoint | Uso |
|---|---|
| `GET /api/public/properties/:slug/site` | `PublicSite` publicado (`src/domain/types.ts`). Servicios y capacidad se leen en vivo del catálogo. `Cache-Control: public, max-age=60` + `ETag`. 404 si nunca se publicó → la web usa el endpoint anterior (`mapLegacy`). |
| `GET …/site?preview=<token>` | Borrador, con un enlace firmado de 2 h generado en Lita (*Vista previa*). `no-store`, la web muestra «Vista previa del borrador» y `noindex`. Un token vencido da error (nunca muestra otro contenido). |
| `GET …/availability?checkIn&checkOut&guests` | `available` / `unavailable` (`booked`, `min_nights`, `max_guests`) / `unknown` (`calendar_stale`: un calendario de Airbnb/Booking no se sincronizó en 6 h). Orientativa. |
| `POST …/booking-requests` | Crea una solicitud **pendiente** (`{ reference, status: 'pending', receivedAt }`). Header `Idempotency-Key` (la web lo genera por intento y lo reutiliza al reintentar). 422 si las fechas se ocuparon, 429 por abuso. Incluye honeypot (`website`). |
| `GET /api/public/properties/:slug` | Endpoint anterior; se mantiene como respaldo. |

404 en availability/booking-requests = solicitudes directas desactivadas en Lita → la web ofrece WhatsApp.

## 3. Campos que agrega Lita al contrato (opcionales en la web)

`hero.primaryCta/secondaryCta`, `image.focal`, `sections` (secciones apagadas no se muestran ni se enlazan),
`seo` (título, descripción, imagen), `contact.whatsappNumber` (tiene prioridad sobre `VITE_WHATSAPP_NUMBER`),
`booking.directRequests` (sin formulario: se ocultan el formulario y la opción «Reserva directa»), `meta.preview`.

`reviews` (en vivo, no hace falta publicar): `count` y `average` cuentan todas las reseñas de estadías reales salvo las
excluidas por abuso; `items` son solo los comentarios que el anfitrión eligió mostrar, con permiso del huésped. Sin
reseñas, o si el anfitrión las oculta, el campo no viene: no se muestran ni la insignia del hero, ni la sección
`#resenas`, ni el enlace del menú. Detalle en `lita-house-keeping/docs/REVIEWS.md`.

## 4. SEO

En tiempo de ejecución la web actualiza `<title>` y las meta tags con lo publicado en Lita. En el build
(`VITE_PROPERTY_API=lita`) `vite.config.ts` descarga el sitio publicado para escribir título, descripción, Open Graph,
JSON-LD y el preload de la foto de portada en `index.html` (si Lita no responde, usa el contenido local).
**Las vistas previas de links (WhatsApp, Facebook) solo cambian al volver a hacer build**: conviene disparar un deploy
después de cambiar SEO, portada o nombre (ver «Pendiente»).

## 5. Seguridad y privacidad

- La API pública arma la respuesta campo por campo desde fuentes permitidas; nunca expone: datos de huéspedes,
  estadías concretas (la disponibilidad no dice quién ocupa), inventario, personal, incidencias, notas, contenido «Solo
  huéspedes» (Wi-Fi, accesos), dirección exacta, contactos privados del anfitrión, URLs iCal, finanzas. Hay tests que
  siembran esos datos y verifican que no aparezcan.
- Los enlaces de Airbnb/Booking deben ser el anuncio público en su dominio; Lita rechaza URLs de calendario (iCal).
- La web no guarda datos personales: el formulario va directo a Lita.
- Las credenciales de Cloudinary viven solo en el servidor de Lita.

## 6. Configuración para producción

En Lita: `PUBLIC_SITE_ORIGINS=https://<dominio-de-la-web>` (CORS), `CLOUDINARY_URL`, y en *Sitio web → Resumen* la
dirección del sitio (para la vista previa). En la web: `VITE_PROPERTY_API=lita`,
`VITE_LITA_API_URL=https://<api>/api`, `VITE_PROPERTY_SLUG=josefa`, `VITE_SITE_URL`.

## 7. Pendiente

- Lita no exporta las reservas directas a Airbnb/Booking (no hay feed iCal de salida): al aprobar hay que bloquear las fechas a mano.
- Lita no envía emails: el anfitrión avisa al huésped (la UI lo recuerda).
- Rebuild automático de la web al publicar (webhook de deploy) para refrescar las meta tags de vista previa de links.
