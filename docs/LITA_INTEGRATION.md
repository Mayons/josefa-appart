# Josefa Appart ↔ Lita House Keeping — integración

_Revisión: 20/11/2026. Basado en `lita-house-keeping-back` @ `d17766b`._

Lita House Keeping es la fuente de verdad. La web pública **nunca** accede a la base de Lita: solo consume
endpoints públicos (sin sesión) de su API, a través de `src/services/property-api/`. Ningún componente hace HTTP.

## 1. Qué existe hoy en Lita (verificado en el código)

| Recurso | Estado | Detalle |
|---|---|---|
| `GET /api/public/properties/:slug` | ✅ Existe, público | `PublicController` en `src/modules/guest/guest.module.ts`. Devuelve `property` (`publicProperty()`: nombre, tagline, descripción, ciudad/región/país, dirección, lat/lng, capacidad, dormitorios, baños, horarios, `coverImageUrl`, `photos[]`, `amenities[]`, contacto del anfitrión) y las `entries` publicadas de la guía (`publicEntry()`: las `STAY` vienen con `body: null` y `locked: true`). |
| Servicios | ⚠️ Solo con sesión de huésped | `Service` + `PropertyService` tienen precio, tipo de precio, condiciones, anticipación, `requiresConfirmation`, pero **no hay un flag "publicar en la web"** ni endpoint público. |
| Fotos | ⚠️ URLs sueltas | `Property.photos: String[]`, sin categoría, orden explícito, alt, epígrafe ni estado borrador/publicado. Media se guarda con `StorageDriver` (disco / bucket GCS), **no hay Cloudinary** en Lita (sí en Aura). |
| Disponibilidad | ❌ No existe | Las estadías (`Stay`) se alimentan del iCal de Airbnb/Booking (sincronización bajo demanda en Cloud Run: no es tiempo real). |
| Solicitudes de reserva | ❌ No existe | Hay `GuestInquiry`/`GuestRequest`, pero ligados a una estadía existente. |
| Links de canales (Airbnb/Booking) | ❌ No existe | Las `ReservationSource` guardan URLs iCal **secretas**: no sirven ni deben exponerse como links públicos. |
| CORS | ⚠️ | `CORS_ORIGINS` de Lita solo incluye `https://lita-house-keeping.pages.dev`. Hay que agregar el dominio de la web o usar un proxy (como la Pages Function de la UI de Lita). |

## 2. Cómo se conecta hoy la web

`VITE_PROPERTY_API=lita` + `VITE_LITA_API_URL=https://<api>/api`:

1. `GET /public/properties/:slug/site` (propuesto). Si responde 404 →
2. `GET /public/properties/:slug` (existente) y se mapea (`mapLegacy` en `lita-provider.ts`):
   - capacidad, horarios, amenities, fotos → confirmados;
   - guía: `CHECK_IN`/`CHECK_OUT`/`HOUSE_RULES`/`PARKING` → normas; `RECOMMENDATION` → recomendaciones; `FAQ` → preguntas;
   - las entradas `STAY` (Wi-Fi, accesos) **se descartan**; la **dirección exacta no se publica** (solo ciudad/región);
   - servicios y links de canales quedan vacíos (no son públicos en Lita todavía);
   - textos de marca (hero, presentación, experiencia) son de la web.
3. Disponibilidad y solicitudes → endpoints propuestos; mientras respondan 404 la web muestra "las solicitudes en línea todavía no están habilitadas" y ofrece WhatsApp.

## 3. Contrato propuesto (endpoints nuevos en Lita)

Todos públicos (`@Public()`), con rate limiting, sin datos personales en las respuestas, montados bajo `PublicController`.

### 3.1 `GET /api/public/properties/:slug/site`

Devuelve exactamente `PublicSite` (`src/domain/types.ts`). Solo contenido **publicado**. Cada ítem trae `status: 'confirmed'`.

```jsonc
{
  "property": { "name": "Josefa Appart", "slug": "josefa", "tagline": "…", "description": "…", "propertyType": "Apartment",
    "capacity": { "status": "confirmed", "guests": 4, "bedrooms": 1, "bathrooms": 1 },
    "checkInTime": { "status": "confirmed", "value": "15:00" }, "checkOutTime": { "status": "confirmed", "value": "11:00" } },
  "hero": { "eyebrow": "…", "headline": "…", "lead": "…", "image": ImageAsset, "mobileImage": ImageAsset },
  "intro": { "title": "…", "paragraphs": ["…"], "highlights": ["…"], "image": ImageAsset },
  "experience": { "title": "…", "lead": "…", "moments": [{ "title": "…", "body": "…", "image": ImageAsset }] },
  "gallery": [{ "image": ImageAsset, "category": "living|bedroom|kitchen|bathroom|exterior|details", "sortOrder": 1 }],
  "amenities": [{ "id": "wifi", "icon": "wifi", "label": "Wi-Fi", "detail": "300 Mb", "status": "confirmed" }],
  "services": [{ "id": "…", "name": "…", "description": "…", "image": ImageAsset, "pricingType": "FIXED", "price": 25000, "currency": "ARS",
    "unitLabel": null, "availability": "…", "conditions": "…", "leadTimeHours": 24, "requiresConfirmation": true, "publicOnWebsite": true, "status": "confirmed" }],
  "rules": [{ "id": "…", "kind": "check_in|check_out|smoking|pets|visitors|noise|parking|general|cancellation", "title": "…", "body": "…", "status": "confirmed" }],
  "location": { "status": "confirmed", "area": "Barrio, Ciudad", "city": "…", "region": "…", "country": "AR",
    "coordinates": { "lat": -31.4, "lng": -64.18 }, "description": "…" },
  "recommendations": [{ "id": "…", "name": "…", "category": "…", "description": "…", "distanceNote": "a 5 min caminando", "status": "confirmed" }],
  "faq": [{ "id": "…", "question": "…", "answer": "…", "status": "confirmed" }],
  "bookingChannels": [{ "kind": "direct|airbnb|booking", "label": "…", "description": "…", "url": "https://www.airbnb.com/rooms/…", "status": "confirmed" }],
  "booking": { "maxGuests": 4, "minNights": 2, "maxNights": 30, "maxMonthsAhead": 12 },
  "contact": { "whatsappMessage": "Hola, …" }
}
// ImageAsset = { id, status, sources: [{ url, width }], width, height, alt, caption?, credit? }
```

