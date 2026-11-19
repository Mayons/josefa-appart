import { Clock, ShieldCheck } from 'lucide-react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { SectionHead } from '../components/SectionHead';
import type { PublicService } from '../domain/types';
import { leadTimeLabel, priceLabel } from '../lib/pricing';
import './services.css';

/** Services published for the website (already filtered by `publicOnWebsite`). */
export function Services({ services }: { services: PublicService[] }) {
  if (services.length === 0) return null;
  return (
    <section id="servicios" className="section section--sand services" aria-labelledby="services-title">
      <div className="container">
        <SectionHead id="services-title" eyebrow="Servicios" title="Pequeños extras para una mejor estadía">
          Pedilos al reservar o durante tu estadía. Los coordinamos con vos.
        </SectionHead>
        <ul className="services__list">
          {services.map((s) => {
            const lead = leadTimeLabel(s.leadTimeHours);
            return (
              <li key={s.id} className="service">
                <div className="service__main">
                  <h3>
                    {s.name} <PlaceholderTag status={s.status} />
                  </h3>
                  <p>{s.description}</p>
                  {(s.availability || s.conditions) && <p className="service__conditions">{[s.availability, s.conditions].filter(Boolean).join(' · ')}</p>}
                </div>
                <div className="service__meta">
                  <span className="service__price">{priceLabel(s)}</span>
                  {lead && (
                    <span className="service__note">
                      <Clock size={14} strokeWidth={1.6} aria-hidden="true" /> {lead}
                    </span>
                  )}
                  {s.requiresConfirmation && (
                    <span className="service__note">
                      <ShieldCheck size={14} strokeWidth={1.6} aria-hidden="true" /> Sujeto a confirmación
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
