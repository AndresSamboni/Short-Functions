import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';

describe('AboutDialog', () => {
  it('shows name, version and privacy note', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Acerca de Short Functions' }));
    const dialog = await screen.findByRole('dialog', { name: 'Short Functions' });
    expect(await within(dialog).findByText('Versión 1.2.3')).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Todos los archivos se procesan en tu computadora. Nada se envía a internet.',
      ),
    ).toBeInTheDocument();
  });

  it('closes with Esc and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    renderApp();
    const trigger = screen.getByRole('button', { name: 'Acerca de Short Functions' });
    await user.click(trigger);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes with the close button', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Acerca de Short Functions' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps focus inside the dialog', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Acerca de Short Functions' }));
    const dialog = await screen.findByRole('dialog');
    for (let i = 0; i < 5; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });
});
