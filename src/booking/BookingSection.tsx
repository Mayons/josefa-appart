import { ArrowUpRight, Link2Off } from 'lucide-react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import type { BookingChannel, PublicSite } from '../domain/types';
import type { PropertyApi } from '../services/property-api';
import { BookingPanel } from './BookingPanel';
import './booking.css';

function ChannelOption({ channel, index }: { channel: BookingChannel; index: number }) {
  const number = String(index + 1).padStart(2, '0');
  const content = (
    <>
      <span className="channel__number" aria-hidden="true">{number}</span>
      <span className="channel__body">
        <span className="channel__label">
          {channel.label} <PlaceholderTag status={channel.status} />
        </span>
        <span className="channel__desc">{channel.description}</span>
      </span>
    </>
  );

  if (channel.kind === 'direct') {
    return (
      <a className="channel channel--direct" href="#solicitud">
        {content}
        <span className="channel__cta">Recomendado</span>
      </a>
    );
  }
  if (!channel.url) {
    return (
      <div className="channel channel--disabled" aria-disabled="true">
        {content}
        <span className="channel__cta">
          <Link2Off size={16} aria-hidden="true" /> Enlace por configurar
        </span>
      </div>
    );
  }
  return (
    <a className="channel" href={channel.url} target="_blank" rel="noopener noreferrer">
      {content}
      <span className="channel__cta">
        Ver en {channel.label} <ArrowUpRight size={16} aria-hidden="true" />
        <span className="sr-only">(se abre en otra pestaña)</span>
      </span>
    </a>
  );
}

export function BookingSection({ site, api }: { site: PublicSite; api: PropertyApi }) {
  return (
    <section id="reservar" className="section section--dark booking on-dark" aria-labelledby="booking-title">
      <div className="container booking__grid">
        <div className="booking__intro">
          <span className="eyebrow">Reservas</span>
          <h2 id="booking-title">Elegí cómo reservar</h2>
          <p>Reservando directo hablás con nosotros desde el primer mensaje. También podés hacerlo por la plataforma que prefieras.</p>
          <div className="booking__channels">
            {site.bookingChannels.map((c, i) => (
              <ChannelOption key={c.kind} channel={c} index={i} />
            ))}
          </div>
        </div>
        {site.booking.directRequests !== false && (
          <div id="solicitud" className="booking__request">
            <h3 className="booking__request-title">Solicitud de reserva directa</h3>
            <p className="booking__request-lead">Consultá tus fechas. Te confirmamos la reserva personalmente.</p>
            <BookingPanel api={api} site={site} />
          </div>
        )}
      </div>
    </section>
  );
}
