import type { PublicSite, StayQuery } from '../domain/types';

/** Calendar dates as YYYY-MM-DD strings: no time zones involved (check-in/out are whole days). */

const DAY = 86_400_000;

export function toYmd(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(ymd: string, days: number) {
  const [y, m, d] = ymd.split('-').map(Number);
  return toYmd(new Date(y, m - 1, d + days));
}

export function addMonths(ymd: string, months: number) {
  const [y, m, d] = ymd.split('-').map(Number);
  return toYmd(new Date(y, m - 1 + months, d));
}

export function nightsBetween(checkIn: string, checkOut: string) {
  const a = Date.UTC(...(checkIn.split('-').map(Number) as [number, number, number]));
  const b = Date.UTC(...(checkOut.split('-').map(Number) as [number, number, number]));
  return Math.round((b - a) / DAY);
}

export function isYmd(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T00:00:00`).getTime());
}

export type StayError = { field: 'checkIn' | 'checkOut' | 'guests'; message: string };

/** Validates a stay against the website's booking rules. `today` is injectable for tests. */
export function validateStay(q: Partial<StayQuery>, rules: PublicSite['booking'], today = toYmd(new Date())): StayError[] {
  const errors: StayError[] = [];
  if (!q.checkIn || !isYmd(q.checkIn)) errors.push({ field: 'checkIn', message: 'Elegí la fecha de llegada.' });
  else if (q.checkIn < today) errors.push({ field: 'checkIn', message: 'La llegada no puede ser en el pasado.' });
  else if (q.checkIn > addMonths(today, rules.maxMonthsAhead)) errors.push({ field: 'checkIn', message: `Por ahora recibimos solicitudes hasta ${rules.maxMonthsAhead} meses adelante.` });

  if (!q.checkOut || !isYmd(q.checkOut)) errors.push({ field: 'checkOut', message: 'Elegí la fecha de salida.' });
  else if (q.checkIn && isYmd(q.checkIn)) {
    const nights = nightsBetween(q.checkIn, q.checkOut);
    if (nights < 1) errors.push({ field: 'checkOut', message: 'La salida tiene que ser posterior a la llegada.' });
    else if (nights < rules.minNights) errors.push({ field: 'checkOut', message: `La estadía mínima es de ${rules.minNights} noches.` });
    else if (nights > rules.maxNights) errors.push({ field: 'checkOut', message: `Para estadías de más de ${rules.maxNights} noches, escribinos por WhatsApp.` });
  }

  if (!q.guests || q.guests < 1) errors.push({ field: 'guests', message: 'Indicá cuántas personas se alojan.' });
  else if (q.guests > rules.maxGuests) errors.push({ field: 'guests', message: `El departamento admite hasta ${rules.maxGuests} huéspedes.` });
  return errors;
}

const longDate = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });

export function formatStay(checkIn: string, checkOut: string) {
  const f = (v: string) => longDate.format(new Date(`${v}T12:00:00`));
  const n = nightsBetween(checkIn, checkOut);
  return `${f(checkIn)} → ${f(checkOut)} · ${n} ${n === 1 ? 'noche' : 'noches'}`;
}
