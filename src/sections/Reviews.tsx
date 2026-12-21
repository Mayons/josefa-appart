import { BadgeCheck } from 'lucide-react';
import { useState } from 'react';
import { formatRating, reviewsLabel, Stars } from '../components/Stars';
import { SectionHead } from '../components/SectionHead';
import type { ReviewsSummary } from '../domain/types';
import './reviews.css';

/** Comments shown before "Ver más reseñas". */
const FIRST_PAGE = 6;

/** "2026-11" → "noviembre de 2026". */
export function stayMonthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return '';
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Guest reviews. The summary is honest by construction: Lita counts every review from a real stay
 * (only abusive ones are excluded); the host chooses which comments appear here.
 */
export function Reviews({ reviews }: { reviews?: ReviewsSummary }) {
  const [expanded, setExpanded] = useState(false);
  if (!reviews || reviews.count === 0) return null;
  const { count, average, distribution, items } = reviews;
  const visible = expanded ? items : items.slice(0, FIRST_PAGE);

  return (
    <section id="resenas" className="section section--white reviews" aria-labelledby="reviews-title">
      <div className="container reviews__grid">
        <div className="reviews__aside">
          <SectionHead id="reviews-title" eyebrow="Reseñas" title="Lo que dicen nuestros huéspedes" />
          <div className="reviews__summary">
            <p className="reviews__average" aria-hidden="true">{formatRating(average)}</p>
            <div className="reviews__summary-text">
              <Stars value={average} size={20} />
              <p>
                <strong>{formatRating(average)} de 5</strong> · {reviewsLabel(count)}
              </p>
            </div>
          </div>
          <ul className="reviews__bars" aria-label="Reseñas por cantidad de estrellas">
            {([5, 4, 3, 2, 1] as const).map((k) => {
              const n = distribution[String(k) as keyof typeof distribution] ?? 0;
              return (
                <li key={k} aria-label={`${k} ${k === 1 ? 'estrella' : 'estrellas'}: ${n}`}>
                  <span aria-hidden="true">{k}</span>
                  <span className="reviews__bar" aria-hidden="true"><span style={{ width: `${(n / count) * 100}%` }} /></span>
                  <span aria-hidden="true">{n}</span>
                </li>
              );
            })}
          </ul>
          <p className="reviews__note">
            <BadgeCheck size={16} strokeWidth={1.5} aria-hidden="true" /> Solo opinan huéspedes que se alojaron con nosotros. El promedio incluye todas sus reseñas.
          </p>
        </div>

        {items.length > 0 && (
          <div className="reviews__list">
            {visible.map((r) => (
              <article key={r.id} className="review">
                <Stars value={r.rating} size={15} />
                <blockquote className="review__quote">
                  <p>{r.comment}</p>
                </blockquote>
                <p className="review__author">
                  <strong>{r.authorName}</strong>
                  {stayMonthLabel(r.stayMonth) && <span> · Se alojó en {stayMonthLabel(r.stayMonth)}</span>}
                </p>
                {r.hostReply && (
                  <div className="review__reply">
                    <p className="review__reply-label">Respuesta de los anfitriones</p>
                    <p>{r.hostReply}</p>
                  </div>
                )}
              </article>
            ))}
            {items.length > FIRST_PAGE && (
              <button type="button" className="btn btn--ghost reviews__more" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
                {expanded ? 'Ver menos' : `Ver más reseñas (${items.length - FIRST_PAGE})`}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
