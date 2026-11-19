import { createLitaProvider, mapLegacy, plainText, type LitaPublicProperty } from './lita-provider';
import { createMockProvider } from './mock-provider';
import { PropertyApiError } from './types';

const TODAY = '2026-11-20';

describe('mock provider', () => {
  const api = createMockProvider({ latencyMs: 0, today: () => TODAY });

  it('reports simulated bookings as unavailable and free dates as available', async () => {
    await expect(api.checkAvailability({ checkIn: '2026-11-21', checkOut: '2026-11-24', guests: 2 })).resolves.toMatchObject({ status: 'available', nights: 3 });
    await expect(api.checkAvailability({ checkIn: '2026-11-27', checkOut: '2026-11-29', guests: 2 })).resolves.toMatchObject({ status: 'unavailable', reason: 'booked' });
    // Same-day turnover: leaving the day a booking starts is fine.
    await expect(api.checkAvailability({ checkIn: '2026-11-24', checkOut: '2026-11-26', guests: 2 })).resolves.toMatchObject({ status: 'available' });
  });

  it('booking requests are always pending, never confirmed', async () => {
    const r = await api.createBookingRequest({ checkIn: '2026-11-21', checkOut: '2026-11-24', guests: 2, name: 'Ana', email: 'ana@example.com', consent: true });
    expect(r.status).toBe('pending');
    expect(r.reference).toMatch(/^DEMO-/);
  });

  it('rejects invalid input with a validation error', async () => {
    await expect(api.checkAvailability({ checkIn: '2026-11-21', checkOut: '2026-11-20', guests: 2 })).rejects.toMatchObject({ code: 'validation' });
  });
});

const legacy: LitaPublicProperty = {
  property: {
    name: 'Josefa', slug: 'josefa', tagline: null, description: 'Depto cálido.', propertyType: 'APARTMENT',
    city: 'Córdoba', region: 'Córdoba', country: 'AR', addressLine: 'Calle 123', latitude: -31.4, longitude: -64.18,
    capacity: 3, bedrooms: 1, bathrooms: 1, checkInTime: '14:00', checkOutTime: '10:00',
    coverImageUrl: 'https://cdn.test/cover.jpg', photos: ['https://cdn.test/cover.jpg', 'https://cdn.test/2.jpg'], amenities: ['Wi-Fi', 'Lavarropas', 'Algo raro'],
    host: { name: 'Bren', phone: null, whatsapp: '+5493510000000', email: null },
  },
  entries: [
    { id: '1', kind: 'HOUSE_RULES', slug: 'normas', title: 'Normas', summary: null, body: '**No fumar** adentro.', sortOrder: 1, access: 'PUBLIC', locked: false },
    { id: '2', kind: 'WIFI', slug: 'wifi', title: 'Wi-Fi', summary: null, body: null, sortOrder: 2, access: 'STAY', locked: true },
    { id: '3', kind: 'RECOMMENDATION', slug: 'cafe', title: 'Café Lola', summary: 'El mejor flat white', body: 'x', sortOrder: 3, access: 'PUBLIC', locked: false },
    { id: '4', kind: 'FAQ', slug: 'late', title: '¿Late check-out?', summary: null, body: 'Consultanos.', sortOrder: 4, access: 'PUBLIC', locked: false },
  ],
};

