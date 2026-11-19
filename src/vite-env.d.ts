/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SITE_URL?: string;
  readonly VITE_PROPERTY_API?: string;
  readonly VITE_LITA_API_URL?: string;
  readonly VITE_PROPERTY_SLUG?: string;
  readonly VITE_WHATSAPP_NUMBER?: string;
  readonly VITE_SHOW_PLACEHOLDERS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
