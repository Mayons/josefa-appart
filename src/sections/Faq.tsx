import { Plus } from 'lucide-react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { SectionHead } from '../components/SectionHead';
import type { FaqItem } from '../domain/types';
import './faq.css';

/** Native <details>: keyboard and screen-reader friendly with no JavaScript. */
export function Faq({ items }: { items: FaqItem[] }) {
  if (items.length === 0) return null;
  return (
    <section id="preguntas" className="section section--white faq" aria-labelledby="faq-title">
      <div className="container faq__grid">
        <SectionHead id="faq-title" eyebrow="Preguntas frecuentes" title="Antes de reservar">
          Si no encontrás lo que buscás, escribinos.
        </SectionHead>
        <div className="faq__list">
          {items.map((f) => (
            <details key={f.id} className="faq__item">
              <summary>
                <span>
                  {f.question} <PlaceholderTag status={f.status} />
                </span>
                <Plus className="faq__icon" size={20} strokeWidth={1.5} aria-hidden="true" />
              </summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
