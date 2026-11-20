import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixtureRegistry } from '@/test/fixtures/registry.fixture';
import { renderApp } from '@/test/render';

const openSampleTool = () => renderApp({ route: '/tools/sample-tool', registry: fixtureRegistry });

describe('ToolPageLayout', () => {
  it('shows the back button, breadcrumb and tool header above the tool content', async () => {
    openSampleTool();
    expect(await screen.findByText('Sample tool content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toBeInTheDocument();

    const breadcrumb = screen.getByRole('navigation', { name: 'Ruta de navegación' });
    expect(within(breadcrumb).getByRole('link', { name: 'Inicio' })).toBeInTheDocument();
    expect(within(breadcrumb).getByText('Imágenes a PDF')).toHaveAttribute('aria-current', 'page');

    expect(screen.getByRole('heading', { level: 1, name: 'Imágenes a PDF' })).toBeInTheDocument();
    expect(
      screen.getByText('Convierte imágenes PNG, JPG o WEBP en un único PDF.'),
    ).toBeInTheDocument();
  });

  it('returns home with the back button', async () => {
    const user = userEvent.setup();
    openSampleTool();
    await user.click(await screen.findByRole('link', { name: 'Volver al inicio' }));
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });

  it('returns home with the breadcrumb', async () => {
    const user = userEvent.setup();
    openSampleTool();
    await user.click(await screen.findByRole('link', { name: 'Inicio' }));
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });

  it('returns home with the title-bar logo', async () => {
    const user = userEvent.setup();
    openSampleTool();
    await user.click(await screen.findByRole('link', { name: 'Short Functions: ir al inicio' }));
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});
