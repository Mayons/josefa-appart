import { config } from '../config/env';

/**
 * wa.me link with a prefilled message, or null when no number is configured.
 * The number managed in Lita (site.contact.whatsappNumber) wins over VITE_WHATSAPP_NUMBER.
 */
export function whatsappLink(message: string, number?: string) {
  number = (number || config.whatsappNumber).replace(/\D/g, '');
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
