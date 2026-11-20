import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fixtureRegistry } from '@/test/fixtures/registry.fixture';
import { renderApp } from '@/test/render';

describe('LanguageToggle', () => {
  it('switches the whole interface between Spanish and English and persists it', async () => {
    const user = userEvent.setup();
    renderApp();
    expect(document.documentElement.lang).toBe('es');

    const toggle = screen.getByRole('button', { name: 'Idioma: ES. Cambiar a inglés' });
    expect(toggle).toHaveTextContent('ES');
    await user.click(toggle);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Your file tools, all in one place',
    );
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem('sf.language')).toBe('en');

    await user.click(screen.getByRole('button', { name: 'Language: EN. Switch to Spanish' }));
    expect(document.documentElement.lang).toBe('es');
    expect(window.localStorage.getItem('sf.language')).toBe('es');
  });

  it('keeps the current page when the language changes', async () => {
    const user = userEvent.setup();
    renderApp({ route: '/tools/sample-tool', registry: fixtureRegistry });
    await screen.findByText('Sample tool content');
    await user.click(screen.getByRole('button', { name: /Cambiar a inglés/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Images to PDF' })).toBeInTheDocument();
    expect(screen.getByText('Sample tool content')).toBeInTheDocument();
  });
});
