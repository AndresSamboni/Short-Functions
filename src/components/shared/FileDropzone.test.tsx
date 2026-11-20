import { createEvent, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { FileDropzone } from './FileDropzone';

const ACCEPT = [
  { mime: 'image/png', extensions: ['.png'] },
  { mime: 'image/jpeg', extensions: ['.jpg', '.jpeg'] },
];

function setup(props: Partial<Parameters<typeof FileDropzone>[0]> = {}) {
  const onFiles = vi.fn();
  renderWithProviders(
    <FileDropzone
      accept={ACCEPT}
      onFiles={onFiles}
      title="Drag your images here"
      hint="PNG or JPG"
      buttonLabel="Select images"
      {...props}
    />,
    { language: 'en' },
  );
  return {
    onFiles,
    zone: screen.getByTestId('file-dropzone'),
    input: screen.getByTestId('file-input'),
  };
}

function drop(zone: HTMLElement, type: 'dragEnter' | 'drop', files: File[]) {
  const event = createEvent[type](zone);
  Object.defineProperty(event, 'dataTransfer', {
    value: { types: ['Files'], files, dropEffect: 'none' },
  });
  fireEvent(zone, event);
}

describe('FileDropzone', () => {
  it('renders the title, hint and a button that opens a filtered multi-file picker', async () => {
    const user = userEvent.setup();
    const { input } = setup();
    expect(screen.getByText('Drag your images here')).toBeInTheDocument();
    expect(screen.getByText('PNG or JPG')).toBeInTheDocument();
    expect(input).toHaveAttribute('accept', '.png,.jpg,.jpeg,image/png,image/jpeg');
    expect(input).toHaveAttribute('multiple');

    const click = vi.spyOn(input, 'click');
    await user.click(screen.getByRole('button', { name: 'Select images' }));
    expect(click).toHaveBeenCalled();
  });

  it('passes selected files and resets the input', async () => {
    const user = userEvent.setup();
    const { input, onFiles } = setup();
    const files = [new File(['a'], 'a.png', { type: 'image/png' })];
    await user.upload(input, files);
    expect(onFiles).toHaveBeenCalledWith(files);
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('highlights while dragging files and passes dropped files', () => {
    const { zone, onFiles } = setup();
    const files = [new File(['a'], 'a.jpg', { type: 'image/jpeg' })];
    drop(zone, 'dragEnter', files);
    expect(zone).toHaveAttribute('data-dragging');
    expect(screen.getByText('Drop the files to add them')).toBeInTheDocument();
    drop(zone, 'drop', files);
    expect(zone).not.toHaveAttribute('data-dragging');
    expect(onFiles).toHaveBeenCalledWith(files);
  });

  it('ignores drops and disables the button when disabled', () => {
    const { zone, onFiles } = setup({ disabled: true });
    drop(zone, 'drop', [new File(['a'], 'a.png')]);
    expect(onFiles).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Select images' })).toBeDisabled();
  });
});
