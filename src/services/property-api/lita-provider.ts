import { josefaContent } from '../../content/josefa';
import type {
  Amenity, AvailabilityResult, BookingRequestInput, BookingRequestResult, FaqItem, GalleryImage, ImageAsset, PropertyRule, PublicSite, Recommendation, RuleKind, StayQuery,
} from '../../domain/types';
import { PropertyApiError, type PropertyApi } from './types';

/**
 * Lita House Keeping provider (public, unauthenticated endpoints only).
 *
 * - Content: `GET /public/properties/:slug/site` returns the published `PublicSite` (managed in
 *   Lita → Sitio web). With `previewToken` (a signed, short-lived link from Lita) it returns the
 *   unpublished draft instead. If the site was never published (404), the older
 *   `GET /public/properties/:slug` is mapped so the page still shows confirmed facts.
 * - Booking: `GET …/availability` and `POST …/booking-requests`. A 404 means direct requests are
 *   switched off in Lita, and the UI falls back to WhatsApp.
 *
 * Contract details: docs/LITA_INTEGRATION.md
 */
export function createLitaProvider(options: { baseUrl: string; slug: string; previewToken?: string; fetchImpl?: typeof fetch }): PropertyApi {
  const { baseUrl, slug, previewToken } = options;
  const doFetch = options.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const base = `${baseUrl}/public/properties/${encodeURIComponent(slug)}`;

  async function request<T>(path: string, init?: RequestInit & { extraHeaders?: Record<string, string> }): Promise<T> {
    let res: Response;
    const { extraHeaders, ...rest } = init ?? {};
    try {
      res = await doFetch(`${base}${path}`, { ...rest, headers: { Accept: 'application/json', ...(rest.body ? { 'Content-Type': 'application/json' } : {}), ...extraHeaders } });
    } catch {
      throw new PropertyApiError('network', 'Network error');
    }
    if (res.ok) return (await res.json()) as T;
    if (res.status === 404) throw new PropertyApiError(path ? 'not_supported' : 'not_found', `HTTP 404 ${path}`);
    if (res.status === 429) throw new PropertyApiError('rate_limited', 'HTTP 429');
    if (res.status === 400 || res.status === 422) {
      const body = (await res.json().catch(() => ({}))) as { message?: string | string[] };
      const msg = Array.isArray(body.message) ? body.message[0] : body.message;
      throw new PropertyApiError('validation', msg || 'Revisá los datos ingresados.');
    }
    throw new PropertyApiError('server', `HTTP ${res.status}`);
  }

  return {
    name: 'lita',

    async getSite() {
      // An expired or invalid preview link must never silently show other content.
      if (previewToken) return request<PublicSite>(`/site?preview=${encodeURIComponent(previewToken)}`);
      try {
        return await request<PublicSite>('/site');
      } catch (e) {
        if (!(e instanceof PropertyApiError) || e.code !== 'not_supported') throw e;
      }
      return mapLegacy(await request<LitaPublicProperty>(''));
    },

    checkAvailability(q: StayQuery) {
      const params = new URLSearchParams({ checkIn: q.checkIn, checkOut: q.checkOut, guests: String(q.guests) });
      return request<AvailabilityResult>(`/availability?${params}`);
    },

    createBookingRequest(input: BookingRequestInput, opts?: { idempotencyKey?: string }) {
      return request<BookingRequestResult>('/booking-requests', {
        method: 'POST',
        body: JSON.stringify(input),
        extraHeaders: opts?.idempotencyKey ? { 'Idempotency-Key': opts.idempotencyKey } : undefined,
      });
    },
  };
}

// ── Mapping of today's endpoint (GET /api/public/properties/:slug) ─────────

/** Shape returned by Lita today (lita-house-keeping-back: src/modules/guest/guest.module.ts, `publicProperty` + `publicEntry`). */
export interface LitaPublicProperty {
  property: {
    name: string; slug: string; tagline: string | null; description: string | null; propertyType: string;
    city: string | null; region: string | null; country: string | null; addressLine: string | null;
    latitude: number | null; longitude: number | null;
    capacity: number; bedrooms: number; bathrooms: number; checkInTime: string; checkOutTime: string;
    coverImageUrl: string | null; photos: string[]; amenities: string[];
    host: { name: string | null; phone: string | null; whatsapp: string | null; email: string | null };
  };
  entries: { id: string; kind: string; slug: string; title: string; summary: string | null; body: string | null; sortOrder: number; access: 'PUBLIC' | 'STAY'; locked: boolean }[];
}

const RULE_KIND: Record<string, RuleKind | undefined> = { CHECK_IN: 'check_in', CHECK_OUT: 'check_out', HOUSE_RULES: 'general', PARKING: 'parking' };

