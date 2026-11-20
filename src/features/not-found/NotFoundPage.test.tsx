import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';

describe('NotFoundPage', () => {
  it.each(['/unknown', '/tools/merge-pdf', '/tools/does-not-exist'])(
    'shows "page not found" for %s',
    (route) => {
      renderApp({ route });
      expect(
        screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
      ).toBeInTheDocument();
    },
  );

  it('returns to the dashboard', async () => {
    const user = userEvent.setup();
    renderApp({ route: '/unknown' });
    await user.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});
