import type { PublicService } from '../domain/types';

/** Guest-facing price label for a service, following Lita's pricing types. Never invents a price. */
export function priceLabel(s: Pick<PublicService, 'pricingType' | 'price' | 'currency' | 'unitLabel'>): string {
  if (s.pricingType === 'FREE') return 'Sin cargo';
  if (s.pricingType === 'ON_REQUEST' || s.price == null) return 'Consultar';
  const amount = new Intl.NumberFormat('es-AR', { style: 'currency', currency: s.currency, maximumFractionDigits: 0 }).format(s.price);
  if (s.pricingType === 'PER_NIGHT') return `${amount} por noche`;
  if (s.pricingType === 'PER_UNIT') return `${amount} ${s.unitLabel ? `por ${s.unitLabel}` : 'por unidad'}`;
  return amount;
}

export function leadTimeLabel(hours?: number) {
  if (!hours) return undefined;
  if (hours % 24 === 0) return `Pedilo con ${hours / 24} ${hours === 24 ? 'día' : 'días'} de anticipación`;
  return `Pedilo con ${hours} h de anticipación`;
}
