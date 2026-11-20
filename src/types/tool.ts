import type { ComponentType, LazyExoticComponent } from 'react';
import type { LucideIcon } from 'lucide-react';

/** Contract: specs/001-app-shell/contracts/tool-registry.md */
export interface AcceptedFileType {
  mime: string;
  extensions: readonly string[];
}

interface ToolBase {
  /** kebab-case, unique, equals the folder name in src/features/<id>. */
  id: string;
  route: `/tools/${string}`;
  /** Key in the `tools` i18n namespace. */
  titleKey: string;
  /** Key in the `tools` i18n namespace. */
  descriptionKey: string;
  icon: LucideIcon;
  acceptedTypes: readonly AcceptedFileType[];
}

export interface AvailableTool extends ToolBase {
  status: 'available';
  component: LazyExoticComponent<ComponentType>;
}

export interface ComingSoonTool extends ToolBase {
  status: 'coming-soon';
  component?: never;
}

export type ToolDefinition = AvailableTool | ComingSoonTool;
export type ToolRegistry = readonly ToolDefinition[];

export const isAvailableTool = (tool: ToolDefinition): tool is AvailableTool =>
  tool.status === 'available';
