import { useCallback, useReducer } from 'react';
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

export function useBookingFlow(api: PropertyApi, rules: PublicSite['booking']) {
  const [state, dispatch] = useReducer(bookingReducer, { step: 'search', errors: [] });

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
      dispatch({ type: 'submitting' });
      try {
        dispatch({ type: 'sent', result: await api.createBookingRequest(input) });
      } catch (e) {
        if (e instanceof PropertyApiError && e.code === 'not_supported') dispatch({ type: 'failed', message: describeError(e), fallback: true });
        else dispatch({ type: 'submit_failed', error: describeError(e) });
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
