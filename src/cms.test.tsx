import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { josefaContent } from './content/josefa';
import type { BookingRequestInput, PublicSite } from './domain/types';
import { addDays, toYmd } from './lib/dates';
import { createMockProvider } from './services/property-api/mock-provider';
import { PropertyApiError, type PropertyApi } from './services/property-api';

/** What Lita's `GET /public/properties/:slug/site` returns: published, everything confirmed. */
function litaSite(patch: Partial<PublicSite> = {}): PublicSite {
  const confirmed = JSON.parse(JSON.stringify(josefaContent).replace(/"placeholder"/g, '"confirmed"')) as PublicSite;
  for (const g of confirmed.gallery) delete g.image.credit;
  return {
    ...confirmed,
    hero: { ...confirmed.hero, primaryCta: { label: 'Ver fechas', href: '#reservar' }, secondaryCta: { label: 'Recorrer', href: '#galeria' } },
    contact: { whatsappMessage: 'Hola Josefa', whatsappNumber: '5493511112222' },
    sections: { gallery: true, amenities: true, experience: true, services: true, location: true, rules: true, faq: true, booking: true, whatsapp: true },
    seo: { title: 'Josefa Appart · Departamento boutique en Córdoba', description: 'Descripción de SEO cargada en Lita.' },
    booking: { ...confirmed.booking, directRequests: true },
    meta: { preview: false, publishedAt: '2026-11-20T10:00:00Z' },
    ...patch,
  };
}

function litaApi(site: PublicSite, over: Partial<PropertyApi> = {}): PropertyApi {
  return { ...createMockProvider({ latencyMs: 0, content: site }), name: 'lita', ...over };
}

async function renderSite(api: PropertyApi) {
  render(<App api={api} showPlaceholders={false} />);
  await screen.findByRole('heading', { level: 1 });
}

const today = toYmd(new Date());

