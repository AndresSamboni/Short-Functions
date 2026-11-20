import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockPrefersDark } from '@/test/media';
import { renderWithProviders } from '@/test/render';
import { ThemeSwitch } from './ThemeSwitch';

describe('ThemeSwitch', () => {
  it('follows the OS preference when nothing is saved', () => {
    mockPrefersDark(true);
    renderWithProviders(<ThemeSwitch />);
    expect(screen.getByRole('switch', { name: 'Tema oscuro' })).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
  });

  it('starts light when the OS is light', () => {
    renderWithProviders(<ThemeSwitch />);
    expect(screen.getByRole('switch', { name: 'Tema oscuro' })).not.toBeChecked();
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('toggles the theme and persists the choice', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeSwitch />);
    const toggle = screen.getByRole('switch', { name: 'Tema oscuro' });

    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('sf.theme')).toBe('dark');

    await user.keyboard(' ');
    expect(toggle).not.toBeChecked();
    expect(window.localStorage.getItem('sf.theme')).toBe('light');
  });

  it('prefers the saved choice over the OS', () => {
    mockPrefersDark(true);
    window.localStorage.setItem('sf.theme', 'light');
    renderWithProviders(<ThemeSwitch />);
    expect(screen.getByRole('switch')).not.toBeChecked();
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
