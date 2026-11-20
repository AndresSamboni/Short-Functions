import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';

describe('Footer', () => {
  it('shows the application name and version on every page', async () => {
    renderApp();
    expect(await screen.findByText('Short Functions v1.2.3')).toBeInTheDocument();
  });

  it('is present on the not-found page too', async () => {
    renderApp({ route: '/unknown' });
    expect(await screen.findByText('Short Functions v1.2.3')).toBeInTheDocument();
  });
});
