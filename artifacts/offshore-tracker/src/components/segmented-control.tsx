import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Segment<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  segments: Segment<T>[];
  className?: string;
  'aria-label'?: string;
}

/** iOS-style segmented control (the pill-in-a-track picker used in Settings). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  segments,
  className,
  'aria-label': ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('inline-flex w-full gap-1 rounded-xl bg-muted p-1', className)}
    >
      {segments.map((segment) => {
        const active = segment.value === value;
        const Icon = segment.icon;
        return (
          <button
            key={segment.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(segment.value)}
            className={cn(
              'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-all',
              active
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {Icon && <Icon size={15} />}
            {segment.label}
          </button>
        );
      })}
    </div>
  );
}
