import { RefreshCw } from 'lucide-react';
import { useEffect } from 'react';
import { BookingSection } from './booking/BookingSection';
import { config } from './config/env';
import { applyHeadMeta } from './lib/head';
import { buildMeta } from './lib/seo';
import { sectionOn, showBooking, showCapacity, showLocation } from './lib/visibility';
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
import { Reviews } from './sections/Reviews';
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

/** Draft opened from Lita's "Vista previa": never what visitors see until it's published. */
function DraftBanner() {
  return <p className="preview-banner">Vista previa del borrador: estos cambios todavía no están publicados.</p>;
}

export default function App({ api = propertyApi, showPlaceholders = config.showPlaceholders }: { api?: PropertyApi; showPlaceholders?: boolean }) {
  const state = useSiteLoader(api, showPlaceholders);
  const site = state.status === 'ready' ? state.site : null;

  // Content from Lita can change without a rebuild: keep the title and meta tags current.
  useEffect(() => {
    if (site && api.name === 'lita') applyHeadMeta(document, buildMeta(site, config.siteUrl, showPlaceholders), Boolean(site.meta?.preview));
  }, [site, api.name, showPlaceholders]);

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

  const { site: ready } = state;
  const hasLocation = showLocation(ready, showPlaceholders);
  const hasBooking = showBooking(ready);
  const draft = Boolean(ready.meta?.preview);
  const rendered: Record<string, boolean> = {
    '#alojamiento': true,
    '#galeria': ready.gallery.length > 0,
    '#resenas': (ready.reviews?.count ?? 0) > 0,
    '#servicios': ready.services.length > 0,
    '#ubicacion': hasLocation,
    '#preguntas': ready.faq.length > 0,
  };
  const nav = NAV.filter((n) => rendered[n.href]);
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Header name={ready.property.name} nav={nav} banner={draft ? <DraftBanner /> : showPlaceholders ? <PreviewBanner source={api.name} /> : undefined} />
      <main id="contenido">
        <Hero site={ready} showCapacity={showCapacity(ready, showPlaceholders)} />
        <Intro site={ready} />
        <Gallery images={ready.gallery} />
        <Amenities amenities={ready.amenities} />
        {ready.experience.moments.length > 0 && <Experience experience={ready.experience} />}
        <Reviews reviews={ready.reviews} />
        <Services services={ready.services} />
        {hasLocation && <Location location={ready.location} recommendations={ready.recommendations} />}
        <Rules rules={ready.rules} />
        <Faq items={ready.faq} />
        {hasBooking && <BookingSection site={ready} api={api} />}
        {sectionOn(ready, 'whatsapp') && <WhatsAppBand message={ready.contact.whatsappMessage} number={ready.contact.whatsappNumber} preview={showPlaceholders} />}
      </main>
      <Footer site={ready} nav={nav} />
      <WhatsAppFloat message={ready.contact.whatsappMessage} number={ready.contact.whatsappNumber} />
    </>
  );
}
