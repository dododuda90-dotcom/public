import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { CalendarClock, Plus } from 'lucide-react';
import { useGetSettings, useListShifts } from '@workspace/api-client-react';
import { hasRotationScheme, predictUpcomingRotations, type RotationPeriod } from '@/lib/rotation';
import { UPCOMING_ROTATIONS_COUNT } from '@/lib/constants';
import { formatDateRange } from '@/lib/format';
import { diffDays, inclusiveDays, toISODate } from '@/lib/dates';
import { SaveRotationDialog } from '@/components/save-rotation-dialog';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';

function SectionHeading() {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-lg font-semibold text-foreground">Upcoming Rotations</h2>
      <Link href="/calendar" className="text-[13px] font-medium text-primary hover:opacity-70">
        Calendar
      </Link>
    </div>
  );
}

/**
 * Predicts the next few rotations from the user's scheme (excluding ones
 * already saved) and lets each be tapped to become a planned shift.
 */
export function UpcomingRotations() {
  const { data: settings } = useGetSettings();
  const { data: shifts } = useListShifts();
  const [selected, setSelected] = useState<RotationPeriod | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const periods = useMemo(
    () => predictUpcomingRotations(settings, shifts ?? [], UPCOMING_ROTATIONS_COUNT),
    [settings, shifts],
  );

  const openSave = (period: RotationPeriod) => {
    setSelected(period);
    setDialogOpen(true);
  };

  if (!hasRotationScheme(settings)) {
    return (
      <section className="space-y-3">
        <SectionHeading />
        <EmptyState
          icon={CalendarClock}
          title="No rotation scheme yet"
          description="Set your days on/off and a start date to see your next rotations predicted automatically."
          action={
            <Button asChild>
              <Link href="/settings">Set up rotation</Link>
            </Button>
          }
        />
      </section>
    );
  }

  if (periods.length === 0) {
    return (
      <section className="space-y-3">
        <SectionHeading />
        <EmptyState
          icon={CalendarClock}
          title="All caught up"
          description="Your predicted rotations are already saved as shifts."
        />
      </section>
    );
  }

  const today = new Date();

  return (
    <section className="space-y-3">
      <SectionHeading />
      <div className="space-y-2">
        {periods.map((period) => {
          const until = diffDays(today, period.startDate);
          return (
            <button
              key={period.startDate.toISOString()}
              type="button"
              onClick={() => openSave(period)}
              className="group flex w-full items-center gap-3 rounded-xl border border-card-border bg-card p-3.5 text-left shadow-sm transition-all hover:border-primary/30 active:scale-[0.99]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <CalendarClock size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="tabular truncate font-semibold text-foreground">
                  {formatDateRange(toISODate(period.startDate), toISODate(period.endDate))}
                </p>
                <p className="tabular mt-0.5 text-[13px] text-muted-foreground">
                  {inclusiveDays(period.startDate, period.endDate)}d ·{' '}
                  {until <= 0 ? 'active now' : `in ${until} day${until === 1 ? '' : 's'}`}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Plus size={13} /> Save
              </span>
            </button>
          );
        })}
      </div>

      <SaveRotationDialog period={selected} open={dialogOpen} onOpenChange={setDialogOpen} />
    </section>
  );
}
