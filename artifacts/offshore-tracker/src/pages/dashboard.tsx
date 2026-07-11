import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'wouter';
import { Calendar, DollarSign, MapPin, Plus, Ship } from 'lucide-react';
import { useGetDashboard, useGetEarningsSummary, useListShifts } from '@workspace/api-client-react';
import { formatCurrency } from '@/lib/format';
import { sortShiftsByStartDesc } from '@/lib/earnings';
import { useLiveStatus } from '@/hooks/use-live-status';
import { PageHeader } from '@/components/page-header';
import { PageLoader } from '@/components/app-loading';
import { StatCard } from '@/components/stat-card';
import { LiveStatusBanner } from '@/components/live-status-banner';
import { UpcomingRotations } from '@/components/upcoming-rotations';
import { ShiftCard } from '@/components/shift-card';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';

const EarningsBarChart = lazy(() => import('@/components/earnings-chart'));

export default function Dashboard() {
  const { data: dashboard, isLoading: dashLoading } = useGetDashboard();
  const { data: earnings } = useGetEarningsSummary();
  const { data: completed } = useListShifts({ status: 'completed' });
  const { status } = useLiveStatus();

  const chartData = useMemo(
    () => (earnings ?? []).map((row) => ({ label: `${row.month}/${row.year}`, earnings: row.earnings })),
    [earnings],
  );

  const recent = useMemo(() => sortShiftsByStartDesc(completed ?? []).slice(0, 3), [completed]);

  if (dashLoading) return <PageLoader />;
  if (!dashboard) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle="Your rotation at a glance"
        action={
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/shifts/new">
              <Plus size={16} /> New
            </Link>
          </Button>
        }
      />

      {status && <LiveStatusBanner status={status} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Earnings"
          value={formatCurrency(dashboard.totalEarnings, dashboard.currency)}
          sublabel="Lifetime"
          icon={DollarSign}
          tone="primary"
        />
        <StatCard
          label="Days Offshore"
          value={dashboard.totalDaysOffshore}
          sublabel="Work days"
          icon={Calendar}
        />
        <StatCard
          label="Travel Days"
          value={dashboard.totalTravelDays}
          sublabel="In transit"
          icon={MapPin}
        />
        <StatCard
          label="Rotations"
          value={dashboard.completedShifts}
          sublabel={`${dashboard.plannedShifts} planned`}
          icon={Ship}
        />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Earnings History</h2>
          <Link href="/earnings" className="text-[13px] font-medium text-primary hover:opacity-70">
            Details
          </Link>
        </div>
        <div className="rounded-xl border border-card-border bg-card p-4 shadow-sm">
          {chartData.length > 0 ? (
            <Suspense fallback={<div className="h-[260px] w-full animate-pulse rounded-lg bg-muted" />}>
              <EarningsBarChart data={chartData} currency={dashboard.currency} height={260} />
            </Suspense>
          ) : (
            <p className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
              No earnings data yet
            </p>
          )}
        </div>
      </section>

      <UpcomingRotations />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent Rotations</h2>
          <Link href="/shifts" className="text-[13px] font-medium text-primary hover:opacity-70">
            View all
          </Link>
        </div>
        {recent.length > 0 ? (
          <div className="space-y-2">
            {recent.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} status="completed" />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Ship}
            title="No completed rotations yet"
            description="Your finished shifts will appear here."
          />
        )}
      </section>
    </div>
  );
}
