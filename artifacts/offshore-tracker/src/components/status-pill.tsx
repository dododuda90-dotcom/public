import { cn } from '@/lib/utils';

export type ShiftStatusValue = 'planned' | 'completed' | 'current';

const STYLES: Record<ShiftStatusValue, string> = {
  planned: 'bg-primary/10 text-primary',
  completed: 'bg-success/10 text-success',
  current: 'bg-success/15 text-success',
};

const LABELS: Record<ShiftStatusValue, string> = {
  planned: 'Planned',
  completed: 'Completed',
  current: 'Onboard',
};

/** Small rounded status chip. The "current" variant shows a live pulsing dot. */
export function StatusPill({
  status,
  className,
}: {
  status: ShiftStatusValue;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        STYLES[status],
        className,
      )}
    >
      {status === 'current' && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
        </span>
      )}
      {LABELS[status]}
    </span>
  );
}
