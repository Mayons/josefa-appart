import { Loader2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { BookingRequestInput, StayQuery } from '../domain/types';

interface Errors {
  name?: string;
  email?: string;
  consent?: string;
}

export function validateContact(v: { name: string; email: string; consent: boolean }): Errors {
  const errors: Errors = {};
  if (v.name.trim().length < 2) errors.name = 'Ingresá tu nombre.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) errors.email = 'Ingresá un email válido.';
  if (!v.consent) errors.consent = 'Necesitamos tu permiso para responderte.';
  return errors;
}

export function ContactForm({ query, submitting, error, onSubmit }: { query: StayQuery; submitting: boolean; error?: string; onSubmit: (input: BookingRequestInput) => void }) {
  const [v, setV] = useState({ name: '', email: '', phone: '', message: '', consent: false, website: '' });
  const [errors, setErrors] = useState<Errors>({});
  const id = useId();
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => firstField.current?.focus(), []);

  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) => setV((x) => ({ ...x, [k]: value }));

  return (
    <form
      className="contact-form reveal"
      noValidate
      aria-labelledby={`${id}-title`}
      onSubmit={(e) => {
        e.preventDefault();
        const found = validateContact(v);
        setErrors(found);
        if (Object.keys(found).length) return;
        onSubmit({
          ...query,
          name: v.name.trim(),
          email: v.email.trim(),
          phone: v.phone.trim() || undefined,
          message: v.message.trim() || undefined,
          consent: true,
          ...(v.website ? { website: v.website } : {}),
        });
      }}
    >
      <h3 id={`${id}-title`}>Tus datos</h3>
      <div className="field">
        <label htmlFor={`${id}-name`}>Nombre y apellido</label>
        <input ref={firstField} id={`${id}-name`} autoComplete="name" value={v.name} onChange={(e) => set('name', e.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? `${id}-name-e` : undefined} />
        {errors.name && <span id={`${id}-name-e`} className="field__error">{errors.name}</span>}
      </div>
      <div className="contact-form__row">
        <div className="field">
          <label htmlFor={`${id}-email`}>Email</label>
          <input id={`${id}-email`} type="email" autoComplete="email" inputMode="email" value={v.email} onChange={(e) => set('email', e.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? `${id}-email-e` : undefined} />
          {errors.email && <span id={`${id}-email-e`} className="field__error">{errors.email}</span>}
        </div>
        <div className="field">
          <label htmlFor={`${id}-phone`}>
            WhatsApp <span className="field__optional">(opcional)</span>
          </label>
          <input id={`${id}-phone`} type="tel" autoComplete="tel" inputMode="tel" value={v.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-msg`}>
          Mensaje <span className="field__optional">(opcional)</span>
        </label>
        <textarea id={`${id}-msg`} rows={3} maxLength={1000} value={v.message} onChange={(e) => set('message', e.target.value)} placeholder="Horario estimado de llegada, motivo del viaje, pedidos especiales…" />
      </div>
      {/* Honeypot: invisible to people and assistive tech; bots that fill every field get filtered by Lita. */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`${id}-website`}>Sitio web</label>
        <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set('website', e.target.value)} />
      </div>
      <label className="check">
        <input type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? `${id}-c-e` : undefined} />
        <span>Acepto que me contacten por email o WhatsApp para responder esta solicitud.</span>
      </label>
      {errors.consent && <span id={`${id}-c-e`} className="field__error">{errors.consent}</span>}

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="spin" size={18} aria-hidden="true" /> Enviando…
          </>
        ) : (
          'Enviar solicitud'
        )}
      </button>
      <p className="contact-form__fine">Enviar la solicitud no genera cargos ni confirma la reserva.</p>
    </form>
  );
}
