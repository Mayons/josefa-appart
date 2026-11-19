import { config } from '../../config/env';
import { createLitaProvider } from './lita-provider';
import { createMockProvider } from './mock-provider';
import type { PropertyApi } from './types';

export { describeError, PropertyApiError } from './types';
export type { PropertyApi } from './types';

/** `?preview=<token>`: a draft preview link generated in Lita (Sitio web → Vista previa). */
function previewToken() {
  if (typeof window === 'undefined') return undefined;
  return new URLSearchParams(window.location.search).get('preview') || undefined;
}

/** Selected by VITE_PROPERTY_API. Falls back to mock (with a console warning) if Lita isn't configured. */
function createPropertyApi(): PropertyApi {
  if (config.propertyApi === 'lita') {
    if (config.litaApiUrl) return createLitaProvider({ baseUrl: config.litaApiUrl, slug: config.propertySlug, previewToken: previewToken() });
    console.warn('[josefa] VITE_PROPERTY_API=lita but VITE_LITA_API_URL is empty: using mock data.');
  }
  return createMockProvider();
}

export const propertyApi = createPropertyApi();