Cache: `Cache-Control: public, max-age=300` + `ETag`. `coordinates` solo si el anfitrión decide publicarlas (puede ser una ubicación aproximada).

### 3.2 `GET /api/public/properties/:slug/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=N`

```jsonc
{ "status": "available", "nights": 3, "checkedAt": "2026-11-20T12:00:00Z" }
{ "status": "unavailable", "nights": 3, "checkedAt": "…", "reason": "booked" | "min_nights" | "max_guests" | "closed" }
{ "status": "unknown", "reason": "calendar_stale" }
```

Reglas: ocupado si hay una `Stay` no cancelada que se superpone (misma lógica que `assertNoOverlap`: recambio el mismo día permitido) o una solicitud directa **aprobada**. Devolver `unknown` si la última sincronización exitosa de alguna fuente activa es más vieja que N horas (con Cloud Run escalando a cero, conviene disparar `syncSource` antes de responder si está vencida). **Nunca** devolver qué estadía bloquea ni datos del huésped. Rate limit por IP (`TRUST_PROXY_HOPS` ya está configurado).

### 3.3 `POST /api/public/properties/:slug/booking-requests`

Body = `BookingRequestInput` (`checkIn`, `checkOut`, `guests`, `name`, `email`, `phone?`, `message?`, `consent: true`).
Respuesta `201`: `{ "reference": "JA-7K3Q2P", "status": "pending", "receivedAt": "…" }`. Errores: `400/422` `{ message }`, `429`.

En Lita:
- nuevo modelo `BookingRequest` (`organizationId`, `propertyId`, fechas, huéspedes, datos de contacto, mensaje, `status: PENDING|APPROVED|DECLINED|EXPIRED|CANCELLED`, `reference`, `source: 'website'`, `stayId?`);
- revalidar disponibilidad en el servidor; idempotencia por `Idempotency-Key` o (email + fechas) en 10 min; honeypot/captcha liviano (Turnstile) contra spam;
- notificar a los anfitriones (evento nuevo → `HostRecipient`, mismo mecanismo que `guest_request.created`);
- **aprobar** en el admin crea la `Stay` (`StaysService.create`, `source: 'DIRECT'`) — la web nunca confirma nada;
- avisar al huésped por email (y WhatsApp solo con consentimiento y plantilla aprobada).

## 4. CMS dentro de Lita (siguiente fase)

Con la autenticación existente de Lita (OWNER/MANAGER), una sección "Sitio web" por propiedad:

| Necesidad | Cambio en Lita |
|---|---|
| Galería con categorías, orden, portada, alt, epígrafe, borrador/publicado | Modelo `PropertyPhoto` (`mediaAssetId`, `category`, `sortOrder`, `isCover`, `alt`, `caption`, `published`), reusando `MediaAsset` con `isPublic=true` y variantes 800/1600 (o Cloudinary/Cloud Image CDN) |
| Textos de la web (hero, presentación, experiencia) | `Property.website Json` o modelo `WebsiteContent` con versión borrador/publicada |
| Amenities con ícono y detalle | `amenities` → objetos `{ icon, label, detail, published }` (hoy es `String[]`) |
| Servicios públicos | `Service.publicOnWebsite Boolean` + `websiteDescription`, `image` |
| Normas públicas | Reusar `GuideEntry` (`access: PUBLIC`) con `kind` extendido (`SMOKING`, `PETS`, `VISITORS`, `NOISE`, `CANCELLATION`) o un campo `websiteRuleKind` |
| Recomendaciones | `GuideEntry` `RECOMMENDATION` + `data.category`, `data.distanceNote` |
| Links de canales | `Property.listingUrls Json` (`airbnb`, `booking`): URLs públicas del anuncio, **no** las iCal |
| Vista previa | `GET …/site?preview=<token firmado>` que incluye borradores; la web la consume con `VITE_SHOW_PLACEHOLDERS`-like banner |

## 5. Seguridad y privacidad

- Solo endpoints `@Public()` de solo lectura + un `POST` de solicitudes con rate limit y validación estricta (`whitelist` ya activo en Lita).
- Nunca exponer: datos de huéspedes, estadías concretas, inventario, personal, incidencias, notas, códigos de acceso, Wi-Fi, URLs iCal, finanzas.
- La web no guarda datos personales: el formulario va directo a Lita.
