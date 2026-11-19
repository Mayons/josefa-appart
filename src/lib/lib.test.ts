import { josefaContent } from '../content/josefa';
import { addDays, nightsBetween, validateStay } from './dates';
import { priceLabel } from './pricing';
import { buildJsonLd, buildMeta, renderRobots, truncate } from './seo';
import { visibleSite } from './visibility';

const rules = { maxGuests: 4, minNights: 2, maxNights: 30, maxMonthsAhead: 12 };
const TODAY = '2026-11-20';

describe('dates', () => {
  it('counts nights between calendar dates (no timezone drift)', () => {
    expect(nightsBetween('2026-11-20', '2026-11-23')).toBe(3);
    expect(nightsBetween('2027-03-27', '2027-03-30')).toBe(3); // across DST changes elsewhere
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('validates a stay against the booking rules', () => {
    expect(validateStay({ checkIn: '2026-11-21', checkOut: '2026-11-24', guests: 2 }, rules, TODAY)).toEqual([]);
    const msgs = (q: object) => validateStay(q, rules, TODAY).map((e) => `${e.field}:${e.message}`);
    expect(msgs({ checkIn: '2026-11-19', checkOut: '2026-11-22', guests: 2 })[0]).toMatch(/^checkIn:.*pasado/);
    expect(msgs({ checkIn: '2026-11-21', checkOut: '2026-11-21', guests: 2 })[0]).toMatch(/^checkOut:.*posterior/);
    expect(msgs({ checkIn: '2026-11-21', checkOut: '2026-11-22', guests: 2 })[0]).toMatch(/mínima es de 2 noches/);
    expect(msgs({ checkIn: '2026-11-21', checkOut: '2027-01-21', guests: 2 })[0]).toMatch(/WhatsApp/);
    expect(msgs({ checkIn: '2026-11-21', checkOut: '2026-11-24', guests: 5 })[0]).toMatch(/^guests:.*hasta 4/);
    expect(msgs({ checkIn: '2028-01-01', checkOut: '2028-01-04', guests: 2 })[0]).toMatch(/12 meses/);
    expect(msgs({})).toHaveLength(3);
  });
});

describe('visibility', () => {
  it('previews show placeholders; production shows only confirmed content', () => {
    const preview = visibleSite(josefaContent, true);
    expect(preview.amenities.length).toBe(josefaContent.amenities.length);
    expect(preview.gallery.length).toBe(josefaContent.gallery.length);

    const prod = visibleSite(josefaContent, false);
    expect(prod.amenities).toEqual([]);
    expect(prod.gallery).toEqual([]);
    expect(prod.hero.image).toBeUndefined();
    expect(prod.rules).toEqual([]);
    expect(prod.property.checkInTime).toBeUndefined();
    expect(prod.faq.every((f) => f.status === 'confirmed')).toBe(true);
    expect(prod.bookingChannels.map((c) => c.kind)).toEqual(['direct']);
  });

  it('never shows services that are not published for the website', () => {
    expect(josefaContent.services.some((s) => !s.publicOnWebsite)).toBe(true);
    expect(visibleSite(josefaContent, true).services.every((s) => s.publicOnWebsite)).toBe(true);
  });

  it('orders the gallery by sortOrder', () => {
    const shuffled = { ...josefaContent, gallery: [...josefaContent.gallery].reverse() };
    const orders = visibleSite(shuffled, true).gallery.map((g) => g.sortOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});

describe('pricing', () => {
  it('labels prices without inventing amounts', () => {
    expect(priceLabel({ pricingType: 'FREE', currency: 'ARS' })).toBe('Sin cargo');
    expect(priceLabel({ pricingType: 'FIXED', currency: 'ARS' })).toBe('Consultar');
    expect(priceLabel({ pricingType: 'ON_REQUEST', price: 10, currency: 'ARS' })).toBe('Consultar');
    expect(priceLabel({ pricingType: 'PER_NIGHT', price: 25000, currency: 'ARS' })).toMatch(/25\.000 por noche/);
    expect(priceLabel({ pricingType: 'PER_UNIT', price: 5000, currency: 'ARS', unitLabel: 'persona' })).toMatch(/por persona/);
  });
});

describe('seo', () => {
  it('structured data only includes confirmed facts', () => {
    const json = JSON.stringify(buildJsonLd(visibleSite(josefaContent, true), 'https://example.test'));
    expect(json).not.toContain('checkinTime');
    expect(json).not.toContain('amenityFeature');
    expect(json).not.toContain('Ubicación por confirmar');
    expect(json).toContain('FAQPage');
    expect(json).not.toContain('¿Están incluidas la ropa de cama'); // placeholder FAQ
  });

  it('builds canonical/OG only when a domain is configured', () => {
    expect(buildMeta(josefaContent, '', true).canonical).toBeUndefined();
    const meta = buildMeta(josefaContent, 'https://example.test', true);
    expect(meta.canonical).toBe('https://example.test/');
    expect(meta.image).toBe('https://example.test/images/placeholder/living-window-1600.webp');
    expect(buildMeta(josefaContent, 'https://example.test', false).image).toBeUndefined();
    expect(meta.description.length).toBeLessThanOrEqual(160);
  });

  it('blocks indexing of previews and truncates at word boundaries', () => {
    expect(renderRobots('', false)).toContain('Disallow: /');
    expect(renderRobots('https://example.test', true)).toContain('Sitemap: https://example.test/sitemap.xml');
    expect(truncate('uno dos tres cuatro', 12)).toBe('uno dos…');
  });
});
