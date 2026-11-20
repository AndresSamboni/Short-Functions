import type { ComponentProps } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type TitleBarButtonProps = ComponentProps<'button'> & {
  /** Accessible name. Must include any visible text (WCAG 2.5.3). */
  label: string;
  /** Tooltip text; defaults to the label. */
  tooltip?: string;
  /** Force the tooltip closed (e.g. while the dialog this button opens is visible). */
  tooltipDisabled?: boolean;
};

/** Icon button for the custom title bar, with an accessible name and a tooltip. */
export function TitleBarButton({
  label,
  tooltip,
  tooltipDisabled = false,
  className,
  children,
  ...props
}: TitleBarButtonProps) {
  return (
    <Tooltip {...(tooltipDisabled ? { open: false } : {})}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            'inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md px-2 text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 [&_svg]:size-4',
            className,
          )}
          {...props}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  );
}
