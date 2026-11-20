import { createContext, useContext, type ReactNode } from 'react';
import { toolsRegistry } from '@/tools.registry';
import type { ToolRegistry } from '@/types/tool';

const ToolRegistryContext = createContext<ToolRegistry>(toolsRegistry);

/** Provides the tool catalog. Tests may inject a different registry. */
export function ToolRegistryProvider({
  registry = toolsRegistry,
  children,
}: {
  registry?: ToolRegistry;
  children: ReactNode;
}) {
  return <ToolRegistryContext.Provider value={registry}>{children}</ToolRegistryContext.Provider>;
}

export function useToolRegistry(): ToolRegistry {
  return useContext(ToolRegistryContext);
}