describe('content managed in Lita', () => {
  it('renders the published content: CTAs, WhatsApp number and photos, without preview badges', async () => {
    await renderSite(litaApi(litaSite()));
    expect(screen.getByRole('link', { name: 'Ver fechas' })).toHaveAttribute('href', '#reservar');
    expect(screen.getByRole('link', { name: 'Recorrer' })).toHaveAttribute('href', '#galeria');
    expect(screen.getAllByRole('link', { name: /WhatsApp/ })[0].getAttribute('href')).toContain('https://wa.me/5493511112222');
    expect(screen.getByRole('heading', { name: /Un recorrido por Josefa/ })).toBeInTheDocument();
    expect(screen.queryByText('Por confirmar')).not.toBeInTheDocument();
    expect(screen.queryByText(/Vista previa/)).not.toBeInTheDocument();
  });

  it('applies the SEO managed in Lita at runtime', async () => {
    await renderSite(litaApi(litaSite()));
    await waitFor(() => expect(document.title).toBe('Josefa Appart · Departamento boutique en Córdoba'));
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Descripción de SEO cargada en Lita.');
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('sections switched off in Lita are not rendered or linked', async () => {
    const off = { gallery: false, services: false, faq: false, whatsapp: false, experience: false, location: false };
    await renderSite(litaApi(litaSite({ sections: { ...litaSite().sections, ...off } })));
    for (const name of [/Un recorrido/, /Pequeños extras/, /Antes de reservar/, /Cómo se vive/, /¿Tenés alguna pregunta?/]) {
      expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument();
    }
    const links = within(screen.getByRole('navigation', { name: 'Principal' })).getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(links).toEqual(['#alojamiento']);
  });

  it('a draft preview opened from Lita is clearly marked and not indexable', async () => {
    await renderSite(litaApi(litaSite({ meta: { preview: true, publishedAt: null } })));
    expect(screen.getByText(/Vista previa del borrador/)).toBeInTheDocument();
    await waitFor(() => expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow'));
    document.head.querySelector('meta[name="robots"]')?.remove();
  });
});

describe('missing or disabled content', () => {
  it('handles an empty gallery, no services, no rules/FAQ and no external channels', async () => {
    const site = litaSite({ gallery: [], services: [], faq: [], amenities: [], recommendations: [], bookingChannels: [{ kind: 'direct', status: 'confirmed', label: 'Reserva directa', description: 'x' }], hero: { ...litaSite().hero, image: undefined, mobileImage: undefined } });
    await renderSite(litaApi(site));
    expect(screen.queryByRole('heading', { name: /Un recorrido/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Pequeños extras/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Ver en Airbnb/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Elegí cómo reservar/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Consultar disponibilidad' })).toBeInTheDocument();
  });

  it('without direct requests the form disappears; external channels remain', async () => {
    const channels: PublicSite['bookingChannels'] = [
      { kind: 'direct', status: 'confirmed', label: 'Reserva directa', description: 'x' },
      { kind: 'airbnb', status: 'confirmed', label: 'Airbnb', description: 'y', url: 'https://www.airbnb.com/rooms/1' },
    ];
    await renderSite(litaApi(litaSite({ booking: { ...litaSite().booking, directRequests: false }, bookingChannels: channels })));
    expect(screen.queryByRole('button', { name: 'Consultar disponibilidad' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Reserva directa/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver en Airbnb/ })).toHaveAttribute('href', 'https://www.airbnb.com/rooms/1');
  });

  it('with nothing to book through, the booking section is hidden', async () => {
    await renderSite(litaApi(litaSite({ booking: { ...litaSite().booking, directRequests: false }, bookingChannels: [] })));
    expect(screen.queryByRole('heading', { name: /Elegí cómo reservar/ })).not.toBeInTheDocument();
  });

  it('shows a loading state until content arrives', async () => {
    let resolve!: (s: PublicSite) => void;
    render(<App api={litaApi(litaSite(), { getSite: () => new Promise((r) => (resolve = r)) })} showPlaceholders={false} />);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    resolve(litaSite());
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});

describe('booking request submission', () => {
  async function reachContactForm(api: PropertyApi) {
    await renderSite(api);
    const form = screen.getByRole('button', { name: 'Consultar disponibilidad' }).closest('form')!;
    fireEvent.change(within(form).getByLabelText('Llegada'), { target: { value: addDays(today, 30) } });
    fireEvent.change(within(form).getByLabelText('Salida'), { target: { value: addDays(today, 33) } });
    fireEvent.click(within(form).getByRole('button', { name: 'Consultar disponibilidad' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continuar con la solicitud' }));
    fireEvent.change(screen.getByLabelText('Nombre y apellido'), { target: { value: 'Ana García' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('checkbox'));
  }

  it('a double tap sends a single request', async () => {
    const calls: { input: BookingRequestInput; key?: string }[] = [];
    let release!: () => void;
    const api = litaApi(litaSite(), {
      createBookingRequest: (input, opts) => {
        calls.push({ input, key: opts?.idempotencyKey });
        return new Promise((r) => (release = () => r({ reference: 'JA-ABC123', status: 'pending', receivedAt: '' })));
      },
    });
    await reachContactForm(api);
    const send = screen.getByRole('button', { name: 'Enviar solicitud' });
    fireEvent.click(send);
    fireEvent.click(send);
    fireEvent.submit(send.closest('form')!);
    expect(calls).toHaveLength(1);
    expect(calls[0].key).toBeTruthy();
    expect(calls[0].input.website).toBeUndefined(); // honeypot untouched by people
    release();
    expect(await screen.findByText('JA-ABC123')).toBeInTheDocument();
    expect(screen.getByText(/Todavía no es una reserva confirmada/)).toBeInTheDocument();
  });

  it('retrying after a network error reuses the same idempotency key (no duplicate in Lita)', async () => {
    const keys: (string | undefined)[] = [];
    const api = litaApi(litaSite(), {
      createBookingRequest: async (_input, opts) => {
        keys.push(opts?.idempotencyKey);
        if (keys.length === 1) throw new PropertyApiError('network', 'down');
        return { reference: 'JA-XYZ789', status: 'pending', receivedAt: '' };
      },
    });
    await reachContactForm(api);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText(/No pudimos conectarnos/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText('JA-XYZ789')).toBeInTheDocument();
    expect(keys[0]).toBe(keys[1]);
  });

  it('shows the server-side validation message (e.g. dates taken meanwhile)', async () => {
    const api = litaApi(litaSite(), { createBookingRequest: async () => { throw new PropertyApiError('validation', 'Esas fechas ya no están disponibles. Probá con otras fechas o escribinos.'); } });
    await reachContactForm(api);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(await screen.findByText(/ya no están disponibles/)).toBeInTheDocument();
    expect(screen.queryByText('Recibimos tu solicitud')).not.toBeInTheDocument();
  });
});
