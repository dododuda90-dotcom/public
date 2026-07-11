import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Anchor, CheckCircle2, Clock, Plus, Ship } from 'lucide-react';
import { sortShiftsByStart } from '@/lib/shift-status';
import { sortShiftsByStartDesc } from '@/lib/earnings';
import { useLiveStatus } from '@/hooks/use-live-status';
import { PageHeader } from '@/components/page-header';
import { PageLoader } from '@/components/app-loading';
import { SegmentedControl, type Segment } from '@/components/segmented-control';
import { ShiftCard } from '@/components/shift-card';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';

type LogbookTab = 'current' | 'planned' | 'completed';

export default function Shifts() {
  const { status, currentShift, shifts, isLoading } = useLiveStatus();
  const [tab, setTab] = useState<LogbookTab | null>(null);

  const onboard = status?.state === 'onboard';

  // Default to "Current" when at sea, otherwise "Planned"; never leave the user
  // stranded on a "Current" tab that has disappeared after disembarking.
  let activeTab: LogbookTab = tab ?? (onboard ? 'current' : 'planned');
  if (activeTab === 'current' && !onboard) activeTab = 'planned';

  const planned = useMemo(
    () => sortShiftsByStart(shifts.filter((s) => s.status === 'planned' && s.id !== currentShift?.id)),
    [shifts, currentShift],
  );
  const completed = useMemo(
    () => sortShiftsByStartDesc(shifts.filter((s) => s.status === 'completed' && s.id !== currentShift?.id)),
    [shifts, currentShift],
  );

  const segments: Segment<LogbookTab>[] = [
    ...(onboard ? [{ value: 'current' as const, label: 'Current', icon: Anchor }] : []),
    { value: 'planned', label: 'Planned', icon: Clock },
    { value: 'completed', label: 'Completed', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Logbook"
        subtitle="Your offshore rotations"
        action={
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/shifts/new">
              <Plus size={16} /> New
            </Link>
          </Button>
        }
      />

      <SegmentedControl
        value={activeTab}
        onChange={(v) => setTab(v)}
        segments={segments}
        aria-label="Filter shifts"
      />

      {isLoading ? (
        <PageLoader />
      ) : activeTab === 'current' ? (
        currentShift ? (
          <ShiftCard shift={currentShift} status="current" highlight />
        ) : (
          <EmptyState icon={Anchor} title="Not currently onboard" />
        )
      ) : activeTab === 'planned' ? (
        planned.length > 0 ? (
          <div className="space-y-2">
            {planned.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Clock}
            title="No planned rotations"
            description="Draft a shift or save a predicted rotation to plan ahead."
            action={
              <Button asChild>
                <Link href="/shifts/new">Draft a shift</Link>
              </Button>
            }
          />
        )
      ) : completed.length > 0 ? (
        <div className="space-y-2">
          {completed.map((shift) => (
            <ShiftCard key={shift.id} shift={shift} status="completed" />
          ))}
        </div>
      ) : (
        <EmptyState icon={Ship} title="No completed rotations yet" />
      )}
    </div>
  );
}
