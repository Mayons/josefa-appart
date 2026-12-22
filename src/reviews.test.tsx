import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import type { PublicSite, ReviewsSummary } from './domain/types';
import { createMockProvider } from './services/property-api/mock-provider';
import type { PropertyApi } from './services/property-api';
import { stayMonthLabel } from './sections/Reviews';

const comment = (i: number) => ({ id: `r${i}`, rating: 5, comment: `Comentario ${i}`, authorName: `Huésped ${i}`, stayMonth: '2026-11', createdAt: '2026-12-01T10:00:00Z' });

const REVIEWS: ReviewsSummary = {
  count: 23,
  average: 4.8,
  distribution: { '5': 19, '4': 3, '3': 1, '2': 0, '1': 0 },
  items: [
    { id: 'a', rating: 5, comment: 'Impecable, la cama comodísima.\nVolveremos.', authorName: 'Laura G.', stayMonth: '2026-11', createdAt: '2026-11-20T10:00:00Z', hostReply: '¡Gracias Laura, los esperamos!' },
    { id: 'b', rating: 4, comment: 'Muy lindo y bien ubicado.', authorName: 'Pedro', stayMonth: '2026-10', createdAt: '2026-10-20T10:00:00Z' },
  ],
};

/** The mock site plus whatever reviews Lita would send. */
function apiWith(reviews?: ReviewsSummary): PropertyApi {
  const base = createMockProvider({ latencyMs: 0 });
  return { ...base, name: base.name, getSite: async (): Promise<PublicSite> => ({ ...(await base.getSite()), ...(reviews ? { reviews } : {}) }) };
}

async function renderApp(reviews?: ReviewsSummary) {
  render(<App api={apiWith(reviews)} showPlaceholders={false} />);
  await screen.findByRole('heading', { level: 1 });
}

describe('reviews on the homepage', () => {
  it('shows the rating and number of reviews in the hero, linking to the section', async () => {
    await renderApp(REVIEWS);
    const badge = screen.getByRole('link', { name: 'Calificación 4,8 de 5 según 23 reseñas. Ver reseñas' });
    expect(badge).toHaveAttribute('href', '#resenas');
    expect(within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', { name: 'Reseñas' })).toHaveAttribute('href', '#resenas');
  });

  it('lists the chosen comments with the summary of all reviews', async () => {
    await renderApp(REVIEWS);
    const section = screen.getByRole('region', { name: 'Lo que dicen nuestros huéspedes' });
    expect(within(section).getByText('4,8 de 5')).toBeInTheDocument();
    expect(within(section).getByText(/23 reseñas/)).toBeInTheDocument();
    expect(within(section).getByRole('img', { name: '4,8 de 5 estrellas' })).toBeInTheDocument();
    expect(within(section).getByLabelText('5 estrellas: 19')).toBeInTheDocument();
    expect(within(section).getByText(/Impecable, la cama comodísima/)).toBeInTheDocument();
    expect(within(section).getByText('Laura G.')).toBeInTheDocument();
    expect(within(section).getByText(/Se alojó en noviembre de 2026/)).toBeInTheDocument();
    expect(within(section).getByText('¡Gracias Laura, los esperamos!')).toBeInTheDocument();
    expect(within(section).getAllByRole('article')).toHaveLength(2);
  });

  it('shows the summary even when no comment was chosen yet', async () => {
    await renderApp({ ...REVIEWS, count: 3, average: 4.7, items: [] });
    const section = screen.getByRole('region', { name: 'Lo que dicen nuestros huéspedes' });
    expect(within(section).getByText(/3 reseñas/)).toBeInTheDocument();
    expect(within(section).queryAllByRole('article')).toHaveLength(0);
  });

  it('pages long lists', async () => {
    await renderApp({ ...REVIEWS, items: Array.from({ length: 9 }, (_, i) => comment(i)) });
    const section = screen.getByRole('region', { name: 'Lo que dicen nuestros huéspedes' });
    expect(within(section).getAllByRole('article')).toHaveLength(6);
    fireEvent.click(within(section).getByRole('button', { name: 'Ver más reseñas (3)' }));
    expect(within(section).getAllByRole('article')).toHaveLength(9);
    expect(within(section).getByRole('button', { name: 'Ver menos' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('hides everything when there are no reviews (or the host hides them)', async () => {
    await renderApp(undefined);
    expect(screen.queryByRole('region', { name: 'Lo que dicen nuestros huéspedes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Ver reseñas/ })).not.toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Principal' })).queryByRole('link', { name: 'Reseñas' })).not.toBeInTheDocument();
  });

  it('formats the stay month', () => {
    expect(stayMonthLabel('2026-01')).toBe('enero de 2026');
    expect(stayMonthLabel('nope')).toBe('');
  });
});
