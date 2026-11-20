import { configure, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/render';

const mocks = vi.hoisted(() => ({
  probe: vi.fn(),
  startGeneration: vi.fn(),
  loadPdf: vi.fn(),
}));

vi.mock('@/lib/image-probe', () => ({
  createImageProbe: () => ({ probe: mocks.probe, dispose: vi.fn() }),
}));
vi.mock('./lib/generation-client', () => ({ startGeneration: mocks.startGeneration }));
vi.mock('@/lib/pdf-render', () => ({ loadPdf: mocks.loadPdf }));

// Full-app renders with dialogs can exceed the default 1 s on a busy machine.
configure({ asyncUtilTimeout: 4000 });

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0, 0, 0, 0, 0, 0];
const png = (name: string) => new File([new Uint8Array(PNG)], name, { type: 'image/png' });
const jpg = (name: string) => new File([new Uint8Array(JPEG)], name, { type: 'image/jpeg' });
const PDF = new TextEncoder().encode('%PDF-1.7');

function setup() {
  // Files are re-validated by the app, so the picker's `accept` filter is not applied here.
  const user = userEvent.setup({ applyAccept: false });
  renderApp({ route: '/tools/images-to-pdf', language: 'en' });
  const upload = async (...files: File[]) => {
    await user.upload(await screen.findByTestId('file-input'), files);
  };
  const names = () =>
    within(screen.getByRole('list', { name: 'Images' }))
      .getAllByRole('article')
      .map((card) => card.querySelector('p[title]')?.textContent);
  return { user, upload, names };
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:thumbnail');
  URL.revokeObjectURL = vi.fn();
  mocks.probe
    .mockReset()
    .mockImplementation((_id: string, file: File) =>
      Promise.resolve(
        file.name.startsWith('corrupt')
          ? { ok: false }
          : { ok: true, width: 640, height: 480, thumbnail: new Blob() },
      ),
    );
  mocks.startGeneration.mockReset().mockImplementation((images: unknown[]) => ({
    result: Promise.resolve({ ok: true, pdf: PDF, pageCount: images.length }),
    cancel: vi.fn(),
  }));
  mocks.loadPdf.mockReset().mockResolvedValue({
    pageCount: 2,
    pageSize: vi.fn().mockResolvedValue({ width: 640, height: 480 }),
    renderPage: vi.fn().mockResolvedValue(undefined),
    destroy: vi.fn(),
  });
});

describe('ImagesToPdfPage — loading images', () => {
  it('starts with the drop zone and a disabled Create PDF button', async () => {
    setup();
    expect(await screen.findByText('Drag your images here')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create PDF' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Create PDF' })).toHaveAccessibleDescription(
      'Add at least one image to create the PDF.',
    );
  });

  it('adds valid images as cards with thumbnails and rejects invalid files', async () => {
    const { upload, names } = setup();
    await upload(png('a.png'), new File(['GIF89a'], 'b.gif', { type: 'image/gif' }), jpg('c.jpg'));

    expect(await screen.findByRole('img', { name: 'Image 2 of 2: c.jpg' })).toBeInTheDocument();
    expect(names()).toEqual(['a.png', 'c.jpg']);
    expect(screen.getByTestId('image-count')).toHaveTextContent('2 images');
    expect(screen.getAllByText(/640 × 480 px/)).toHaveLength(2);
    expect(screen.getByRole('alert')).toHaveTextContent('b.gif: unsupported format');
    expect(screen.getByTestId('live-announcer')).toHaveTextContent('2 images added.');
    expect(screen.getByRole('button', { name: 'Create PDF' })).toBeEnabled();
  });

  it('reports unreadable images and removes them from the list', async () => {
    const { user, upload, names } = setup();
    await upload(png('ok.png'), jpg('corrupt.jpg'));
    const dialog = await screen.findByRole('dialog', { name: '1 image could not be read' });
    expect(dialog).toHaveTextContent('corrupt.jpg — damaged or unreadable image');
    await user.click(within(dialog).getByRole('button', { name: 'Got it' }));
    await waitFor(() => expect(names()).toEqual(['ok.png']));
  });
});

