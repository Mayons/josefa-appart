import { josefaContent } from '../../content/josefa';
import type { AvailabilityResult, BookingRequestInput, BookingRequestResult, PublicSite, StayQuery } from '../../domain/types';
import { addDays, nightsBetween, toYmd, validateStay } from '../../lib/dates';
import { PropertyApiError, type PropertyApi } from './types';

/**
 * Development provider: local content and a simulated calendar. It never stores or sends anything.
 * Latency is simulated so loading states are exercised during development.
 */
export function createMockProvider(options: { content?: PublicSite; latencyMs?: number; today?: () => string } = {}): PropertyApi {
  const content = options.content ?? josefaContent;
  const latency = options.latencyMs ?? 450;
  const today = options.today ?? (() => toYmd(new Date()));
  const wait = () => new Promise((r) => setTimeout(r, latency));

  /** Simulated occupied nights, relative to today, so the demo always shows both outcomes. */
  const booked = () => {
    const t = today();
    return [
      { from: addDays(t, 6), to: addDays(t, 10) },
      { from: addDays(t, 17), to: addDays(t, 21) },
    ];
  };

  return {
    name: 'mock',

    async getSite() {
      await wait();
      return structuredClone(content);
    },

    async checkAvailability(q: StayQuery): Promise<AvailabilityResult> {
      await wait();
      const errors = validateStay(q, content.booking, today());
      if (errors.length) throw new PropertyApiError('validation', errors[0].message);
      const nights = nightsBetween(q.checkIn, q.checkOut);
      // Same-day turnover allowed: a stay overlaps a booking only if it starts before the booking ends and ends after it starts.
      const clash = booked().some((b) => q.checkIn < b.to && q.checkOut > b.from);
      const checkedAt = new Date().toISOString();
      return clash ? { status: 'unavailable', nights, checkedAt, reason: 'booked' } : { status: 'available', nights, checkedAt };
    },

    async createBookingRequest(input: BookingRequestInput): Promise<BookingRequestResult> {
      await wait();
      const errors = validateStay(input, content.booking, today());
      if (errors.length) throw new PropertyApiError('validation', errors[0].message);
      if (!input.name.trim() || !/^\S+@\S+\.\S+$/.test(input.email)) throw new PropertyApiError('validation', 'Revisá tu nombre y tu email.');
      const ref = `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      return { reference: ref, status: 'pending', receivedAt: new Date().toISOString() };
    },
  };
}
