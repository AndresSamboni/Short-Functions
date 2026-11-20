import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type TooltipIconButtonProps = Omit<ComponentProps<typeof Button>, 'children' | 'aria-label'> & {
  /** Accessible name (may add context, e.g. the file name). */
  label: string;
  /** Short visible tooltip; defaults to the label. */
  tooltip?: string;
  children: ComponentProps<typeof Button>['children'];
};

/** Icon-only button with an accessible name and a tooltip (AGENTS.md §8). */
export function TooltipIconButton({
  label,
  tooltip,
  className,
  children,
  variant = 'ghost',
  size = 'icon',
  ...props
}: TooltipIconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant={variant}
          size={size}
          aria-label={label}
          className={cn('size-8 text-muted-foreground hover:text-foreground', className)}
          {...props}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  );
}
