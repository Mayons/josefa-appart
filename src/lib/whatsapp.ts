import { config } from '../config/env';

/** wa.me link with a prefilled message, or null when no number is configured. */
export function whatsappLink(message: string, number = config.whatsappNumber) {
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
