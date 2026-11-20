import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { fixtureRegistry } from '@/test/fixtures/registry.fixture';
import { renderWithProviders } from '@/test/render';
import type { ToolDefinition } from '@/types/tool';
import { ToolCard } from './ToolCard';

const [availableTool, comingSoonTool] = fixtureRegistry as [ToolDefinition, ToolDefinition];

function renderCard(tool: ToolDefinition) {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<ToolCard tool={tool} />} />
      <Route path="/tools/:id" element={<p>Tool page opened</p>} />
    </Routes>,
  );
}

describe('ToolCard', () => {
  it('shows a coming-soon tool as focusable, unavailable and with a badge', async () => {
    renderCard(comingSoonTool);
    const card = screen.getByRole('button', { name: /^Unir PDF/ });
    expect(card).toHaveAttribute('aria-disabled', 'true');
    expect(card).toHaveAccessibleName(
      'Unir PDF Combina varios PDF en uno, en el orden que elijas. Próximamente',
    );
    expect(screen.getByText('Próximamente')).toBeInTheDocument();

    await userEvent.tab();
    expect(card).toHaveFocus();
  });

  it('never navigates from a coming-soon card (click, Enter, Space)', async () => {
    const user = userEvent.setup();
    renderCard(comingSoonTool);
    const card = screen.getByRole('button', { name: /^Unir PDF/ });
    await user.click(card);
    card.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(screen.queryByText('Tool page opened')).not.toBeInTheDocument();
    expect(screen.getByText('Próximamente')).toBeInTheDocument();
  });

  it('navigates to the tool page from an available card', async () => {
    const user = userEvent.setup();
    renderCard(availableTool);
    const card = screen.getByRole('link', { name: /^Imágenes a PDF/ });
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
    await user.click(card);
    expect(screen.getByText('Tool page opened')).toBeInTheDocument();
  });

  it('opens an available card with the keyboard', async () => {
    const user = userEvent.setup();
    renderCard(availableTool);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByText('Tool page opened')).toBeInTheDocument();
  });
});
