import { useCallback, useReducer, useRef } from 'react';
import type { AvailabilityResult, BookingRequestInput, BookingRequestResult, PublicSite, StayQuery } from '../domain/types';
import { validateStay, type StayError } from '../lib/dates';
import { describeError, PropertyApiError, type PropertyApi } from '../services/property-api';

/**
 * Direct booking is a request, never an instant reservation:
 *   edit dates → check availability (indicative) → contact details → request sent (pending host confirmation).
 */
export type BookingState =
  | { step: 'search'; errors: StayError[] }
  | { step: 'checking' }
  | { step: 'result'; availability: AvailabilityResult; query: StayQuery }
  | { step: 'contact'; query: StayQuery; availability: AvailabilityResult; submitting: boolean; error?: string }
  | { step: 'sent'; query: StayQuery; result: BookingRequestResult }
  | { step: 'failed'; message: string; fallback: boolean };

type Action =
  | { type: 'invalid'; errors: StayError[] }
  | { type: 'edit' }
  | { type: 'checking' }
  | { type: 'checked'; availability: AvailabilityResult; query: StayQuery }
  | { type: 'continue' }
  | { type: 'submitting' }
  | { type: 'submit_failed'; error: string }
  | { type: 'sent'; result: BookingRequestResult }
  | { type: 'failed'; message: string; fallback: boolean };

export function bookingReducer(state: BookingState, action: Action): BookingState {
  switch (action.type) {
    case 'invalid':
      return { step: 'search', errors: action.errors };
    case 'edit':
      return state.step === 'search' && state.errors.length === 0 ? state : { step: 'search', errors: [] };
    case 'checking':
      return { step: 'checking' };
    case 'checked':
      return { step: 'result', availability: action.availability, query: action.query };
    case 'continue':
      // Only an available stay can become a request: the UI can't skip the availability check.
      return state.step === 'result' && state.availability.status === 'available'
        ? { step: 'contact', query: state.query, availability: state.availability, submitting: false }
        : state;
    case 'submitting':
      return state.step === 'contact' ? { ...state, submitting: true, error: undefined } : state;
    case 'submit_failed':
      return state.step === 'contact' ? { ...state, submitting: false, error: action.error } : state;
    case 'sent':
      return state.step === 'contact' ? { step: 'sent', query: state.query, result: action.result } : state;
    case 'failed':
      return { step: 'failed', message: action.message, fallback: action.fallback };
  }
}

/** Random key per request attempt; reused when the same request is retried (network error, double tap). */
function newKey() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function useBookingFlow(api: PropertyApi, rules: PublicSite['booking']) {
  const [state, dispatch] = useReducer(bookingReducer, { step: 'search', errors: [] });
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const inFlight = useRef(false);

  const check = useCallback(
    async (query: Partial<StayQuery>) => {
      const errors = validateStay(query, rules);
      if (errors.length) return dispatch({ type: 'invalid', errors });
      const q = query as StayQuery;
      dispatch({ type: 'checking' });
      try {
        dispatch({ type: 'checked', availability: await api.checkAvailability(q), query: q });
      } catch (e) {
        const notSupported = e instanceof PropertyApiError && e.code === 'not_supported';
        dispatch({ type: 'failed', message: describeError(e), fallback: notSupported || !(e instanceof PropertyApiError) || e.code !== 'validation' });
      }
    },
    [api, rules],
  );

  const submit = useCallback(
    async (input: BookingRequestInput) => {
      if (inFlight.current) return; // a second tap while sending never creates a second request
      inFlight.current = true;
      const fingerprint = JSON.stringify(input);
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, key: newKey() };
      dispatch({ type: 'submitting' });
      try {
        dispatch({ type: 'sent', result: await api.createBookingRequest(input, { idempotencyKey: attempt.current.key }) });
      } catch (e) {
        if (e instanceof PropertyApiError && e.code === 'not_supported') dispatch({ type: 'failed', message: describeError(e), fallback: true });
        else dispatch({ type: 'submit_failed', error: describeError(e) });
      } finally {
        inFlight.current = false;
      }
    },
    [api],
  );

  return {
    state,
    check,
    submit,
    edit: useCallback(() => dispatch({ type: 'edit' }), []),
    proceed: useCallback(() => dispatch({ type: 'continue' }), []),
  };
}
