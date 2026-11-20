import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { FileRejectionAlert } from './FileRejectionAlert';

describe('FileRejectionAlert', () => {
  it('lists every rejected file with its translated reason', () => {
    renderWithProviders(
      <FileRejectionAlert
        rejections={[
          { name: 'a.gif', reason: 'unsupported' },
          { name: 'b.png', reason: 'empty' },
        ]}
        onDismiss={vi.fn()}
      />,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('No se pudieron agregar 2 archivos');
    expect(alert).toHaveTextContent('a.gif: formato no compatible');
    expect(alert).toHaveTextContent('b.png: el archivo está vacío');
  });

  it('can be dismissed and renders nothing without rejections', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { rerender } = renderWithProviders(
      <FileRejectionAlert
        rejections={[{ name: 'a.gif', reason: 'unsupported' }]}
        onDismiss={onDismiss}
      />,
      { language: 'en' },
    );
    expect(screen.getByRole('alert')).toHaveTextContent('1 file could not be added');
    await user.click(screen.getByRole('button', { name: 'Dismiss notice' }));
    expect(onDismiss).toHaveBeenCalled();

    rerender(<FileRejectionAlert rejections={[]} onDismiss={onDismiss} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
