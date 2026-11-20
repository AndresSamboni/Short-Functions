import { lazy } from 'react';
import { Combine, FlaskConical } from 'lucide-react';
import type { ToolRegistry } from '@/types/tool';

function SampleTool() {
  return <p>Sample tool content</p>;
}

/**
 * Test-only registry with one available tool (no real tool is available yet in spec 001).
 * Reuses existing translation keys so the i18n parity rules still hold.
 */
export const fixtureRegistry: ToolRegistry = [
  {
    id: 'sample-tool',
    route: '/tools/sample-tool',
    titleKey: 'imagesToPdf.title',
    descriptionKey: 'imagesToPdf.description',
    icon: FlaskConical,
    acceptedTypes: [{ mime: 'image/png', extensions: ['.png'] }],
    status: 'available',
    component: lazy(() => Promise.resolve({ default: SampleTool })),
  },
  {
    id: 'merge-pdf',
    route: '/tools/merge-pdf',
    titleKey: 'mergePdf.title',
    descriptionKey: 'mergePdf.description',
    icon: Combine,
    acceptedTypes: [{ mime: 'application/pdf', extensions: ['.pdf'] }],
    status: 'coming-soon',
  },
];
