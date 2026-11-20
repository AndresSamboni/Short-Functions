import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * Short Functions logo. Inline copy of src/assets/logo.svg (the source for the app icons,
 * see scripts/render-icon.mts); keep both in sync. Decorative: always paired with text.
 */
export function Logo({ className }: { className?: string }) {
  const gradientId = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('shrink-0', className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366F1" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill={`url(#${gradientId})`} />
      <path
        d="M21 11h15l11 11v28a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4z"
        fill="#FFFFFF"
      />
      <path d="M36 11v8a3 3 0 0 0 3 3h8z" fill="#C7D2FE" />
      <path d="M34 25 24.5 39H31l-2.5 11L39 35.5h-6.5L35 25z" fill="#4F46E5" />
    </svg>
  );
}
