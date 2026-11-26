import type { PublicSite } from '../domain/types';
import { whatsappLink } from '../lib/whatsapp';
import { Wordmark, type NavItem } from './Header';
import './footer.css';

/** Producto sobre el que corre el sitio y proveedor del software (no dependen del cliente). */
const PRODUCT_NAME = 'Lita House Keeping';
const PLATFORM_NAME = 'Lita Cloud';

export function Footer({ site, nav }: { site: PublicSite; nav: NavItem[] }) {
  const year = new Date().getFullYear();
  const wa = whatsappLink(site.contact.whatsappMessage, site.contact.whatsappNumber);
  const external = site.bookingChannels.filter((c) => c.kind !== 'direct' && c.url);
  return (
    <footer className="site-footer on-dark">
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <Wordmark name={site.property.name} />
          <p>{site.property.tagline}.</p>
        </div>
        <nav aria-label="Secciones">
          <h2 className="site-footer__title">Explorar</h2>
          <ul>
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="site-footer__title">Reservas</h2>
          <ul>
            {site.booking.directRequests !== false && (
              <li>
                <a href="#reservar">Reserva directa</a>
              </li>
            )}
            {external.map((c) => (
              <li key={c.kind}>
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  {c.label}
                </a>
              </li>
            ))}
            {wa && (
              <li>
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="container site-footer__base">
        {/* El copyright del contenido es del cliente; la leyenda de plataforma es igual en todos los sitios. */}
        <p>
          © {year} {site.property.name}. Todos los derechos reservados.
        </p>
        <div className="site-footer__platform">
          <p>
            Powered by <strong>{PRODUCT_NAME}</strong>
          </p>
          <p>
            Desarrollado por <strong>{PLATFORM_NAME}</strong>
          </p>
        </div>
      </div>
    </footer>
  );
}
