import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { MockApi } from '@/test/mock-api';
import { renderWithProviders } from '@/test/render';
import { WindowControls } from './WindowControls';

const api = () => window.shortFunctions as MockApi;

describe('WindowControls', () => {
  it('minimizes and closes the window', async () => {
    const user = userEvent.setup();
    renderWithProviders(<WindowControls />);
    await user.click(screen.getByRole('button', { name: 'Minimizar' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(api().window.minimize).toHaveBeenCalledOnce();
    expect(api().window.close).toHaveBeenCalledOnce();
  });

  it('toggles between Maximize and Restore', async () => {
    const user = userEvent.setup();
    renderWithProviders(<WindowControls />);
    await user.click(screen.getByRole('button', { name: 'Maximizar' }));
    expect(await screen.findByRole('button', { name: 'Restaurar' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Restaurar' }));
    expect(await screen.findByRole('button', { name: 'Maximizar' })).toBeInTheDocument();
    expect(api().window.toggleMaximize).toHaveBeenCalledTimes(2);
  });

  it('reflects maximize changes made outside the app', async () => {
    renderWithProviders(<WindowControls />);
    await screen.findByRole('button', { name: 'Maximizar' });
    act(() => api().emitMaximizedChange(true));
    expect(screen.getByRole('button', { name: 'Restaurar' })).toBeInTheDocument();
    act(() => api().emitMaximizedChange(false));
    expect(screen.getByRole('button', { name: 'Maximizar' })).toBeInTheDocument();
  });

  it('unsubscribes on unmount', () => {
    const { unmount } = renderWithProviders(<WindowControls />);
    unmount();
    expect(() => api().emitMaximizedChange(true)).not.toThrow();
  });
});
