import { ChevronLeft, ChevronRight, Expand, Images, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Picture } from '../components/Picture';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { SectionHead } from '../components/SectionHead';
import type { GalleryCategory, GalleryImage } from '../domain/types';
import './gallery.css';

export const CATEGORY_LABEL: Record<GalleryCategory, string> = {
  living: 'Living',
  bedroom: 'Dormitorio',
  kitchen: 'Cocina',
  bathroom: 'Baño',
  exterior: 'Exterior',
  details: 'Detalles',
};

type Filter = GalleryCategory | 'all';

/** "Todas" shows an editorial selection (one large + four); the rest are one tap away in the lightbox. */
const FEATURED = 5;

/** Categories that actually have photos, in a stable editorial order. */
export function galleryFilters(images: GalleryImage[]): Filter[] {
  const present = new Set(images.map((i) => i.category).filter(Boolean));
  return ['all', ...(Object.keys(CATEGORY_LABEL) as GalleryCategory[]).filter((c) => present.has(c))];
}

export function Gallery({ images }: { images: GalleryImage[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const filters = useMemo(() => galleryFilters(images), [images]);
  const shown = useMemo(() => (filter === 'all' ? images : images.filter((i) => i.category === filter)), [images, filter]);
  const featured = filter === 'all' && shown.length >= FEATURED;
  const visible = featured ? shown.slice(0, FEATURED) : shown;
  const anyPlaceholder = images.some((i) => i.image.status === 'placeholder');

  if (images.length === 0) return null;

  return (
    <section id="galeria" className="section section--white gallery" aria-labelledby="gallery-title">
      <div className="container">
        <div className="gallery__head">
          <SectionHead id="gallery-title" eyebrow="Galería" title="Un recorrido por Josefa">
            Cada rincón, tal como lo vas a encontrar.
          </SectionHead>
          {anyPlaceholder && <PlaceholderTag status="placeholder" label="Fotos de ejemplo, no son de Josefa" />}
        </div>

        {filters.length > 2 && (
          <div className="gallery__filters" role="group" aria-label="Filtrar fotos por ambiente">
            {filters.map((f) => (
              <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === 'all' ? 'Todas' : CATEGORY_LABEL[f]}
              </button>
            ))}
          </div>
        )}

        <ul className={`gallery__grid ${featured ? 'gallery__grid--featured' : 'gallery__grid--uniform'}`} aria-live="polite">
          {visible.map((g, i) => (
            <li key={g.image.id} className="gallery__item">
              <button type="button" className="gallery__open" onClick={() => setOpenIndex(i)} aria-label={`Ampliar: ${g.image.alt}`}>
                <Picture image={g.image} sizes={featured && i === 0 ? '(max-width: 720px) 100vw, 50vw' : '(max-width: 720px) 50vw, 25vw'} />
                <span className="gallery__expand" aria-hidden="true">
                  <Expand size={16} strokeWidth={1.6} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        {featured && shown.length > FEATURED && (
          <button type="button" className="btn btn--ghost gallery__all" onClick={() => setOpenIndex(0)}>
            <Images size={18} strokeWidth={1.5} aria-hidden="true" /> Ver las {shown.length} fotos
          </button>
        )}
      </div>

      {openIndex !== null && <Lightbox images={shown} index={openIndex} onIndex={setOpenIndex} onClose={() => setOpenIndex(null)} />}
    </section>
  );
}

function Lightbox({ images, index, onIndex, onClose }: { images: GalleryImage[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const current = images[index];
  const go = (delta: number) => onIndex((index + delta + images.length) % images.length);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal?.();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      opener?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label="Fotos de Josefa"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="lightbox__top">
        <span className="lightbox__count" aria-live="polite">
          {index + 1} / {images.length}
          {current.category && ` · ${CATEGORY_LABEL[current.category]}`}
        </span>
        <button type="button" className="lightbox__btn" onClick={onClose} aria-label="Cerrar" autoFocus>
          <X size={22} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      <figure className="lightbox__figure">
        <Picture key={current.image.id} image={current.image} sizes="100vw" priority />
        <figcaption>
          {current.image.caption ?? current.image.alt}
          {current.image.credit && <span className="lightbox__credit"> · {current.image.credit}</span>}
        </figcaption>
      </figure>
      {images.length > 1 && (
        <>
          <button type="button" className="lightbox__btn lightbox__nav lightbox__nav--prev" onClick={() => go(-1)} aria-label="Foto anterior">
            <ChevronLeft size={26} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button type="button" className="lightbox__btn lightbox__nav lightbox__nav--next" onClick={() => go(1)} aria-label="Foto siguiente">
            <ChevronRight size={26} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </>
      )}
    </dialog>
  );
}
