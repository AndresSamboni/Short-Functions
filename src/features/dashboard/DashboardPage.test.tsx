import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixtureRegistry } from '@/test/fixtures/registry.fixture';
import { renderApp } from '@/test/render';

const cardNames = () =>
  within(screen.getByTestId('tool-grid'))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('[data-slot="tool-title"]')?.textContent);

describe('DashboardPage', () => {
  it('shows the welcome header with the local-processing message', () => {
    renderApp();
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tus herramientas de archivos, en un solo lugar',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Todo se procesa en tu computadora: tus archivos nunca salen de ella.'),
    ).toBeInTheDocument();
  });

  it('renders the six registry tools in order; only Images to PDF is available', () => {
    renderApp();
    expect(cardNames()).toEqual([
      'Imágenes a PDF',
      'Unir PDF',
      'Dividir PDF',
      'Comprimir PDF',
      'PDF a imágenes',
      'Rotar y reordenar páginas',
    ]);
    expect(screen.getAllByText('Próximamente')).toHaveLength(5);
    expect(screen.getAllByRole('link', { name: /PDF/ }).map((link) => link.textContent)).toEqual([
      expect.stringMatching(/^Imágenes a PDF/),
    ]);
  });

  it('opens an available tool from the dashboard (registry-driven routes)', async () => {
    const user = userEvent.setup();
    renderApp({ registry: fixtureRegistry });
    await user.click(screen.getByRole('link', { name: /^Imágenes a PDF/ }));
    expect(await screen.findByText('Sample tool content')).toBeInTheDocument();
  });

  it('works in English', () => {
    renderApp({ language: 'en' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Your file tools, all in one place',
    );
    expect(screen.getAllByText('Coming soon')).toHaveLength(5);
  });
});

describe('Dashboard search', () => {
  it('filters cards ignoring case and accents', async () => {
    const user = userEvent.setup();
    renderApp();
    const search = screen.getByRole('searchbox', { name: 'Buscar herramientas' });

    await user.type(search, 'IMAGENES');
    expect(cardNames()).toEqual(['Imágenes a PDF', 'PDF a imágenes']);

    await user.clear(search);
    await user.type(search, 'unir');
    expect(cardNames()).toEqual(['Unir PDF']);
  });

  it('announces the number of results', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.type(screen.getByRole('searchbox'), 'comprimir');
    expect(screen.getByRole('status')).toHaveTextContent('1 herramienta encontrada');
  });

  it('shows an empty state with a clear action', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.type(screen.getByRole('searchbox'), 'xyz');
    expect(screen.queryByTestId('tool-grid')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'No encontramos herramientas' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('0 herramientas encontradas');

    const emptyState = screen.getByRole('heading', { name: 'No encontramos herramientas' })
      .parentElement as HTMLElement;
    await user.click(within(emptyState).getByRole('button', { name: 'Limpiar búsqueda' }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(cardNames()).toHaveLength(6);
  });

  it('treats a whitespace-only query as empty', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.type(screen.getByRole('searchbox'), '   ');
    expect(cardNames()).toHaveLength(6);
  });

  it('focuses the search with Ctrl+K and clears it with Esc', async () => {
    const user = userEvent.setup();
    renderApp();
    const search = screen.getByRole('searchbox');
    expect(search).not.toHaveFocus();

    await user.keyboard('{Control>}k{/Control}');
    expect(search).toHaveFocus();

    await user.type(search, 'pdf');
    await user.keyboard('{Escape}');
    expect(search).toHaveValue('');
    expect(cardNames()).toHaveLength(6);
  });

  it('ignores Ctrl+K while a dialog is open', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Acerca de Short Functions' }));
    const dialog = await screen.findByRole('dialog');
    await user.keyboard('{Control>}k{/Control}');
    expect(screen.getByRole('searchbox', { hidden: true })).not.toHaveFocus();
    expect(dialog).toBeInTheDocument();
  });

  it('re-applies the filter when the language changes', async () => {
    const user = userEvent.setup();
    const { i18n } = renderApp();
    await user.type(screen.getByRole('searchbox'), 'merge');
    expect(screen.queryByTestId('tool-grid')).not.toBeInTheDocument();

    await act(() => i18n.changeLanguage('en'));
    expect(cardNames()).toEqual(['Merge PDFs']);
  });
});
