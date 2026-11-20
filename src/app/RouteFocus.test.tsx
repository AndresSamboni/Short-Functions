import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixtureRegistry } from '@/test/fixtures/registry.fixture';
import { renderApp } from '@/test/render';

describe('RouteFocus', () => {
  it('does not steal focus on the first render', () => {
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });

  it('moves focus to the new page heading after navigation', async () => {
    const user = userEvent.setup();
    renderApp({ registry: fixtureRegistry });

    await user.click(screen.getByRole('link', { name: /^Imágenes a PDF/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Imágenes a PDF' })).toHaveFocus();

    await user.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Tus herramientas de archivos, en un solo lugar',
      }),
    ).toHaveFocus();
  });
});
