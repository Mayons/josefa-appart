import type { SeoMeta } from './seo';

/**
 * Keep <head> in line with content loaded at runtime (from Lita). Crawlers that run JavaScript see
 * the host's values; link-preview bots read the build-time tags (see vite.config.ts). Browser-only.
 */
export function applyHeadMeta(doc: Document, meta: SeoMeta, noindex: boolean) {
  doc.title = meta.title;
  const set = (attr: 'name' | 'property', key: string, value?: string) => {
    let el = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!value) return el?.remove();
    if (!el) {
      el = doc.createElement('meta');
      el.setAttribute(attr, key);
      doc.head.appendChild(el);
    }
    el.content = value;
  };
  set('name', 'description', meta.description);
  set('property', 'og:title', meta.title);
  set('property', 'og:description', meta.description);
  set('property', 'og:image', meta.image);
  set('property', 'og:image:alt', meta.imageAlt);
  set('name', 'twitter:title', meta.title);
  set('name', 'twitter:description', meta.description);
  if (noindex) set('name', 'robots', 'noindex, nofollow');
}
