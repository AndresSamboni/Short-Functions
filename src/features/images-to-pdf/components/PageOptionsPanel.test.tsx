import { useState } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { DEFAULT_PAGE_OPTIONS, type PageOptions } from '../lib/page-layout';
import { PageOptionsPanel } from './PageOptionsPanel';

function Harness({ onChange }: { onChange(options: PageOptions): void }) {
  const [options, setOptions] = useState<PageOptions>(DEFAULT_PAGE_OPTIONS);
  return (
    <PageOptionsPanel
      options={options}
      onChange={(next) => {
        setOptions(next);
        onChange(next);
      }}
    />
  );
}

describe('PageOptionsPanel', () => {
  it('defaults to fit to image and hides the fixed-size controls', () => {
    renderWithProviders(<Harness onChange={vi.fn()} />, { language: 'en' });
    expect(screen.getByRole('radio', { name: /Fit to image/ })).toBeChecked();
    expect(screen.queryByRole('radiogroup', { name: 'Size' })).not.toBeInTheDocument();
  });

  it('switches to fixed size with A4, portrait and normal margins by default', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />, { language: 'en' });
    await user.click(screen.getByRole('radio', { name: /Fixed size/ }));
    expect(onChange).toHaveBeenLastCalledWith({
      mode: 'fixed',
      size: 'a4',
      orientation: 'portrait',
      margin: { preset: 'normal' },
    });
    expect(screen.getByRole('radio', { name: 'A4' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Portrait' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Normal (20 mm)' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'Letter' }));
    await user.click(screen.getByRole('radio', { name: 'Landscape' }));
    await user.click(screen.getByRole('radio', { name: 'Small (10 mm)' }));
    expect(onChange).toHaveBeenLastCalledWith({
      mode: 'fixed',
      size: 'letter',
      orientation: 'landscape',
      margin: { preset: 'small' },
    });
  });

  it('validates the custom margin (0–50 mm, comma or dot decimals)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />, { language: 'en' });
    await user.click(screen.getByRole('radio', { name: /Fixed size/ }));
    await user.click(screen.getByRole('radio', { name: 'Custom' }));
    const field = screen.getByRole('textbox', { name: 'Custom margin (mm)' });
    expect(field).toHaveValue('20');

    await user.clear(field);
    await user.type(field, '60');
    expect(screen.getByText('Enter a value between 0 and 50 mm.')).toBeInTheDocument();
    expect(field).toHaveAttribute('aria-invalid', 'true');

    await user.clear(field);
    await user.type(field, '12,5');
    expect(screen.queryByText('Enter a value between 0 and 50 mm.')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ margin: { preset: 'custom', mm: 12.5 } }),
    );
  });

  it('remembers the fixed choices when switching back from fit to image', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithProviders(<Harness onChange={onChange} />, { language: 'en' });
    await user.click(screen.getByRole('radio', { name: /Fixed size/ }));
    await user.click(screen.getByRole('radio', { name: 'Letter' }));
    await user.click(screen.getByRole('radio', { name: /Fit to image/ }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: 'fit' });
    await user.click(screen.getByRole('radio', { name: /Fixed size/ }));
    expect(screen.getByRole('radio', { name: 'Letter' })).toBeChecked();
  });
});
