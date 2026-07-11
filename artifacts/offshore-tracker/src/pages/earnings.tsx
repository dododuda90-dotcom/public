import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Calendar, ChevronDown, ChevronRight, Ship, TrendingUp } from 'lucide-react';
import { useGetEarningsSummary, useListShifts } from '@workspace/api-client-react';
import {
  filterMonths,
  groupByYear,
  listYears,
  resolveCurrency,
  sortShiftsByStartDesc,
  sumEarnings,
} from '@/lib/earnings';
import { MONTH_NAMES } from '@/lib/constants';
import { formatCurrency, formatDateRange } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { PageLoader } from '@/components/app-loading';
import { StatCard } from '@/components/stat-card';
import { SegmentedControl, type Segment } from '@/components/segmented-control';
import { EmptyState } from '@/components/empty-state';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const EarningsBarChart = lazy(() => import('@/components/earnings-chart'));

type EarningsView = 'year' | 'month' | 'shift';

const ChartFallback = () => <div className="h-[240px] w-full animate-pulse rounded-lg bg-muted" />;

export default function Earnings() {
  const [view, setView] = useState<EarningsView>('year');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [expandedYear, setExpandedYear] = useState<number | null>(null);

  const { data: summary, isLoading: summaryLoading } = useGetEarningsSummary();
  const { data: allShifts, isLoading: shiftsLoading } = useListShifts({ status: 'all' });

  const years = useMemo(() => listYears(summary ?? []), [summary]);
  const byYear = useMemo(() => groupByYear(summary ?? []), [summary]);
  const filteredMonths = useMemo(() => filterMonths(summary ?? [], yearFilter), [summary, yearFilter]);
  const sortedShifts = useMemo(() => sortShiftsByStartDesc(allShifts ?? []), [allShifts]);

  const shiftTotal = useMemo(() => sumEarnings(allShifts ?? []), [allShifts]);
  const totalDays = useMemo(
    () => (allShifts ?? []).reduce((sum, s) => sum + s.totalDays, 0),
    [allShifts],
  );
  const currency = resolveCurrency(summary, allShifts);

  const yearChartData = useMemo(
    () => [...byYear].reverse().map((y) => ({ label: String(y.year), earnings: y.earnings })),
    [byYear],
  );
  const monthChartData = useMemo(
    () =>
      [...filteredMonths]
        .reverse()
        .map((m) => ({ label: `${MONTH_NAMES[m.month - 1]} ${m.year}`, earnings: m.earnings })),
    [filteredMonths],
  );

  const maxMonthEarnings = Math.max(...filteredMonths.map((m) => m.earnings), 1);

  const segments: Segment<EarningsView>[] = [
    { value: 'year', label: 'Year', icon: TrendingUp },
    { value: 'month', label: 'Month', icon: Calendar },
    { value: 'shift', label: 'Per shift', icon: Ship },
  ];

  if (summaryLoading || shiftsLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <PageHeader title="Earnings" subtitle="By year, month, and rotation" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Lifetime" value={formatCurrency(shiftTotal, currency)} tone="primary" />
        <StatCard label="Rotations" value={allShifts?.length ?? 0} />
        <StatCard label="Total days" value={totalDays} />
        <StatCard
          label="Avg / rotation"
          value={allShifts && allShifts.length > 0 ? formatCurrency(shiftTotal / allShifts.length, currency) : '—'}
        />
      </div>

      <SegmentedControl value={view} onChange={(v) => setView(v)} segments={segments} aria-label="Earnings view" />

      {/* BY YEAR */}
      {view === 'year' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-card-border bg-card p-4 shadow-sm">
            {byYear.length > 0 ? (
              <Suspense fallback={<ChartFallback />}>
                <EarningsBarChart data={yearChartData} currency={currency} height={240} />
              </Suspense>
            ) : (
              <p className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                No earnings data yet
              </p>
            )}
          </div>

          {byYear.length === 0 ? (
            <EmptyState icon={TrendingUp} title="No earnings data yet" />
          ) : (
            <div className="space-y-2">
              {byYear.map((y) => {
                const expanded = expandedYear === y.year;
                const maxInYear = Math.max(...y.months.map((m) => m.earnings), 1);
                return (
                  <div key={y.year} className="overflow-hidden rounded-xl border border-card-border bg-card shadow-sm">
                    <button
                      type="button"
                      onClick={() => setExpandedYear(expanded ? null : y.year)}
                      className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-4">
                        <span className="tabular text-xl font-bold text-foreground">{y.year}</span>
                        <div>
                          <p className="tabular font-semibold text-primary">
                            {formatCurrency(y.earnings, y.currency)}
                          </p>
                          <p className="text-xs text-muted-foreground">{y.days} days offshore</p>
                        </div>
                      </div>
                      <ChevronDown
                        size={18}
                        className={cn('text-muted-foreground transition-transform', expanded && 'rotate-180')}
                      />
                    </button>

                    {expanded && (
                      <div className="divide-y divide-border border-t border-border">
                        {[...y.months]
                          .sort((a, b) => b.month - a.month)
                          .map((m) => (
                            <div key={m.month} className="flex items-center justify-between gap-4 px-4 py-2.5">
                              <span className="w-9 text-sm font-medium text-muted-foreground">
                                {MONTH_NAMES[m.month - 1]}
                              </span>
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-primary/60"
                                  style={{ width: `${(m.earnings / maxInYear) * 100}%` }}
                                />
                              </div>
                              <span className="tabular w-10 text-right text-xs text-muted-foreground">{m.days}d</span>
                              <span className="tabular w-24 text-right text-sm font-semibold text-foreground">
                                {formatCurrency(m.earnings, m.currency)}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BY MONTH */}
      {view === 'month' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">{filteredMonths.length} months</p>
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger className="h-9 w-32">
                <SelectValue placeholder="All years" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All years</SelectItem>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-card-border bg-card p-4 shadow-sm">
            {filteredMonths.length > 0 ? (
              <Suspense fallback={<ChartFallback />}>
                <EarningsBarChart data={monthChartData} currency={currency} height={220} />
              </Suspense>
            ) : (
              <p className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">No data</p>
            )}
          </div>

          {filteredMonths.length === 0 ? (
            <EmptyState icon={Calendar} title="No data for this period" />
          ) : (
            <div className="space-y-2">
              {filteredMonths.map((m) => (
                <div
                  key={`${m.year}-${m.month}`}
                  className="flex items-center gap-4 rounded-xl border border-card-border bg-card p-3.5 shadow-sm"
                >
                  <div className="w-14 shrink-0">
                    <p className="font-semibold text-foreground">{MONTH_NAMES[m.month - 1]}</p>
                    <p className="tabular text-xs text-muted-foreground">{m.year}</p>
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${(m.earnings / maxMonthEarnings) * 100}%` }}
                    />
                  </div>
                  <div className="w-24 shrink-0 text-right">
                    <p className="tabular font-semibold text-primary">{formatCurrency(m.earnings, m.currency)}</p>
                    <p className="tabular text-xs text-muted-foreground">{m.days} days</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PER SHIFT */}
      {view === 'shift' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <p className="text-sm text-muted-foreground">{sortedShifts.length} rotations</p>
            <p className="tabular font-semibold text-primary">{formatCurrency(shiftTotal, currency)} total</p>
          </div>

          {sortedShifts.length === 0 ? (
            <EmptyState icon={Ship} title="No rotations logged yet" />
          ) : (
            <div className="space-y-2">
              {sortedShifts.map((shift) => {
                const pct = shiftTotal > 0 ? (shift.earnings / shiftTotal) * 100 : 0;
                return (
                  <Link
                    key={shift.id}
                    href={`/shifts/${shift.id}`}
                    className="group flex items-center gap-3 rounded-xl border border-card-border bg-card p-3.5 shadow-sm transition-all hover:border-primary/30 active:scale-[0.99]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Ship size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{shift.vesselName}</p>
                      <p className="tabular mt-0.5 truncate text-[13px] text-muted-foreground">
                        {formatDateRange(shift.startDate, shift.endDate)} · {shift.workDays}d onboard
                      </p>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary/50" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular font-semibold text-primary">
                        {formatCurrency(shift.earnings, shift.currency)}
                      </p>
                      <p className="tabular text-xs text-muted-foreground">
                        {formatCurrency(shift.dayRate ?? 0, shift.currency)}/d
                      </p>
                    </div>
                    <ChevronRight
                      size={18}
                      className="hidden shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 sm:block"
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
