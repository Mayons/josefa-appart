# Josefa Appart — sitio web público

Sitio de alojamiento boutique para **Josefa Appart**. Fotografía primero, editorial, mobile-first.
Los visitantes conocen el departamento, consultan disponibilidad, envían una **solicitud** de reserva directa
(nunca una reserva instantánea), o eligen Airbnb / Booking.com, y escriben por WhatsApp.

El contenido y las reservas vienen de **Lita House Keeping** (fuente de verdad) por su API pública — nunca de su base.
Contrato e integración: [`docs/LITA_INTEGRATION.md`](docs/LITA_INTEGRATION.md).

## Stack

React 19 · TypeScript · Vite 7 · CSS con tokens (sin framework) · lucide-react (íconos) · Vitest + Testing Library · ESLint.
Sin router (una sola página con anclas), sin librería de estado ni de fetch: no hacían falta.

## Correr localmente

```bash
npm install          # npm 11: esbuild ya está aprobado en "allowScripts"
cp .env.example .env # opcional
npm run dev          # http://localhost:5190 (vista previa con contenido de ejemplo)
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Typecheck + build de producción en `dist/` (incluye SEO en el HTML, `robots.txt`, `sitemap.xml`) |
| `npm run preview` | Sirve `dist/` en :4190 |
| `npm test` | Tests (Vitest) |
| `npm run lint` · `npm run typecheck` | Calidad |

## Configuración (`.env`)

| Variable | Uso |
|---|---|
| `VITE_SITE_URL` | Dominio final (canonical, Open Graph, sitemap). Vacío = sin canonical y `noindex` |
| `VITE_PROPERTY_API` | `mock` (contenido local + reserva simulada) o `lita` |
| `VITE_LITA_API_URL` | Base de la API de Lita (`https://…/api`), solo con `lita` |
| `VITE_PROPERTY_SLUG` | Slug de la propiedad en Lita (`josefa`) |
| `VITE_WHATSAPP_NUMBER` | Número internacional, solo dígitos. Vacío = sin botones de WhatsApp. Con `lita`, el número cargado en Lita tiene prioridad |
| `VITE_SHOW_PLACEHOLDERS` | Mostrar contenido «Por confirmar» y fotos de ejemplo (con distintivo). Por defecto `true` en dev, `false` en build |

Todo es público (va en el bundle): nunca poner secretos.

## Contenido: confirmado vs. de ejemplo

Cada dato de la propiedad tiene `status: 'confirmed' | 'placeholder'`. Hoy casi todo es **placeholder**
(amenities, normas, ubicación, servicios, horarios, links de Airbnb/Booking) y las fotos son **de ejemplo**
(Unsplash, no son de Josefa). En desarrollo se ven con un distintivo «Por confirmar» y un banner de vista previa;
**un build de producción los oculta** (y oculta secciones enteras si quedan vacías). Para una vista previa
privada: `VITE_SHOW_PLACEHOLDERS=true npm run build` (queda `noindex`).

El contenido real se administra en **Lita → Sitio web** (borrador, vista previa y publicación) y la web lo lee con
`VITE_PROPERTY_API=lita`. `src/content/josefa.ts` queda como contenido de desarrollo (proveedor `mock`).

## Estructura

```
src/
  domain/types.ts            Modelo público (PublicSite, servicios, normas, reserva…)
  content/                   Contenido de desarrollo (mismo shape que la API de Lita) + fotos de ejemplo
  services/property-api/     Única puerta de datos: interfaz + proveedor mock + proveedor Lita
  booking/                   Flujo de solicitud (reducer testeable + UI)
  sections/                  Una sección por archivo, con su CSS
  components/                Picture (responsive), PlaceholderTag, SectionHead, íconos
  lib/                       Fechas, visibilidad, precios, SEO, WhatsApp (funciones puras)
  styles/                    Tokens de marca y base
vite.config.ts               Plugin SEO: meta, Open Graph, JSON-LD, preload del hero, robots, sitemap
docs/LITA_INTEGRATION.md     Qué existe en Lita, contrato propuesto, CMS
```

## Decisiones de diseño

- **Editorial y fotográfico:** hero a pantalla completa con dirección de arte (foto vertical en celulares), serif
  Fraunces liviana para títulos + Inter para texto, mucho aire, listas con filetes en lugar de tarjetas.
- **Paleta de marca** como tokens (`src/styles/tokens.css`): Deep forest, Forest green, Soft sage, Warm sand, Warm cream.
  Texto y fondos con contraste AA; el verde de WhatsApp está oscurecido para AA con texto blanco.
- **Honestidad del contenido:** nada sin confirmar llega a producción; la disponibilidad se presenta como
  orientativa y la solicitud deja claro que no es una reserva confirmada.
- **Accesibilidad:** skip link, landmarks, un solo h1, foco visible, `<details>` nativo en FAQ, `<dialog>` en el
  visor (Esc, flechas, swipe), áreas táctiles ≥ 44 px, inputs ≥ 16 px (sin zoom en iOS), `prefers-reduced-motion`.
- **Rendimiento:** imágenes WebP 800/1600 con `srcset`/`sizes`, dimensiones explícitas (sin saltos), lazy loading,
  preload del hero por media query, mapa cargado solo a pedido (sin terceros hasta que el visitante lo pide).
