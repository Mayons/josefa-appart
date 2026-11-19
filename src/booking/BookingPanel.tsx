import { CalendarCheck, CalendarX2, Info, Loader2, Minus, Plus, TriangleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import type { PublicSite, StayQuery } from '../domain/types';
import { addDays, addMonths, formatStay, toYmd } from '../lib/dates';
import { whatsappLink } from '../lib/whatsapp';
import type { PropertyApi } from '../services/property-api';
import { ContactForm } from './ContactForm';
import { useBookingFlow } from './useBookingFlow';

const UNAVAILABLE: Record<string, string> = {
  booked: 'Esas fechas ya están ocupadas.',
  min_nights: 'La estadía es más corta que el mínimo para esas fechas.',
  max_guests: 'Superás la cantidad máxima de huéspedes.',
  closed: 'El alojamiento no recibe huéspedes en esas fechas.',
};

/** Direct booking request: dates & guests → indicative availability → contact details → pending request. */
export function BookingPanel({ api, site }: { api: PropertyApi; site: PublicSite }) {
  const rules = site.booking;
  const flow = useBookingFlow(api, rules);
  const { state } = flow;
  const today = toYmd(new Date());
  const [q, setQ] = useState<Partial<StayQuery>>({ guests: Math.min(2, rules.maxGuests) });
  const ids = { in: useId(), out: useId(), guests: useId(), err: useId() };
  const fieldError = (f: string) => (state.step === 'search' ? state.errors.find((e) => e.field === f)?.message : undefined);
  const whatsapp = whatsappLink(
    q.checkIn && q.checkOut ? `${site.contact.whatsappMessage} Fechas: ${q.checkIn} a ${q.checkOut}, ${q.guests} huéspedes.` : site.contact.whatsappMessage,
    site.contact.whatsappNumber,
  );

  const update = (patch: Partial<StayQuery>) => {
    setQ((prev) => {
      const next = { ...prev, ...patch };
      if (patch.checkIn && next.checkOut && next.checkOut <= patch.checkIn) next.checkOut = undefined;
      return next;
    });
    flow.edit();
  };

  if (state.step === 'sent') {
    return (
      <div className="booking-panel" role="status">
        <div className="booking-done">
          <CalendarCheck size={34} strokeWidth={1.3} aria-hidden="true" />
          <h3>Recibimos tu solicitud</h3>
          <p>
            Revisamos la disponibilidad y te respondemos por email o WhatsApp a la brevedad.
            <strong> Todavía no es una reserva confirmada:</strong> queda firme cuando la confirmemos.
          </p>
          <dl>
            <div>
              <dt>Fechas</dt>
              <dd>{formatStay(state.query.checkIn, state.query.checkOut)}</dd>
            </div>
            <div>
              <dt>Huéspedes</dt>
              <dd>{state.query.guests}</dd>
            </div>
            <div>
              <dt>Referencia</dt>
              <dd className="mono">{state.result.reference}</dd>
            </div>
          </dl>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-panel">
      <form
        className="stay-form"
        noValidate
        aria-describedby={ids.err}
        onSubmit={(e) => {
          e.preventDefault();
          void flow.check(q);
        }}
      >
        <div className="stay-form__dates">
          <div className="field">
            <label htmlFor={ids.in}>Llegada</label>
            <input
              id={ids.in}
              type="date"
              min={today}
              max={addMonths(today, rules.maxMonthsAhead)}
              value={q.checkIn ?? ''}
              onChange={(e) => update({ checkIn: e.target.value || undefined })}
              aria-invalid={Boolean(fieldError('checkIn'))}
              aria-describedby={fieldError('checkIn') ? `${ids.in}-e` : undefined}
              required
            />
            {fieldError('checkIn') && <span id={`${ids.in}-e`} className="field__error">{fieldError('checkIn')}</span>}
          </div>
          <div className="field">
            <label htmlFor={ids.out}>Salida</label>
            <input
              id={ids.out}
              type="date"
              min={q.checkIn ? addDays(q.checkIn, rules.minNights) : addDays(today, rules.minNights)}
              max={q.checkIn ? addDays(q.checkIn, rules.maxNights) : undefined}
              value={q.checkOut ?? ''}
              onChange={(e) => update({ checkOut: e.target.value || undefined })}
              aria-invalid={Boolean(fieldError('checkOut'))}
              aria-describedby={fieldError('checkOut') ? `${ids.out}-e` : undefined}
              required
            />
            {fieldError('checkOut') && <span id={`${ids.out}-e`} className="field__error">{fieldError('checkOut')}</span>}
          </div>
        </div>

        <div className="field">
          <span className="field__label" id={ids.guests}>Huéspedes</span>
          <div className="stepper" role="group" aria-labelledby={ids.guests}>
            <button type="button" aria-label="Quitar un huésped" disabled={(q.guests ?? 1) <= 1} onClick={() => update({ guests: (q.guests ?? 1) - 1 })}>
              <Minus size={18} aria-hidden="true" />
            </button>
            <output aria-live="polite">
              {q.guests} {q.guests === 1 ? 'huésped' : 'huéspedes'}
            </output>
            <button type="button" aria-label="Agregar un huésped" disabled={(q.guests ?? 1) >= rules.maxGuests} onClick={() => update({ guests: (q.guests ?? 1) + 1 })}>
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
          {fieldError('guests') && <span className="field__error">{fieldError('guests')}</span>}
        </div>

        <button type="submit" className="btn btn--primary btn--block" disabled={state.step === 'checking'}>
          {state.step === 'checking' ? (
            <>
              <Loader2 className="spin" size={18} aria-hidden="true" /> Consultando…
            </>
          ) : (
            'Consultar disponibilidad'
          )}
        </button>
      </form>

      <div id={ids.err} aria-live="polite" className="booking-panel__feedback">
        {state.step === 'result' && state.availability.status === 'available' && (
          <div className="booking-result">
            <div className="notice notice--success">
              <CalendarCheck size={20} aria-hidden="true" />
              <div>
                <strong>¡Hay disponibilidad!</strong> {formatStay(state.query.checkIn, state.query.checkOut)}, {state.query.guests}{' '}
                {state.query.guests === 1 ? 'huésped' : 'huéspedes'}.
                <span className="notice__fine">Disponibilidad orientativa: la confirmamos al responder tu solicitud.</span>
              </div>
            </div>
            <button type="button" className="btn btn--primary btn--block" onClick={flow.proceed}>
              Continuar con la solicitud
            </button>
          </div>
        )}

        {state.step === 'contact' && (
          <div className="notice notice--success">
            <CalendarCheck size={20} aria-hidden="true" />
            <div>
              {formatStay(state.query.checkIn, state.query.checkOut)} · {state.query.guests} {state.query.guests === 1 ? 'huésped' : 'huéspedes'}
              <span className="notice__fine">Si cambiás las fechas, volvemos a consultar la disponibilidad.</span>
            </div>
          </div>
        )}

        {state.step === 'result' && state.availability.status === 'unavailable' && (
          <div className="notice notice--warning">
            <CalendarX2 size={20} aria-hidden="true" />
            <div>
              <strong>{UNAVAILABLE[state.availability.reason]}</strong> Probá con otras fechas
              {whatsapp ? (
                <>
                  {' '}o{' '}
                  <a className="link" href={whatsapp} target="_blank" rel="noopener noreferrer">
                    escribinos por WhatsApp
                  </a>
                </>
              ) : null}
              .
            </div>
          </div>
        )}

        {state.step === 'result' && state.availability.status === 'unknown' && (
          <div className="notice notice--warning">
            <Info size={20} aria-hidden="true" />
            <div>No pudimos confirmar la disponibilidad de esas fechas en este momento. {whatsapp ? 'Escribinos y lo vemos juntos.' : 'Intentá más tarde.'}</div>
          </div>
        )}

        {state.step === 'failed' && (
          <div className="notice notice--error">
            <TriangleAlert size={20} aria-hidden="true" />
            <div>
              {state.message}
              {state.fallback && whatsapp && (
                <a className="btn btn--whatsapp booking-panel__wa" href={whatsapp} target="_blank" rel="noopener noreferrer">
                  Consultar por WhatsApp
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {state.step === 'contact' && <ContactForm query={state.query} submitting={state.submitting} error={state.error} onSubmit={flow.submit} />}
    </div>
  );
}
