/** Typed runtime configuration. Everything is public (bundled into the site): never put secrets here. */

const env = import.meta.env;

function flag(value: string | undefined, fallback: boolean) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

export const config = {
  /** Canonical origin, without trailing slash. Empty until the final domain exists. */
  siteUrl: (env.VITE_SITE_URL ?? '').replace(/\/$/, ''),
  propertyApi: (env.VITE_PROPERTY_API === 'lita' ? 'lita' : 'mock') as 'mock' | 'lita',
  litaApiUrl: (env.VITE_LITA_API_URL ?? '').replace(/\/$/, ''),
  propertySlug: env.VITE_PROPERTY_SLUG || 'josefa',
  /** Digits only, international format. Empty = no WhatsApp CTA. */
  whatsappNumber: (env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, ''),
  showPlaceholders: flag(env.VITE_SHOW_PLACEHOLDERS, env.DEV),
};

export type AppConfig = typeof config;
