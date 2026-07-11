import { Link } from 'wouter';
import { ChevronRight, Ship } from 'lucide-react';
import type { Shift } from '@workspace/api-client-react';
import { formatCurrency, formatDateRange } from '@/lib/format';
import { StatusPill, type ShiftStatusValue } from '@/components/status-pill';
import { cn } from '@/lib/utils';

interface ShiftCardProps {
  shift: Shift;
  /** Override the derived status chip (e.g. show "current" for the onboard shift). */
  status?: ShiftStatusValue;
  highlight?: boolean;
  className?: string;
}

/** Tappable shift row used in the Logbook, dashboard, and search results. */
export function ShiftCard({ shift, status, highlight, className }: ShiftCardProps) {
  const pill = status ?? (shift.status as ShiftStatusValue);
  const isCurrent = pill === 'current';

  return (
    <Link
      href={`/shifts/${shift.id}`}
      className={cn(
        'group flex items-center gap-3 rounded-xl border bg-card p-3.5 shadow-sm transition-all hover:border-primary/30 active:scale-[0.99]',
        highlight ? 'border-primary/40 ring-1 ring-primary/20' : 'border-card-border',
        className,
      )}
    >
      <span
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
          isCurrent ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary',
        )}
      >
        <Ship size={20} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-semibold text-foreground">{shift.vesselName}</h3>
          <StatusPill status={pill} />
        </div>
        <p className="tabular mt-0.5 truncate text-[13px] text-muted-foreground">
          {formatDateRange(shift.startDate, shift.endDate)} · {shift.totalDays}d
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        <span className="tabular text-right text-sm font-semibold text-foreground">
          {formatCurrency(shift.earnings, shift.currency)}
        </span>
        <ChevronRight
          size={18}
          className="shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
        />
      </div>
    </Link>
  );
}
