import { Link } from 'wouter';
import { Anchor, ChevronRight, Home, Ship, Waves } from 'lucide-react';
import type { LiveStatus } from '@/lib/shift-status';
import { formatDate } from '@/lib/format';

/** The dashboard hero: a live "onboard" card at sea, or an "onshore" card at home. */
export function LiveStatusBanner({ status }: { status: LiveStatus }) {
  if (status.state === 'onboard') {
    const { currentShift, dayOfRotation, totalDays, daysRemaining, progress } = status;
    return (
      <Link
        href={`/shifts/${currentShift.id}`}
        className="block overflow-hidden rounded-2xl shadow-md transition-transform active:scale-[0.995]"
      >
        <div className="relative bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(211_100%_38%))] p-5 text-primary-foreground">
          <Waves className="pointer-events-none absolute -right-4 -top-3 h-28 w-28 opacity-10" />
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                </span>
                Onboard
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium opacity-90">
                <Ship size={15} /> {currentShift.vesselName}
              </span>
            </div>

            <div className="mt-4 flex items-end gap-2">
              <span className="tabular text-4xl font-bold leading-none">Day {dayOfRotation}</span>
              <span className="pb-0.5 text-sm opacity-80">of {totalDays}</span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between text-[13px]">
              <span className="opacity-90">
                {daysRemaining === 0
                  ? 'Disembark today'
                  : `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining`}
              </span>
              <span className="tabular opacity-90">Disembark {formatDate(currentShift.endDate)}</span>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  const { nextShift, daysUntilNext, daysSinceLast } = status;
  return (
    <div className="rounded-2xl border border-card-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          <Home size={12} /> Onshore
        </span>
        {typeof daysSinceLast === 'number' && (
          <span className="text-[13px] text-muted-foreground">
            {daysSinceLast} day{daysSinceLast === 1 ? '' : 's'} since last rotation
          </span>
        )}
      </div>

      {nextShift ? (
        <Link href={`/shifts/${nextShift.id}`} className="group mt-4 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Anchor size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">
              Next rotation
              {typeof daysUntilNext === 'number'
                ? ` in ${daysUntilNext} day${daysUntilNext === 1 ? '' : 's'}`
                : ''}
            </p>
            <p className="truncate font-semibold text-foreground">
              {nextShift.vesselName}{' '}
              <span className="tabular font-normal text-muted-foreground">
                · {formatDate(nextShift.startDate)}
              </span>
            </p>
          </div>
          <ChevronRight
            size={18}
            className="text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          No upcoming rotations scheduled. Add a shift or set your rotation scheme to see
          predictions.
        </p>
      )}
    </div>
  );
}
