import type { PublicSite } from '../domain/types';

/**
 * SEO derived from site content. Pure (no browser or Vite globals) so the build can inject it into
 * index.html for crawlers that don't run JavaScript, and the app can reuse it at runtime.
 * Only confirmed facts go into structured data.
 */

export interface SeoMeta {
  title: string;
  description: string;
  canonical?: string;
  image?: string;
  imageAlt?: string;
  locale: string;
}

/** Cut at a word boundary so snippets never end mid-word. */
export function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.;:]+$/, '')}…`;
}

const absolute =(siteUrl: string, path?: string) => (path && siteUrl && path.startsWith('/') ? `${siteUrl}${path}` : path);

export function buildMeta(site: PublicSite, siteUrl: string, showPlaceholders: boolean): SeoMeta {
  const usable = (img?: PublicSite['hero']['image']) => (img && (showPlaceholders || img.status === 'confirmed') ? img : undefined);
  // Values set by the host in Lita win; otherwise they're derived from the content.
  const hero = usable(site.seo?.image) ?? usable(site.hero.image);
  const largest = hero?.sources[hero.sources.length - 1];
  return {
    title: site.seo?.title || `${site.property.name} · ${site.property.tagline}`,
    description: site.seo?.description || truncate(`${site.property.description} Reservá directo con los anfitriones o por Airbnb y Booking.com.`, 160),
    canonical: siteUrl ? `${siteUrl}/` : undefined,
    image: largest ? absolute(siteUrl, largest.url) : undefined,
    imageAlt: hero?.alt,
    locale: 'es_AR',
  };
}

export function buildJsonLd(site: PublicSite, siteUrl: string): object[] {
  const p = site.property;
  const confirmedImages = site.gallery.filter((g) => g.image.status === 'confirmed').map((g) => absolute(siteUrl, g.image.sources.at(-1)!.url));
  const lodging: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: p.name,
    description: p.description,
    ...(siteUrl ? { url: `${siteUrl}/` } : {}),
    ...(confirmedImages.length ? { image: confirmedImages } : {}),
    ...(p.checkInTime?.status === 'confirmed' ? { checkinTime: p.checkInTime.value } : {}),
    ...(p.checkOutTime?.status === 'confirmed' ? { checkoutTime: p.checkOutTime.value } : {}),
    ...(site.amenities.some((a) => a.status === 'confirmed')
      ? { amenityFeature: site.amenities.filter((a) => a.status === 'confirmed').map((a) => ({ '@type': 'LocationFeatureSpecification', name: a.label, value: true })) }
      : {}),
  };
  if (site.location.status === 'confirmed' && site.location.city) {
    lodging.address = { '@type': 'PostalAddress', addressLocality: site.location.city, addressRegion: site.location.region, addressCountry: site.location.country };
  }
  const faq = site.faq.filter((f) => f.status === 'confirmed');
  return [
    lodging,
    ...(faq.length
      ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) }]
      : []),
  ];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** <head> tags for index.html (title, description, canonical, Open Graph, Twitter, JSON-LD). */
export function renderHeadTags(meta: SeoMeta, jsonLd: object[]): string {
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    meta.canonical && `<link rel="canonical" href="${esc(meta.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="${meta.locale}" />`,
    `<meta property="og:site_name" content="Josefa Appart" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    meta.canonical && `<meta property="og:url" content="${esc(meta.canonical)}" />`,
    meta.image && `<meta property="og:image" content="${esc(meta.image)}" />`,
    meta.imageAlt && `<meta property="og:image:alt" content="${esc(meta.imageAlt)}" />`,
    `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    ...jsonLd.map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`),
  ];
  return tags.filter(Boolean).join('\n    ');
}

export function renderRobots(siteUrl: string, indexable: boolean) {
  if (!indexable) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`;
}

/** Single-page site today; add routes here as pages are added. */
export function renderSitemap(siteUrl: string, paths: string[] = ['/']) {
  const today = new Date().toISOString().slice(0, 10);
  const urls = paths.map((p) => `  <url><loc>${siteUrl}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

