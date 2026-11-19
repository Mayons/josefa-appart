/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { josefaContent } from './src/content/josefa';
import { visibleSite } from './src/lib/visibility';
import { buildJsonLd, buildMeta, renderHeadTags, renderRobots, renderSitemap } from './src/lib/seo';

/**
 * Build-time SEO: title, description, canonical, Open Graph, JSON-LD and the hero preload are
 * written into index.html so crawlers and link previews see them without running JavaScript.
 * robots.txt and sitemap.xml are generated too. A preview build (placeholders on, or no domain)
 * is marked noindex.
 */
function seoPlugin(env: Record<string, string>, production: boolean): Plugin {
  const siteUrl = (env.VITE_SITE_URL ?? '').replace(/\/$/, '');
  const showPlaceholders = env.VITE_SHOW_PLACEHOLDERS === 'true' || (env.VITE_SHOW_PLACEHOLDERS !== 'false' && !production);
  const site = visibleSite(josefaContent, showPlaceholders);
  const indexable = Boolean(siteUrl) && !showPlaceholders;

  const preload = () => {
    const tag = (img: typeof site.hero.image, media: string) =>
      img ? `<link rel="preload" as="image" fetchpriority="high" media="${media}" imagesrcset="${img.sources.map((s) => `${s.url} ${s.width}w`).join(', ')}" imagesizes="100vw" />` : '';
    const mobile = site.hero.mobileImage ?? site.hero.image;
    return [tag(mobile, '(max-width: 720px)'), tag(site.hero.image, '(min-width: 721px)')].filter(Boolean).join('\n    ');
  };

  return {
    name: 'josefa-seo',
    transformIndexHtml(html) {
      const head = [
        renderHeadTags(buildMeta(site, siteUrl, showPlaceholders), buildJsonLd(site, siteUrl)),
        indexable ? '' : '<meta name="robots" content="noindex, nofollow" />',
        preload(),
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
