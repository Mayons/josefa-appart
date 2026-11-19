import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { SectionHead } from '../components/SectionHead';
import type { PublicSite } from '../domain/types';
import './location.css';

/**
 * The map only appears with confirmed coordinates, and loads on demand (no third-party requests or
 * tracking until the visitor asks for it). Distances are never computed: only host-written notes.
 */
export function Location({ location, recommendations }: Pick<PublicSite, 'location' | 'recommendations'>) {
  const [mapOn, setMapOn] = useState(false);
  const c = location.coordinates;
  const bbox = c ? [c.lng - 0.01, c.lat - 0.006, c.lng + 0.01, c.lat + 0.006].join(',') : '';

  return (
    <section id="ubicacion" className="section section--white location" aria-labelledby="location-title">
      <div className="container location__grid">
        <div>
          <SectionHead id="location-title" eyebrow="Ubicación" title={location.area}>
            {location.description}
          </SectionHead>
          <PlaceholderTag status={location.status} />

          {recommendations.length > 0 && (
            <div className="location__recs">
              <h3>Recomendaciones de los anfitriones</h3>
              <ul>
                {recommendations.map((r) => (
                  <li key={r.id}>
                    <span className="location__rec-cat">{r.category}</span>
                    <span className="location__rec-name">
                      {r.name} <PlaceholderTag status={r.status} />
                    </span>
                    {r.description && <span className="location__rec-desc">{r.description}</span>}
                    {r.distanceNote && <span className="location__rec-desc">{r.distanceNote}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="location__map">
          {c && mapOn ? (
            <iframe
              title={`Mapa de ${location.area}`}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${c.lat},${c.lng}`}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="location__map-placeholder">
              <svg className="location__map-art" viewBox="0 0 400 400" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
                <path d="M-20 120 C 80 90, 140 170, 240 140 S 380 60, 430 110" />
                <path d="M-20 250 C 60 230, 160 300, 250 260 S 360 210, 430 240" />
                <path d="M120 -20 C 140 80, 90 180, 150 260 S 170 380, 160 430" />
                <path d="M300 -20 C 280 70, 330 160, 290 250 S 300 360, 320 430" />
              </svg>
              <span className="location__pin">
                <MapPin size={26} strokeWidth={1.5} aria-hidden="true" />
              </span>
              {c ? (
                <button type="button" className="btn btn--light" onClick={() => setMapOn(true)}>
                  Ver mapa
                </button>
              ) : (
                <p>El mapa estará disponible cuando confirmemos la ubicación. La dirección exacta se comparte al confirmar la reserva.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
