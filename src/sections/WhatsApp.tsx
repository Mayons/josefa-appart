import { useEffect, useState } from 'react';
import { PlaceholderTag } from '../components/PlaceholderTag';
import { whatsappLink } from '../lib/whatsapp';
import './whatsapp.css';

/** WhatsApp brand glyph (lucide has no brand icons). */
export function WhatsAppGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44a9.4 9.4 0 0 1 6.68 2.77 9.4 9.4 0 0 1 2.76 6.68c0 5.21-4.24 9.44-9.45 9.44m8.04-17.49A11.3 11.3 0 0 0 12.05.67C5.78.67.68 5.77.68 12.04c0 2 .52 3.96 1.52 5.69L.58 23.67l6.08-1.6a11.3 11.3 0 0 0 5.38 1.37h.01c6.27 0 11.37-5.1 11.37-11.37 0-3.04-1.18-5.89-3.33-8.04" />
    </svg>
  );
}

/** Without a configured number the band only appears in previews, clearly marked and inert. */
export function WhatsAppBand({ message, number, preview }: { message: string; number?: string; preview: boolean }) {
  const href = whatsappLink(message, number);
  if (!href && !preview) return null;
  return (
    <section className="section section--sand wa-band" aria-labelledby="wa-title">
      <div className="container wa-band__inner">
        <div>
          <span className="eyebrow">Hablemos</span>
          <h2 id="wa-title">¿Tenés alguna pregunta?</h2>
          <p>Escribinos por WhatsApp. Te respondemos los anfitriones, no un sistema automático.</p>
        </div>
        {href ? (
          <a className="btn btn--whatsapp wa-band__btn" href={href} target="_blank" rel="noopener noreferrer">
            <WhatsAppGlyph /> Escribir por WhatsApp
          </a>
        ) : (
          <span className="wa-band__pending">
            <span className="btn btn--whatsapp wa-band__btn" aria-disabled="true">
              <WhatsAppGlyph /> Escribir por WhatsApp
            </span>
            <PlaceholderTag status="placeholder" label="Número por configurar" />
          </span>
        )}
      </div>
    </section>
  );
}

/** Floating shortcut; appears after the hero so it never competes with the main CTA. */
export function WhatsAppFloat({ message, number }: { message: string; number?: string }) {
  const href = whatsappLink(message, number);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!href) return null;
  return (
    <a className={`wa-float${visible ? ' is-visible' : ''}`} href={href} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp (se abre en otra pestaña)" tabIndex={visible ? 0 : -1}>
      <WhatsAppGlyph size={26} />
    </a>
  );
}