describe('lita provider', () => {
  it('maps the existing public endpoint: facts confirmed, stay-only content excluded', () => {
    const site = mapLegacy(legacy);
    expect(site.property.capacity).toMatchObject({ status: 'confirmed', guests: 3 });
    expect(site.booking.maxGuests).toBe(3);
    expect(site.gallery.map((g) => g.image.sources[0].url)).toEqual(['https://cdn.test/cover.jpg', 'https://cdn.test/2.jpg']);
    expect(site.rules.map((r) => r.kind)).toEqual(['check_in', 'check_out', 'general']);
    expect(site.rules[0].body).toContain('14:00');
    expect(site.rules[2].body).toBe('No fumar adentro.');
    expect(site.recommendations[0]).toMatchObject({ name: 'Café Lola', status: 'confirmed' });
    expect(site.faq.some((f) => f.question === '¿Late check-out?')).toBe(true);
    expect(site.amenities.map((a) => a.icon)).toEqual(['wifi', 'washing-machine', 'check']);
    expect(site.location).toMatchObject({ status: 'confirmed', area: 'Córdoba, Córdoba', coordinates: { lat: -31.4, lng: -64.18 } });
    expect(site.services).toEqual([]);
    expect(JSON.stringify(site)).not.toContain('Calle 123'); // exact address is not shown publicly
    expect(JSON.stringify(site)).not.toMatch(/wifi.*password/i);
  });

  it('prefers the dedicated /site endpoint and falls back to the legacy one', async () => {
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      if (url.endsWith('/site')) return new Response('', { status: 404 });
      return new Response(JSON.stringify(legacy), { status: 200 });
    }) as typeof fetch;
    const api = createLitaProvider({ baseUrl: 'https://lita.test/api', slug: 'josefa', fetchImpl });
    const site = await api.getSite();
    expect(calls).toEqual(['https://lita.test/api/public/properties/josefa/site', 'https://lita.test/api/public/properties/josefa']);
    expect(site.property.capacity.guests).toBe(3);
  });

  it('booking endpoints that do not exist yet surface as not_supported', async () => {
    const fetchImpl = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
    const api = createLitaProvider({ baseUrl: 'https://lita.test/api', slug: 'josefa', fetchImpl });
    const err = await api.checkAvailability({ checkIn: '2026-11-21', checkOut: '2026-11-24', guests: 2 }).catch((e) => e);
    expect(err).toBeInstanceOf(PropertyApiError);
    expect(err.code).toBe('not_supported');
  });

  it('maps network failures and rate limits', async () => {
    const down = createLitaProvider({ baseUrl: 'x', slug: 'j', fetchImpl: (async () => { throw new TypeError('fail'); }) as unknown as typeof fetch });
    await expect(down.getSite()).rejects.toMatchObject({ code: 'network' });
    const busy = createLitaProvider({ baseUrl: 'x', slug: 'j', fetchImpl: (async () => new Response('', { status: 429 })) as unknown as typeof fetch });
    await expect(busy.createBookingRequest({ checkIn: 'a', checkOut: 'b', guests: 1, name: 'n', email: 'e', consent: true })).rejects.toMatchObject({ code: 'rate_limited' });
  });

  it('strips markdown-lite from guide bodies', () => {
    expect(plainText('## Hola\n**Llaves** en [portería](https://x)')).toBe('Hola\nLlaves en portería');
  });
});

describe('lita provider: CMS integration', () => {
  const site = { ...mapLegacy(legacy), meta: { preview: true, publishedAt: null } };

  it('requests the draft with a preview token and never falls back to other content', async () => {
    const calls: string[] = [];
    const ok = createLitaProvider({ baseUrl: 'https://lita.test/api', slug: 'josefa', previewToken: '123.sig', fetchImpl: (async (url: string) => { calls.push(url); return new Response(JSON.stringify(site)); }) as typeof fetch });
    await expect(ok.getSite()).resolves.toMatchObject({ meta: { preview: true } });
    expect(calls).toEqual(['https://lita.test/api/public/properties/josefa/site?preview=123.sig']);

    calls.length = 0;
    const expired = createLitaProvider({ baseUrl: 'https://lita.test/api', slug: 'josefa', previewToken: 'old', fetchImpl: (async (url: string) => { calls.push(url); return new Response('', { status: 404 }); }) as typeof fetch });
    await expect(expired.getSite()).rejects.toBeInstanceOf(PropertyApiError);
    expect(calls).toHaveLength(1);
  });

  it('sends the Idempotency-Key header and surfaces 422 messages', async () => {
    let headers: Headers | undefined;
    const api = createLitaProvider({
      baseUrl: 'https://lita.test/api', slug: 'josefa',
      fetchImpl: (async (_url: string, init?: RequestInit) => {
        headers = new Headers(init?.headers);
        return new Response(JSON.stringify({ message: 'Esas fechas ya no están disponibles.' }), { status: 422 });
      }) as typeof fetch,
    });
    const err = await api.createBookingRequest({ checkIn: '2026-12-01', checkOut: '2026-12-04', guests: 2, name: 'Ana', email: 'a@b.co', consent: true }, { idempotencyKey: 'abc-123-key' }).catch((e) => e);
    expect(headers?.get('Idempotency-Key')).toBe('abc-123-key');
    expect(headers?.get('Content-Type')).toBe('application/json');
    expect(err).toMatchObject({ code: 'validation', message: 'Esas fechas ya no están disponibles.' });
  });
});
