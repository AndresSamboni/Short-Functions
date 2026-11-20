import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { PdfPreview } from './PdfPreview';

const mocks = vi.hoisted(() => ({ loadPdf: vi.fn() }));
vi.mock('@/lib/pdf-render', () => ({ loadPdf: mocks.loadPdf }));
const { loadPdf } = mocks;

const DATA = new TextEncoder().encode('%PDF-1.7');

describe('PdfPreview', () => {
  it('renders every page with its caption and destroys the document on unmount', async () => {
    const pdf = {
      pageCount: 3,
      pageSize: vi.fn().mockResolvedValue({ width: 200, height: 100 }),
      renderPage: vi.fn().mockResolvedValue(undefined),
      destroy: vi.fn(),
    };
    loadPdf.mockResolvedValue(pdf);
    const { unmount } = renderWithProviders(<PdfPreview data={DATA} label="PDF preview" />, {
      language: 'en',
    });

    expect(screen.getByRole('status')).toHaveTextContent('Loading preview…');
    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'PDF preview' })).toBeInTheDocument();
    expect(loadPdf).toHaveBeenCalledWith(DATA);
    unmount();
    expect(pdf.destroy).toHaveBeenCalled();
  });

  it('shows an error when the PDF cannot be loaded', async () => {
    loadPdf.mockImplementation(() => Promise.reject(new Error('broken')));
    renderWithProviders(<PdfPreview data={DATA} label="PDF preview" />, { language: 'en' });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The PDF preview could not be displayed.',
    );
  });
});