const AMENITY_ICONS: [RegExp, string][] = [
  [/wi-?fi|internet/i, 'wifi'], [/aire|a\/c|climatiz/i, 'snowflake'], [/cocina|kitchen/i, 'cooking-pot'], [/cama|bed/i, 'bed-double'],
  [/tv|tele/i, 'tv'], [/estacion|parking|cochera|garage/i, 'car'], [/café|cafe|coffee/i, 'coffee'], [/lavarropa|washer|lavander/i, 'washing-machine'],
  [/toalla|baño|bath/i, 'bath'], [/trabaj|escritorio|desk|work/i, 'laptop'], [/calefac|heat/i, 'flame'], [/balc|terraza|patio/i, 'sun'],
];

/** Lita guide bodies are "markdown-lite": keep the text, drop the markup. */
export function plainText(body: string | null | undefined) {
  return (body ?? '').replace(/[*_`#>]+/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
}

function remoteImage(url: string, i: number, propertyName: string): ImageAsset {
  // Lita stores plain URLs today: no dimensions, no alt text (see the CMS proposal in the docs).
  return { id: `lita-${i}`, status: 'confirmed', sources: [{ url, width: 1600 }], width: 1600, height: 1067, alt: `${propertyName} — foto ${i + 1}` };
}

export function mapLegacy(data: LitaPublicProperty): PublicSite {
  const p = data.property;
  const own = josefaContent; // brand copy and booking rules owned by the website
  const entries = data.entries.filter((e) => e.access === 'PUBLIC' && !e.locked);
  const photos = [p.coverImageUrl, ...p.photos].filter((u, i, all): u is string => Boolean(u) && all.indexOf(u) === i);
  const images = photos.map((u, i) => remoteImage(u, i, p.name));

  const rules: PropertyRule[] = entries
    .filter((e) => RULE_KIND[e.kind])
    .map((e) => ({ id: e.slug, kind: RULE_KIND[e.kind]!, title: e.title, body: plainText(e.body) || plainText(e.summary), status: 'confirmed' }));
  if (!rules.some((r) => r.kind === 'check_in')) rules.unshift({ id: 'check-in', kind: 'check_in', title: 'Check-in', body: `Desde las ${p.checkInTime}.`, status: 'confirmed' });
  if (!rules.some((r) => r.kind === 'check_out')) rules.splice(1, 0, { id: 'check-out', kind: 'check_out', title: 'Check-out', body: `Hasta las ${p.checkOutTime}.`, status: 'confirmed' });

  const recommendations: Recommendation[] = entries
    .filter((e) => e.kind === 'RECOMMENDATION')
    .map((e) => ({ id: e.slug, name: e.title, category: 'Recomendación', description: plainText(e.summary) || plainText(e.body), status: 'confirmed' }));

  const faq: FaqItem[] = entries.filter((e) => e.kind === 'FAQ').map((e) => ({ id: e.slug, question: e.title, answer: plainText(e.body), status: 'confirmed' }));

  const amenities: Amenity[] = p.amenities.map((label, i) => ({
    id: `amenity-${i}`, label, status: 'confirmed', icon: AMENITY_ICONS.find(([re]) => re.test(label))?.[1] ?? 'check',
  }));

  const gallery: GalleryImage[] = images.map((image, i) => ({ image, sortOrder: i }));
  const hasCoordinates = p.latitude != null && p.longitude != null;

  return {
    ...own,
    property: {
      name: own.property.name,
      slug: p.slug,
      tagline: p.tagline || own.property.tagline,
      description: p.description || own.property.description,
      propertyType: p.propertyType,
      capacity: { status: 'confirmed', guests: p.capacity, bedrooms: p.bedrooms, bathrooms: p.bathrooms },
      checkInTime: { status: 'confirmed', value: p.checkInTime },
      checkOutTime: { status: 'confirmed', value: p.checkOutTime },
    },
    hero: { ...own.hero, image: images[0], mobileImage: undefined },
    intro: { ...own.intro, image: images[1] },
    experience: { ...own.experience, moments: own.experience.moments.map((m, i) => ({ ...m, image: images[i + 2] })) },
    gallery,
    amenities,
    services: [], // not public in Lita yet: services are only visible to guests with a stay
    rules,
    location: {
      status: p.city ? 'confirmed' : 'placeholder',
      area: [p.city, p.region].filter(Boolean).join(', ') || own.location.area,
      city: p.city ?? undefined, region: p.region ?? undefined, country: p.country ?? undefined,
      coordinates: hasCoordinates ? { lat: p.latitude!, lng: p.longitude! } : undefined,
      description: own.location.description,
    },
    recommendations,
    faq: [...own.faq.filter((f) => f.status === 'confirmed'), ...faq],
    bookingChannels: own.bookingChannels.filter((c) => c.kind === 'direct'), // listing URLs are not in Lita yet
    booking: { ...own.booking, maxGuests: p.capacity },
  };
}