describe('ImagesToPdfPage — ordering', () => {
  it('moves, reverses, sorts by name and keeps focus on the moved card', async () => {
    const { user, upload, names } = setup();
    await upload(png('img10.png'), png('img2.png'), png('img1.png'));
    await screen.findByRole('img', { name: 'Image 3 of 3: img1.png' });

    const moveAfter = screen.getByRole('button', { name: 'Move after: img10.png' });
    await user.click(moveAfter);
    expect(names()).toEqual(['img2.png', 'img10.png', 'img1.png']);
    expect(screen.getByRole('button', { name: 'Move after: img10.png' })).toHaveFocus();
    expect(screen.getByTestId('live-announcer')).toHaveTextContent(
      'img10.png is now at position 2 of 3.',
    );

    await user.click(screen.getByRole('button', { name: 'Sort by name' }));
    expect(names()).toEqual(['img1.png', 'img2.png', 'img10.png']);
    await user.click(screen.getByRole('button', { name: 'Reverse order' }));
    expect(names()).toEqual(['img10.png', 'img2.png', 'img1.png']);
  });

  it('removes a card and moves focus to the next one', async () => {
    const { user, upload, names } = setup();
    await upload(png('a.png'), png('b.png'));
    await screen.findByRole('img', { name: 'Image 2 of 2: b.png' });
    await user.click(screen.getByRole('button', { name: 'Remove: a.png' }));
    expect(names()).toEqual(['b.png']);
    expect(screen.getByRole('button', { name: 'Remove: b.png' })).toHaveFocus();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it('clears the list only after confirmation', async () => {
    const { user, upload } = setup();
    await upload(png('a.png'), png('b.png'));
    await screen.findByRole('img', { name: 'Image 2 of 2: b.png' });

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await user.click(await screen.findByRole('button', { name: 'Remove all' }));
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Select images' })).toHaveFocus(),
    );
  });
});

describe('ImagesToPdfPage — generating and saving', () => {
  it('creates the PDF in list order, shows the result, goes back and saves', async () => {
    const { user, upload } = setup();
    await upload(png('a.png'), jpg('b.jpg'));
    await screen.findByRole('img', { name: 'Image 2 of 2: b.jpg' });

    await user.click(screen.getByRole('button', { name: 'Create PDF' }));
    const [images, options] = mocks.startGeneration.mock.calls[0] as [
      { name: string; format: string }[],
      unknown,
    ];
    expect(images.map((image) => [image.name, image.format])).toEqual([
      ['a.png', 'png'],
      ['b.jpg', 'jpeg'],
    ]);
    expect(options).toEqual({ mode: 'fit' });

    const heading = await screen.findByRole('heading', { name: 'Your PDF is ready' });
    expect(heading).toHaveFocus();
    expect(screen.getByTestId('result-pages')).toHaveTextContent('2 pages');
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
    expect((screen.getByRole('textbox', { name: 'File name' }) as HTMLInputElement).value).toMatch(
      /^images-\d{8}-\d{4}\.pdf$/,
    );

    await user.click(screen.getByRole('button', { name: 'Back to list' }));
    expect(screen.getByRole('button', { name: 'Create PDF' })).toHaveFocus();
    expect(screen.getAllByRole('article')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Create PDF' }));
    await screen.findByRole('heading', { name: 'Your PDF is ready' });
    vi.mocked(window.shortFunctions.files.savePdf).mockResolvedValueOnce({
      status: 'saved',
      fileName: 'out.pdf',
    });
    await user.click(screen.getByRole('button', { name: 'Download' }));

    expect(await screen.findByText('PDF saved: out.pdf')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Select images' })).toHaveFocus(),
    );
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows progress and disables the list while generating', async () => {
    const { user, upload } = setup();
    let finish: (value: unknown) => void = () => undefined;
    mocks.startGeneration.mockImplementation(
      (_images: unknown, _options: unknown, onProgress: (done: number, total: number) => void) => {
        onProgress(1, 2);
        return { result: new Promise((resolve) => (finish = resolve)), cancel: vi.fn() };
      },
    );
    await upload(png('a.png'), png('b.png'));
    await screen.findByRole('img', { name: 'Image 2 of 2: b.png' });
    await user.click(screen.getByRole('button', { name: 'Create PDF' }));

    const bar = screen.getByRole('progressbar', { name: 'PDF creation progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByText('Processing image 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove: a.png' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add more images' })).toBeDisabled();

    finish({ ok: true, pdf: PDF, pageCount: 2 });
    expect(await screen.findByRole('heading', { name: 'Your PDF is ready' })).toBeInTheDocument();
  });

  it('removes images that fail during generation and reports them', async () => {
    const { user, upload, names } = setup();
    mocks.startGeneration.mockImplementation((images: { id: string; name: string }[]) => ({
      result: Promise.resolve({ ok: false, failures: [images[1]] }),
      cancel: vi.fn(),
    }));
    await upload(png('a.png'), png('b.png'));
    await screen.findByRole('img', { name: 'Image 2 of 2: b.png' });
    await user.click(screen.getByRole('button', { name: 'Create PDF' }));

    const dialog = await screen.findByRole('dialog', { name: '1 image could not be read' });
    expect(dialog).toHaveTextContent('b.png');
    await user.click(within(dialog).getByRole('button', { name: 'Got it' }));
    expect(names()).toEqual(['a.png']);
    expect(screen.getByRole('button', { name: 'Create PDF' })).toBeEnabled();
  });
});
