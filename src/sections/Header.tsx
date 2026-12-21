import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import './header.css';

export interface NavItem {
  href: string;
  label: string;
}

/** All sections that can appear in the menu; App passes only the ones actually rendered. */
export const NAV: NavItem[] = [
  { href: '#alojamiento', label: 'El alojamiento' },
  { href: '#galeria', label: 'Galería' },
  { href: '#resenas', label: 'Reseñas' },
  { href: '#servicios', label: 'Servicios' },
  { href: '#ubicacion', label: 'Ubicación' },
  { href: '#preguntas', label: 'Preguntas' },
];

export function Wordmark({ name }: { name: string }) {
  const [first, ...rest] = name.split(' ');
  return (
    <span className="wordmark">
      {first}
      {rest.length > 0 && <small>{rest.join(' ')}</small>}
    </span>
  );
}

/** `banner` (e.g. the preview notice) sits on top of the fixed bar so it never covers content. */
export function Header({ name, nav, banner }: { name: string; nav: NavItem[]; banner?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header className={`site-header${solid ? ' is-solid' : ' on-dark'}${open ? ' is-open' : ''}`}>
      {banner}
      <div className="container site-header__bar">
        <a href="#inicio" className="site-header__brand" aria-label={`${name}, ir al inicio`} onClick={() => setOpen(false)}>
          <Wordmark name={name} />
        </a>
        <nav className="site-header__nav" aria-label="Principal">
          <ul>
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#reservar" className={`btn ${solid ? 'btn--primary' : 'btn--light'} site-header__cta`}>
          Reservar
        </a>
        <button
          ref={toggleRef}
          type="button"
          className="site-header__toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={24} strokeWidth={1.5} aria-hidden="true" /> : <Menu size={24} strokeWidth={1.5} aria-hidden="true" />}
        </button>
      </div>
      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav aria-label="Menú">
          <ul>
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} onClick={() => setOpen(false)}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#reservar" className="btn btn--primary btn--block" onClick={() => setOpen(false)}>
          Consultar disponibilidad
        </a>
      </div>
    </header>
  );
}
