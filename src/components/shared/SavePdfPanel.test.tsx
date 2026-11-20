import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { SavePdfPanel } from './SavePdfPanel';

const DATA = new TextEncoder().encode('%PDF-1.7');

function setup() {
  const onSaved = vi.fn();
  renderWithProviders(
    <SavePdfPanel data={DATA} defaultName="images-20261119-1530.pdf" onSaved={onSaved} />,
    { language: 'en' },
  );
  return {
    onSaved,
    field: screen.getByRole('textbox', { name: 'File name' }),
    download: screen.getByRole('button', { name: 'Download' }),
    savePdf: vi.mocked(window.shortFunctions.files.savePdf),
  };
}

describe('SavePdfPanel', () => {
  it('pre-fills the name and saves with the .pdf extension enforced', async () => {
    const user = userEvent.setup();
    const { field, download, savePdf, onSaved } = setup();
    expect(field).toHaveValue('images-20261119-1530.pdf');
    savePdf.mockResolvedValueOnce({ status: 'saved', fileName: 'trip.pdf' });

    await user.clear(field);
    await user.type(field, 'trip');
    await user.click(download);
    expect(savePdf).toHaveBeenCalledWith({ fileName: 'trip.pdf', data: DATA });
    expect(onSaved).toHaveBeenCalledWith('trip.pdf');
  });

  it('shows inline errors and disables Download for invalid names', async () => {
    const user = userEvent.setup();
    const { field, download } = setup();
    await user.clear(field);
    expect(screen.getByText('Type a name for the file.')).toBeInTheDocument();
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Type a name for the file.');
    expect(download).toBeDisabled();

    await user.type(field, 'a?b');
    expect(screen.getByText(/cannot contain these characters/)).toBeInTheDocument();
    expect(download).toBeDisabled();
  });

  it('does nothing visible when the dialog is cancelled', async () => {
    const user = userEvent.setup();
    const { download, savePdf, onSaved } = setup();
    savePdf.mockResolvedValueOnce({ status: 'cancelled' });
    await user.click(download);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(download).toBeEnabled();
  });

  it('shows an error dialog when the file cannot be written', async () => {
    const user = userEvent.setup();
    const { download, savePdf, onSaved } = setup();
    savePdf.mockResolvedValueOnce({ status: 'failed', reason: 'busy' });
    await user.click(download);
    const dialog = await screen.findByRole('dialog', { name: 'The PDF could not be saved' });
    expect(dialog).toHaveTextContent('The file is open in another application.');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
