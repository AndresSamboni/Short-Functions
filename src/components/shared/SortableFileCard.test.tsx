import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { SortableFileCard } from './SortableFileCard';

const handle = { setActivator: vi.fn(), activatorProps: {}, isDragging: false };

function setup(props: Partial<Parameters<typeof SortableFileCard>[0]> = {}) {
  const callbacks = { onMoveBefore: vi.fn(), onMoveAfter: vi.fn(), onRemove: vi.fn() };
  renderWithProviders(
    <SortableFileCard
      position={2}
      total={3}
      name="a-very-long-photo-name.jpg"
      meta={['2.4 MB', '1920 × 1080 px']}
      thumbnailAlt="Image 2 of 3: a-very-long-photo-name.jpg"
      thumbnailUrl="blob:thumb"
      handle={handle}
      {...callbacks}
      {...props}
    />,
    { language: 'en' },
  );
  return callbacks;
}

describe('SortableFileCard', () => {
  it('shows the thumbnail with its text alternative, position, name and metadata', () => {
    setup();
    expect(
      screen.getByRole('img', { name: 'Image 2 of 3: a-very-long-photo-name.jpg' }),
    ).toHaveAttribute('src', 'blob:thumb');
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('a-very-long-photo-name.jpg')).toHaveAttribute(
      'title',
      'a-very-long-photo-name.jpg',
    );
    expect(screen.getByText('2.4 MB · 1920 × 1080 px')).toBeInTheDocument();
    // The thumbnail is the drag handle and is named by the image's alt text.
    expect(
      screen.getByRole('button', { name: 'Image 2 of 3: a-very-long-photo-name.jpg' }),
    ).toBeInTheDocument();
  });

  it('shows a loading placeholder that still names the image', () => {
    setup({ thumbnailUrl: undefined });
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Image 2 of 3: a-very-long-photo-name.jpg/ }),
    ).toHaveTextContent('Preparing preview…');
  });

  it('calls the move and remove actions, named with the file name', async () => {
    const user = userEvent.setup();
    const callbacks = setup();
    await user.click(
      screen.getByRole('button', { name: 'Move before: a-very-long-photo-name.jpg' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Move after: a-very-long-photo-name.jpg' }),
    );
    await user.click(screen.getByRole('button', { name: 'Remove: a-very-long-photo-name.jpg' }));
    expect(callbacks.onMoveBefore).toHaveBeenCalledOnce();
    expect(callbacks.onMoveAfter).toHaveBeenCalledOnce();
    expect(callbacks.onRemove).toHaveBeenCalledOnce();
  });

  it('disables moving past the edges', () => {
    setup({ position: 1, total: 1 });
    expect(screen.getByRole('button', { name: /^Move before/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Move after/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Remove/ })).toBeEnabled();
  });

  it('disables every action while processing', () => {
    setup({ disabled: true });
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  });
});
