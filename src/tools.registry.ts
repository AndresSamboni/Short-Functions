import { lazy } from 'react';
import { Combine, FileArchive, FileImage, Images, RotateCw, Scissors } from 'lucide-react';
import { IMAGE_FORMATS } from '@/features/images-to-pdf/lib/image-format';
import type { AcceptedFileType, ToolRegistry } from '@/types/tool';

const PDF: AcceptedFileType = { mime: 'application/pdf', extensions: ['.pdf'] };

/**
 * Single source of truth for the dashboard and the router (constitution VII).
 * Order here is the order on the dashboard. To add a tool, see
 * specs/001-app-shell/contracts/tool-registry.md.
 */
export const toolsRegistry: ToolRegistry = [
  {
    id: 'images-to-pdf',
    route: '/tools/images-to-pdf',
    titleKey: 'imagesToPdf.title',
    descriptionKey: 'imagesToPdf.description',
    icon: FileImage,
    acceptedTypes: IMAGE_FORMATS,
    status: 'available',
    component: lazy(() =>
      import('@/features/images-to-pdf/ImagesToPdfPage').then((module) => ({
        default: module.ImagesToPdfPage,
      })),
    ),
  },
  {
    id: 'merge-pdf',
    route: '/tools/merge-pdf',
    titleKey: 'mergePdf.title',
    descriptionKey: 'mergePdf.description',
    icon: Combine,
    acceptedTypes: [PDF],
    status: 'coming-soon',
  },
  {
    id: 'split-pdf',
    route: '/tools/split-pdf',
    titleKey: 'splitPdf.title',
    descriptionKey: 'splitPdf.description',
    icon: Scissors,
    acceptedTypes: [PDF],
    status: 'coming-soon',
  },
  {
    id: 'compress-pdf',
    route: '/tools/compress-pdf',
    titleKey: 'compressPdf.title',
    descriptionKey: 'compressPdf.description',
    icon: FileArchive,
    acceptedTypes: [PDF],
    status: 'coming-soon',
  },
  {
    id: 'pdf-to-images',
    route: '/tools/pdf-to-images',
    titleKey: 'pdfToImages.title',
    descriptionKey: 'pdfToImages.description',
    icon: Images,
    acceptedTypes: [PDF],
    status: 'coming-soon',
  },
  {
    id: 'organize-pages',
    route: '/tools/organize-pages',
    titleKey: 'organizePages.title',
    descriptionKey: 'organizePages.description',
    icon: RotateCw,
    acceptedTypes: [PDF],
    status: 'coming-soon',
  },
];
