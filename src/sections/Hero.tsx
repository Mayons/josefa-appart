import { ArrowDown } from 'lucide-react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { formatRating, reviewsLabel, Stars } from '../components/Stars';
import type { PublicSite } from '../domain/types';
import './hero.css';

/** Full-bleed photographic hero; art-directed (portrait photo on phones when one is provided). */
export function Hero({ site, showCapacity }: { site: PublicSite; showCapacity: boolean }) {
  const { hero, property, reviews } = site;
  const primary = hero.primaryCta ?? { label: 'Consultar disponibilidad', href: '#reservar' };
  const secondary = hero.secondaryCta ?? { label: 'Conocer el alojamiento', href: '#alojamiento' };
  const external = (href: string) => (href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {});
  const image = hero.image;
  const mobile = hero.mobileImage ?? hero.image;
  const facts = showCapacity
    ? [`Hasta ${property.capacity.guests} huéspedes`, `${property.capacity.bedrooms} ${property.capacity.bedrooms === 1 ? 'dormitorio' : 'dormitorios'}`, `${property.capacity.bathrooms} ${property.capacity.bathrooms === 1 ? 'baño' : 'baños'}`]
    : [];

  return (
    <section id="inicio" className={`hero on-dark${image ? '' : ' hero--plain'}`} aria-labelledby="hero-title">
      {image && mobile && (
        <picture className="hero__media">
          <source media="(max-width: 720px)" srcSet={mobile.sources.map((s) => `${s.url} ${s.width}w`).join(', ')} sizes="100vw" />
          <img
            src={image.sources[image.sources.length - 1].url}
            srcSet={image.sources.map((s) => `${s.url} ${s.width}w`).join(', ')}
            sizes="100vw"
            width={image.width}
            height={image.height}
            alt={image.alt}
            style={image.focal ? { objectPosition: `${image.focal.x}% ${image.focal.y}%` } : undefined}
            fetchPriority="high"
            decoding="sync"
          />
        </picture>
      )}
      <div className="hero__shade" aria-hidden="true" />
      <div className="container hero__content">
        <p className="eyebrow hero__eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title" className="hero__title">
          {hero.headline}
        </h1>
        <p className="hero__lead">{hero.lead}</p>
        {reviews && reviews.count > 0 && (
          <a href="#resenas" className="hero__rating" aria-label={`Calificación ${formatRating(reviews.average)} de 5 según ${reviewsLabel(reviews.count)}. Ver reseñas`}>
            <span aria-hidden="true" className="hero__rating-stars"><Stars value={reviews.average} size={16} /></span>
            <span aria-hidden="true">
              <strong>{formatRating(reviews.average)}</strong> · {reviewsLabel(reviews.count)}
            </span>
          </a>
        )}
        <div className="hero__actions">
          <a href={primary.href} className="btn btn--light" {...external(primary.href)}>
            {primary.label}
          </a>
          <a href={secondary.href} className="btn btn--ghost-light" {...external(secondary.href)}>
            {secondary.label}
          </a>
        </div>
        {facts.length > 0 && (
          <ul className="hero__facts" aria-label="El alojamiento en breve">
            {facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
            <li className="hero__facts-tag">
              <PlaceholderTag status={property.capacity.status} />
            </li>
          </ul>
        )}
      </div>
      <a href="#alojamiento" className="hero__scroll" aria-label="Bajar al alojamiento">
        <ArrowDown size={18} strokeWidth={1.5} aria-hidden="true" />
      </a>
      {image?.credit && <p className="hero__credit hero__credit--wide">{image.credit}</p>}
      {mobile?.credit && <p className="hero__credit hero__credit--narrow">{mobile.credit}</p>}
    </section>
  );
}
