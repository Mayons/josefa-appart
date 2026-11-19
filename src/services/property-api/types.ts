import type { AvailabilityResult, BookingRequestInput, BookingRequestResult, PublicSite, StayQuery } from '../../domain/types';

/** The only way the website talks to its data source. Components never fetch directly. */
export interface PropertyApi {
  readonly name: 'mock' | 'lita';
  getSite(): Promise<PublicSite>;
  checkAvailability(query: StayQuery): Promise<AvailabilityResult>;
  /** `idempotencyKey`: same key = same request (retries and double submits never create duplicates). */
  createBookingRequest(input: BookingRequestInput, options?: { idempotencyKey?: string }): Promise<BookingRequestResult>;
}

export type ApiErrorCode = 'network' | 'not_found' | 'not_supported' | 'validation' | 'rate_limited' | 'server';

export class PropertyApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'PropertyApiError';
  }
}

/** Spanish, guest-facing explanation for any error thrown by a provider. */
export function describeError(e: unknown): string {
  if (e instanceof PropertyApiError) {
    switch (e.code) {
      case 'network': return 'No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.';
      case 'not_supported': return 'Las solicitudes en línea todavía no están habilitadas. Escribinos por WhatsApp y te respondemos enseguida.';
      case 'rate_limited': return 'Recibimos muchas consultas seguidas. Esperá un minuto e intentá de nuevo.';
      case 'validation': return e.message;
      case 'not_found': return 'No encontramos la información del alojamiento.';
      default: return 'Algo salió mal de nuestro lado. Intentá de nuevo en unos minutos o escribinos por WhatsApp.';
    }
  }
  return 'Algo salió mal. Intentá de nuevo en unos minutos.';
}
