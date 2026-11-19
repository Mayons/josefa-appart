import { RefreshCw } from 'lucide-react';
import { BookingSection } from './booking/BookingSection';
import { config } from './config/env';
import { showCapacity, showLocation } from './lib/visibility';
import { propertyApi, type PropertyApi } from './services/property-api';
import { Amenities } from './sections/Amenities';
import { Experience } from './sections/Experience';
import { Faq } from './sections/Faq';
import { Footer } from './sections/Footer';
import { Gallery } from './sections/Gallery';
import { Header, NAV } from './sections/Header';
import { Hero } from './sections/Hero';
import { Intro } from './sections/Intro';
import { Location } from './sections/Location';
import { Rules } from './sections/Rules';
import { Services } from './sections/Services';
import { WhatsAppBand, WhatsAppFloat } from './sections/WhatsApp';
import { useSiteLoader } from './state/site';

function PreviewBanner({ source }: { source: PropertyApi['name'] }) {
  return (
    <p className="preview-banner">
      Vista previa: el contenido marcado «Por confirmar» y las fotos son de ejemplo. Datos: {source === 'mock' ? 'locales (simulados)' : 'Lita House Keeping'}.
    </p>
  );
}

export default function App({ api = propertyApi, showPlaceholders = config.showPlaceholders }: { api?: PropertyApi; showPlaceholders?: boolean }) {
  const state = useSiteLoader(api, showPlaceholders);

  if (state.status === 'loading') {
    return (
      <div className="app-loading" aria-busy="true" aria-live="polite">
        <span className="sr-only">Cargando Josefa Appart…</span>
        <div className="skeleton app-loading__hero" />
        <div className="container app-loading__lines">
          <div className="skeleton" style={{ height: 18, width: '30%' }} />
          <div className="skeleton" style={{ height: 44, width: '70%' }} />
          <div className="skeleton" style={{ height: 18, width: '55%' }} />
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <main className="app-error" role="alert">
        <h1>No pudimos cargar el sitio</h1>
        <p>Revisá tu conexión e intentá de nuevo.</p>
        <button type="button" className="btn btn--primary" onClick={state.retry}>
          <RefreshCw size={16} aria-hidden="true" /> Reintentar
        </button>
      </main>
    );
  }

  const { site } = state;
  const hasLocation = showLocation(site, showPlaceholders);
  const rendered: Record<string, boolean> = {
    '#alojamiento': true,
    '#galeria': site.gallery.length > 0,
    '#servicios': site.services.length > 0,
    '#ubicacion': hasLocation,
    '#preguntas': site.faq.length > 0,
  };
  const nav = NAV.filter((n) => rendered[n.href]);
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Header name={site.property.name} nav={nav} banner={showPlaceholders ? <PreviewBanner source={api.name} /> : undefined} />
      <main id="contenido">
        <Hero site={site} showCapacity={showCapacity(site, showPlaceholders)} />
        <Intro site={site} />
        <Gallery images={site.gallery} />
        <Amenities amenities={site.amenities} />
        <Experience experience={site.experience} />
        <Services services={site.services} />
        {hasLocation && <Location location={site.location} recommendations={site.recommendations} />}
        <Rules rules={site.rules} />
        <Faq items={site.faq} />
        <BookingSection site={site} api={api} />
        <WhatsAppBand message={site.contact.whatsappMessage} preview={showPlaceholders} />
      </main>
      <Footer site={site} nav={nav} />
      <WhatsAppFloat message={site.contact.whatsappMessage} />
    </>
  );
}
