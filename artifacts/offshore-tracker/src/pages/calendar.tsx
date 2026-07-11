import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  getYear,
  isBefore,
  startOfDay,
  startOfMonth,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Shift } from '@workspace/api-client-react';
import { useGetSettings, useListShifts } from '@workspace/api-client-react';
import { predictRotationPeriodsForYear, type RotationPeriod } from '@/lib/rotation';
import { PageHeader } from '@/components/page-header';
import { PageLoader } from '@/components/app-loading';
import { SaveRotationDialog } from '@/components/save-rotation-dialog';
import { cn } from '@/lib/utils';

type DayStatus =
  | { type: 'on-duty'; shift: Shift }
  | { type: 'travel'; shift: Shift }
  | { type: 'predicted'; predicted: RotationPeriod }
  | { type: 'off-duty' };

function getDayStatus(
  date: Date,
  shifts: Shift[],
  predictedShifts: RotationPeriod[],
  todayStart: Date,
): DayStatus {
  const dateStr = format(date, 'yyyy-MM-dd');

  const realShift = shifts.find((s) => dateStr >= s.startDate && dateStr <= s.endDate);

  if (realShift) {
    let isTravel = false;
    if (realShift.travelDays > 0) {
      const shiftDays = eachDayOfInterval({
        start: new Date(realShift.startDate),
        end: new Date(realShift.endDate),
      });
      const tDays = realShift.travelDays;
      const firstPart = Math.ceil(tDays / 2);
      const lastPart = Math.floor(tDays / 2);

      const isFirstPart =
        dateStr >= format(shiftDays[0], 'yyyy-MM-dd') &&
        dateStr <= format(shiftDays[Math.min(firstPart - 1, shiftDays.length - 1)], 'yyyy-MM-dd');
      const isLastPart =
        dateStr >= format(shiftDays[Math.max(shiftDays.length - lastPart, 0)], 'yyyy-MM-dd') &&
        dateStr <= format(shiftDays[shiftDays.length - 1], 'yyyy-MM-dd');

      if (isFirstPart || isLastPart) isTravel = true;
    }
    return { type: isTravel ? 'travel' : 'on-duty', shift: realShift };
  }

  if (!isBefore(date, todayStart)) {
    const predicted = predictedShifts.find((p) => date >= p.startDate && date <= p.endDate);
    if (predicted) return { type: 'predicted', predicted };
  }

  return { type: 'off-duty' };
}

function MonthCalendar({
  month,
  shifts,
  predictedShifts,
  onDayClick,
  todayStart,
}: {
  month: Date;
  shifts: Shift[];
  predictedShifts: RotationPeriod[];
  onDayClick: (status: DayStatus) => void;
  todayStart: Date;
}) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const startWeekDay = days[0].getDay();

  return (
    <div
      className="flex flex-col gap-2 rounded-2xl border border-card-border bg-card p-4 shadow-sm"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '320px' }}
    >
      <h3 className="text-center text-[15px] font-semibold text-foreground">{format(month, 'MMMM')}</h3>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-muted-foreground">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={`${d}-${i}`}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startWeekDay }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}
        {days.map((day) => {
          const status = getDayStatus(day, shifts, predictedShifts, todayStart);
          const isToday = day.getTime() === todayStart.getTime();
          const interactive = status.type !== 'off-duty';

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onDayClick(status)}
              disabled={!interactive}
              title={interactive ? status.type : undefined}
              className={cn(
                'tabular flex aspect-square items-center justify-center rounded-lg text-[13px] transition-colors',
                status.type === 'on-duty' && 'bg-primary font-semibold text-primary-foreground',
                status.type === 'travel' && 'bg-teal-500 font-semibold text-white',
                status.type === 'predicted' &&
                  'border border-dashed border-primary/60 text-primary hover:bg-primary/10',
                status.type === 'off-duty' && 'text-muted-foreground',
                isToday && status.type === 'off-duty' && 'bg-primary/10 font-semibold text-primary ring-1 ring-primary/30',
              )}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LegendItem({ swatch, label }: { swatch: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn('h-3.5 w-3.5 rounded', swatch)} />
      <span>{label}</span>
    </div>
  );
}

export default function Calendar() {
  const [currentYear, setCurrentYear] = useState(getYear(new Date()));
  const [, setLocation] = useLocation();

  const { data: shifts = [], isLoading: isLoadingShifts } = useListShifts({ status: 'all' });
  const { data: settings, isLoading: isLoadingSettings } = useGetSettings();

  const [selectedPeriod, setSelectedPeriod] = useState<RotationPeriod | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const todayStart = useMemo(() => startOfDay(new Date()), []);

  const predictedShifts = useMemo(
    () => predictRotationPeriodsForYear(settings, currentYear),
    [settings, currentYear],
  );

  const handleDayClick = (status: DayStatus) => {
    if (status.type === 'on-duty' || status.type === 'travel') {
      setLocation(`/shifts/${status.shift.id}`);
    } else if (status.type === 'predicted') {
      setSelectedPeriod(status.predicted);
      setDialogOpen(true);
    }
  };

  if (isLoadingShifts || isLoadingSettings) return <PageLoader />;

  const months = Array.from({ length: 12 }, (_, i) => new Date(currentYear, i, 1));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Calendar"
        subtitle="Your rotation year at a glance"
        action={
          <div className="flex items-center gap-1 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setCurrentYear((y) => y - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              aria-label="Previous year"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="tabular w-12 text-center text-sm font-semibold text-foreground">
              {currentYear}
            </span>
            <button
              type="button"
              onClick={() => setCurrentYear((y) => y + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
              aria-label="Next year"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {months.map((month) => (
          <MonthCalendar
            key={month.toISOString()}
            month={month}
            shifts={shifts}
            predictedShifts={predictedShifts}
            onDayClick={handleDayClick}
            todayStart={todayStart}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 rounded-xl border border-card-border bg-card px-4 py-3 text-xs font-medium text-muted-foreground">
        <LegendItem swatch="bg-primary" label="On duty" />
        <LegendItem swatch="bg-teal-500" label="Travel day" />
        <LegendItem swatch="border border-dashed border-primary/60" label="Predicted" />
        <LegendItem swatch="bg-primary/10 ring-1 ring-primary/30" label="Today" />
      </div>

      <SaveRotationDialog period={selectedPeriod} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
