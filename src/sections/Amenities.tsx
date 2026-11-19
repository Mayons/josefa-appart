import { ContentIcon } from '../components/Icon';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { SectionHead } from '../components/SectionHead';
import type { Amenity } from '../domain/types';
import './amenities.css';

export function Amenities({ amenities }: { amenities: Amenity[] }) {
  if (amenities.length === 0) return null;
  return (
    <section className="section amenities" aria-labelledby="amenities-title">
      <div className="container amenities__grid">
        <SectionHead id="amenities-title" eyebrow="Comodidades" title="Todo lo que necesitás, nada que sobre">
          Lo esencial para una estadía cómoda, elegido con criterio.
        </SectionHead>
        <ul className="amenities__list">
          {amenities.map((a) => (
            <li key={a.id}>
              <span className="amenities__icon">
                <ContentIcon name={a.icon} />
              </span>
              <span className="amenities__text">
                <span className="amenities__label">{a.label}</span>
                {a.detail && <span className="amenities__detail">{a.detail}</span>}
              </span>
              <PlaceholderTag status={a.status} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
