import { Star } from 'lucide-react';

/** Read-only stars (half steps). The numeric rating is in the accessible name. */
export function Stars({ value, size = 16, className = '' }: { value: number; size?: number; className?: string }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={`stars ${className}`} role="img" aria-label={`${formatRating(value)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = rounded >= i ? 'full' : rounded >= i - 0.5 ? 'half' : 'empty';
        return (
          <span key={i} className={`stars__star stars__star--${fill}`} style={{ width: size, height: size }} aria-hidden="true">
            <Star size={size} strokeWidth={1.5} className="stars__bg" />
            {fill !== 'empty' && <Star size={size} strokeWidth={1.5} className="stars__fg" />}
          </span>
        );
      })}
    </span>
  );
}

/** 4.8 → "4,8" (es-AR). */
export const formatRating = (n: number) => n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const reviewsLabel = (n: number) => `${n.toLocaleString('es-AR')} ${n === 1 ? 'reseña' : 'reseñas'}`;
