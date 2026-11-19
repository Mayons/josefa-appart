import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { bookingReducer } from './booking/useBookingFlow';
import { addDays, toYmd } from './lib/dates';
import { createMockProvider } from './services/property-api/mock-provider';
import type { PropertyApi } from './services/property-api';
import { PropertyApiError } from './services/property-api';

const today = toYmd(new Date());
const api = () => createMockProvider({ latencyMs: 0 });

async function renderApp(props: { api?: PropertyApi; showPlaceholders?: boolean } = {}) {
  render(<App api={props.api ?? api()} showPlaceholders={props.showPlaceholders ?? true} />);
  await screen.findByRole('heading', { level: 1 });
}

function fillStay(checkIn: string, checkOut: string) {
  const form = screen.getByRole('button', { name: 'Consultar disponibilidad' }).closest('form')!;
  fireEvent.change(within(form).getByLabelText('Llegada'), { target: { value: checkIn } });
  fireEvent.change(within(form).getByLabelText('Salida'), { target: { value: checkOut } });
  fireEvent.click(within(form).getByRole('button', { name: 'Consultar disponibilidad' }));
}

describe('Josefa Appart website', () => {
  it('renders every homepage section with one h1 and labelled landmarks', async () => {
    await renderApp();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu lugar para sentirte como en casa.');
    for (const name of [/Pequeño, cálido/, /Un recorrido por Josefa/, /Todo lo que necesitás/, /Cómo se vive/, /Pequeños extras/, /Bueno saber/, /Antes de reservar/, /Elegí cómo reservar/]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
    }
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido');
  });

  it('marks placeholders in previews and hides them in production', async () => {
    const { unmount } = render(<App api={api()} showPlaceholders />);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getAllByText('Por confirmar').length).toBeGreaterThan(5);
    expect(screen.getByText(/Fotos de ejemplo, no son de Josefa/)).toBeInTheDocument();
    expect(screen.getByText(/Vista previa/)).toBeInTheDocument();
    unmount();

    render(<App api={api()} showPlaceholders={false} />);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText('Por confirmar')).not.toBeInTheDocument();
    expect(screen.queryByText(/Vista previa/)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Un recorrido/ })).not.toBeInTheDocument(); // no confirmed photos yet
    expect(screen.queryByRole('heading', { name: /Pequeños extras/ })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Elegí cómo reservar/ })).toBeInTheDocument();
  });

  it('gallery filters by category and opens a keyboard-navigable lightbox', async () => {
    await renderApp();
    const filters = screen.getByRole('group', { name: 'Filtrar fotos por ambiente' });
    fireEvent.click(within(filters).getByRole('button', { name: 'Cocina' }));
    expect(within(filters).getByRole('button', { name: 'Cocina' })).toHaveAttribute('aria-pressed', 'true');
    const openers = screen.getAllByRole('button', { name: /^Ampliar:/ });
    expect(openers).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Ver las/ })).not.toBeInTheDocument();
    fireEvent.click(openers[0]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/1 \/ 3/)).toBeInTheDocument();
    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(within(dialog).getByText(/2 \/ 3/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('"Todas" shows a featured selection and opens all photos in the lightbox', async () => {
    await renderApp();
    expect(screen.getAllByRole('button', { name: /^Ampliar:/ })).toHaveLength(5);
    fireEvent.click(screen.getByRole('button', { name: 'Ver las 15 fotos' }));
    expect(within(await screen.findByRole('dialog')).getByText(/1 \/ 15/)).toBeInTheDocument();
  });

  it('direct booking: check availability → contact details → pending request (never a confirmed reservation)', async () => {
    await renderApp();
    fillStay(addDays(today, 30), addDays(today, 33));
    expect(await screen.findByText('¡Hay disponibilidad!')).toBeInTheDocument();
    expect(screen.getByText(/Disponibilidad orientativa/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar con la solicitud' }));

    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.getByText('Ingresá tu nombre.')).toBeInTheDocument();
    expect(screen.getByText('Necesitamos tu permiso para responderte.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nombre y apellido'), { target: { value: 'Ana García' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(await screen.findByText('Recibimos tu solicitud')).toBeInTheDocument();
    expect(screen.getByText(/Todavía no es una reserva confirmada/)).toBeInTheDocument();
    expect(screen.getByText(/^DEMO-/)).toBeInTheDocument();
  });

  it('shows unavailability and field validation', async () => {
    await renderApp();
    fillStay(addDays(today, 7), addDays(today, 9)); // overlaps the simulated booking
    expect(await screen.findByText('Esas fechas ya están ocupadas.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continuar con la solicitud' })).not.toBeInTheDocument();

    fillStay(addDays(today, 40), addDays(today, 40));
    expect(await screen.findByText('La salida tiene que ser posterior a la llegada.')).toBeInTheDocument();
    expect(screen.getByLabelText('Salida')).toHaveAttribute('aria-invalid', 'true');
  });

  it('falls back to WhatsApp when online requests are not enabled yet', async () => {
    const notReady: PropertyApi = {
      ...api(),
      checkAvailability: async () => {
        throw new PropertyApiError('not_supported', '404');
      },
    };
    await renderApp({ api: notReady });
    fillStay(addDays(today, 30), addDays(today, 33));
    expect(await screen.findByText(/todavía no están habilitadas/)).toBeInTheDocument();
  });

  it('shows a retry screen when the site cannot load', async () => {
    let fail = true;
    const flaky: PropertyApi = { ...api(), getSite: async () => (fail ? Promise.reject(new Error('down')) : api().getSite()) };
    render(<App api={flaky} showPlaceholders />);
    expect(await screen.findByText('No pudimos cargar el sitio')).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});

describe('booking reducer', () => {
  it('cannot skip from an unavailable result to the request form', () => {
    const state = bookingReducer(
      { step: 'checking' },
      { type: 'checked', query: { checkIn: '2026-12-01', checkOut: '2026-12-03', guests: 2 }, availability: { status: 'unavailable', nights: 2, checkedAt: '', reason: 'booked' } },
    );
    expect(bookingReducer(state, { type: 'continue' })).toBe(state);
  });
});

describe('navigation', () => {
  it('only links to sections that are rendered', async () => {
    render(<App api={api()} showPlaceholders={false} />);
    await screen.findByRole('heading', { level: 1 });
    const links = within(screen.getByRole('navigation', { name: 'Principal' })).getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(links).toEqual(['#alojamiento', '#preguntas']);
    for (const href of links) expect(document.querySelector(href!)).not.toBeNull();
  });
});
