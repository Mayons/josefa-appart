/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { josefaContent } from './src/content/josefa';
import type { PublicSite } from './src/domain/types';
import { visibleSite } from './src/lib/visibility';
import { buildJsonLd, buildMeta, renderHeadTags, renderRobots, renderSitemap } from './src/lib/seo';

/**
 * Build-time SEO: title, description, canonical, Open Graph, JSON-LD and the hero preload are
 * written into index.html so crawlers and link previews see them without running JavaScript.
 * robots.txt and sitemap.xml are generated too. A preview build (placeholders on, or no domain)
 * is marked noindex.
 *
 * With VITE_PROPERTY_API=lita the tags come from the content published in Lita at build time
 * (falls back to local content if Lita can't be reached). Rebuild after changing SEO, the hero or
 * the name in Lita so link previews (WhatsApp, Facebook) pick it up; the page itself is always live.
 */
async function loadSite(env: Record<string, string>): Promise<PublicSite> {
  const base = (env.VITE_LITA_API_URL ?? '').replace(/\/$/, '');
  if (env.VITE_PROPERTY_API !== 'lita' || !base) return josefaContent;
  const url = `${base}/public/properties/${encodeURIComponent(env.VITE_PROPERTY_SLUG || 'josefa')}/site`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as PublicSite;
  } catch (e) {
    console.warn(`[josefa-seo] Could not load ${url} (${(e as Error).message}): using local content for SEO tags.`);
    return josefaContent;
  }
}

function seoPlugin(env: Record<string, string>, production: boolean): Plugin {
  const siteUrl = (env.VITE_SITE_URL ?? '').replace(/\/$/, '');
  const showPlaceholders = env.VITE_SHOW_PLACEHOLDERS === 'true' || (env.VITE_SHOW_PLACEHOLDERS !== 'false' && !production);
  const indexable = Boolean(siteUrl) && !showPlaceholders;
  let loaded: Promise<PublicSite> | null = null;
  const getSite = async () => visibleSite(await (loaded ??= loadSite(env)), showPlaceholders);

  const preload = (site: PublicSite) => {
    const tag = (img: typeof site.hero.image, media: string) =>
      img ? `<link rel="preload" as="image" fetchpriority="high" media="${media}" imagesrcset="${img.sources.map((s) => `${s.url} ${s.width}w`).join(', ')}" imagesizes="100vw" />` : '';
    const mobile = site.hero.mobileImage ?? site.hero.image;
    return [tag(mobile, '(max-width: 720px)'), tag(site.hero.image, '(min-width: 721px)')].filter(Boolean).join('\n    ');
  };

  return {
    name: 'josefa-seo',
    async transformIndexHtml(html) {
      const site = await getSite();
      const head = [
        renderHeadTags(buildMeta(site, siteUrl, showPlaceholders), buildJsonLd(site, siteUrl)),
        indexable ? '' : '<meta name="robots" content="noindex, nofollow" />',
        preload(site),
      ].filter(Boolean).join('\n    ');
      return html.replace('<!-- seo -->', head);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: renderRobots(siteUrl, indexable) });
      if (indexable) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(siteUrl) });
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), seoPlugin(env, command === 'build' && mode === 'production')],
    server: { port: 5190 },
    preview: { port: 4190 },
    test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test-setup.ts'] },
  };
});
