import { useState, useMemo } from "react";
import { useGetEarningsSummary, useListShifts } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { TrendingUp, Calendar, Ship, Loader2, ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function diffDays(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000) + 1;
}

export default function Earnings() {
  const [view, setView] = useState<"year" | "month" | "shift">("year");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [expandedYear, setExpandedYear] = useState<number | null>(null);

  const { data: summary, isLoading: summaryLoading } = useGetEarningsSummary();
  const { data: allShifts, isLoading: shiftsLoading } = useListShifts({ status: "all" });

  const isLoading = summaryLoading || shiftsLoading;

  // --- Derived data ---

  const years = useMemo(() => {
    if (!summary) return [];
    return [...new Set(summary.map((d) => d.year))].sort((a, b) => b - a);
  }, [summary]);

  const byYear = useMemo(() => {
    if (!summary) return [];
    const map: Record<number, { year: number; earnings: number; days: number; currency: string; months: typeof summary }> = {};
    for (const row of summary) {
      if (!map[row.year]) map[row.year] = { year: row.year, earnings: 0, days: 0, currency: row.currency, months: [] };
      map[row.year].earnings += row.earnings;
      map[row.year].days += row.days;
      map[row.year].months.push(row);
    }
    return Object.values(map).sort((a, b) => b.year - a.year);
  }, [summary]);

  const filteredMonths = useMemo(() => {
    if (!summary) return [];
    const rows = yearFilter === "all" ? summary : summary.filter((d) => d.year === Number(yearFilter));
    return [...rows].sort((a, b) => b.year !== a.year ? b.year - a.year : b.month - a.month);
  }, [summary, yearFilter]);

  const sortedShifts = useMemo(() => {
    if (!allShifts) return [];
    return [...allShifts].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }, [allShifts]);

  const shiftTotal = useMemo(() => {
    if (!allShifts || allShifts.length === 0) return 0;
    return allShifts.reduce((sum, s) => sum + (s.earnings ?? 0), 0);
  }, [allShifts]);

  const currency = summary?.[0]?.currency ?? allShifts?.[0]?.currency ?? "EUR";

  const maxYearEarnings = Math.max(...byYear.map((y) => y.earnings), 1);
  const maxMonthEarnings = Math.max(...filteredMonths.map((m) => m.earnings), 1);

  if (isLoading) {
    return (
      <div className="flex py-32 items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">Earnings</h1>
        <p className="text-muted-foreground mt-1 text-sm font-mono uppercase tracking-wider">Breakdown by year, month, and rotation</p>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card border-card-border shadow-sm">
          <CardContent className="p-5">
            <p className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground mb-2">Total Lifetime</p>
            <p className="font-mono text-xl font-bold text-primary">{formatCurrency(shiftTotal, currency)}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-card-border shadow-sm">
          <CardContent className="p-5">
            <p className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground mb-2">Rotations</p>
            <p className="font-mono text-xl font-bold text-foreground">{allShifts?.length ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-card-border shadow-sm">
          <CardContent className="p-5">
            <p className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground mb-2">Total Days</p>
            <p className="font-mono text-xl font-bold text-foreground">{allShifts?.reduce((s, x) => s + x.totalDays, 0) ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-card-border shadow-sm">
          <CardContent className="p-5">
            <p className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground mb-2">Avg / Rotation</p>
            <p className="font-mono text-xl font-bold text-foreground">
              {allShifts && allShifts.length > 0
                ? formatCurrency(shiftTotal / allShifts.length, currency)
                : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* View tabs */}
      <Tabs value={view} onValueChange={(v) => setView(v as any)}>
        <TabsList className="grid max-w-sm grid-cols-3 bg-secondary/50 border border-border p-1">
          <TabsTrigger value="year" className="font-mono text-xs uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <TrendingUp size={13} className="mr-1.5" /> Year
          </TabsTrigger>
          <TabsTrigger value="month" className="font-mono text-xs uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Calendar size={13} className="mr-1.5" /> Month
          </TabsTrigger>
          <TabsTrigger value="shift" className="font-mono text-xs uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Ship size={13} className="mr-1.5" /> Per Shift
          </TabsTrigger>
        </TabsList>

        {/* ── BY YEAR ── */}
        {view === "year" && (
          <div className="mt-8 space-y-6">
            {/* Bar chart */}
            <Card className="bg-card border-card-border shadow-md">
              <CardHeader>
                <CardTitle className="font-serif text-xl">Annual Earnings</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {byYear.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[...byYear].reverse()} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                      <XAxis dataKey="year" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                      <Tooltip cursor={{ fill: "hsl(var(--secondary))" }} contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "4px", fontFamily: "var(--font-mono)" }} formatter={(v: number) => [formatCurrency(v, currency), "Earnings"]} />
                      <Bar dataKey="earnings" radius={[4, 4, 0, 0]} maxBarSize={60} fill="hsl(var(--primary))" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground text-sm font-mono">No data</div>
                )}
              </CardContent>
            </Card>

            {/* Year rows with expandable months */}
            <div className="space-y-3">
              {byYear.map((y) => (
                <div key={y.year} className="rounded-lg border border-border overflow-hidden">
                  <button
                    className="w-full flex items-center justify-between p-5 bg-card hover:bg-secondary/20 transition-colors"
                    onClick={() => setExpandedYear(expandedYear === y.year ? null : y.year)}
                  >
                    <div className="flex items-center gap-6">
                      <span className="font-mono font-bold text-2xl text-foreground">{y.year}</span>
                      <div className="text-left">
                        <p className="font-mono font-bold text-primary text-lg">{formatCurrency(y.earnings, y.currency)}</p>
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">{y.days} days offshore</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {/* Mini bar */}
                      <div className="hidden md:block w-32 h-2 rounded-full bg-secondary overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${(y.earnings / maxYearEarnings) * 100}%` }} />
                      </div>
                      {expandedYear === y.year ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
                    </div>
                  </button>

                  {expandedYear === y.year && (
                    <div className="border-t border-border divide-y divide-border bg-secondary/10">
                      {[...y.months].sort((a, b) => b.month - a.month).map((m) => (
                        <div key={m.month} className="flex items-center justify-between px-5 py-3">
                          <div className="flex items-center gap-4">
                            <span className="font-mono text-sm text-muted-foreground w-8">{MONTH_NAMES[m.month - 1]}</span>
                            <div className="w-24 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div className="h-full bg-primary/60 rounded-full" style={{ width: `${(m.earnings / Math.max(...y.months.map(x => x.earnings), 1)) * 100}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center gap-6">
                            <span className="text-[10px] text-muted-foreground font-mono">{m.days}d</span>
                            <span className="font-mono font-semibold text-sm">{formatCurrency(m.earnings, m.currency)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {byYear.length === 0 && (
                <div className="text-center py-16 text-muted-foreground text-sm font-mono">No earnings data yet</div>
              )}
            </div>
          </div>
        )}

        {/* ── BY MONTH ── */}
        {view === "month" && (
          <div className="mt-8 space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-mono">{filteredMonths.length} months</p>
              <Select value={yearFilter} onValueChange={setYearFilter}>
                <SelectTrigger className="w-32 h-9 font-mono text-sm">
                  <SelectValue placeholder="All years" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="font-mono">All years</SelectItem>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)} className="font-mono">{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Chart */}
            <Card className="bg-card border-card-border shadow-md">
              <CardContent className="pt-6 h-56">
                {filteredMonths.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={[...filteredMonths].reverse()} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                      <XAxis dataKey={(d) => `${MONTH_NAMES[d.month - 1]} ${d.year}`} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                      <Tooltip cursor={{ fill: "hsl(var(--secondary))" }} contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))", borderRadius: "4px", fontFamily: "var(--font-mono)" }} formatter={(v: number) => [formatCurrency(v, currency), "Earnings"]} />
                      <Bar dataKey="earnings" radius={[3, 3, 0, 0]} maxBarSize={40} fill="hsl(var(--primary))" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground text-sm font-mono">No data</div>
                )}
              </CardContent>
            </Card>

            {/* Month rows */}
            <div className="space-y-2">
              {filteredMonths.map((m) => (
                <div key={`${m.year}-${m.month}`} className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:bg-secondary/10 transition-colors">
                  <div className="w-20 shrink-0">
                    <p className="font-mono font-bold text-base text-foreground">{MONTH_NAMES[m.month - 1]}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{m.year}</p>
                  </div>
                  <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(m.earnings / maxMonthEarnings) * 100}%` }} />
                  </div>
                  <div className="text-right shrink-0 w-32">
                    <p className="font-mono font-bold text-primary">{formatCurrency(m.earnings, m.currency)}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{m.days} days</p>
                  </div>
                </div>
              ))}
              {filteredMonths.length === 0 && (
                <div className="text-center py-16 text-muted-foreground text-sm font-mono">No data for selected period</div>
              )}
            </div>
          </div>
        )}

        {/* ── PER SHIFT ── */}
        {view === "shift" && (
          <div className="mt-8 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <p className="text-sm text-muted-foreground font-mono">{sortedShifts.length} rotations</p>
              <p className="font-mono font-bold text-primary">{formatCurrency(shiftTotal, currency)} total</p>
            </div>

            {sortedShifts.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm font-mono">No rotations logged yet</div>
            ) : (
              <div className="space-y-3">
                {sortedShifts.map((shift) => {
                  const pct = shiftTotal > 0 ? (shift.earnings / shiftTotal) * 100 : 0;
                  return (
                    <Link key={shift.id} href={`/shifts/${shift.id}`}>
                      <div className="flex flex-col md:flex-row md:items-center gap-3 p-5 rounded-lg border border-border bg-card hover:border-primary/50 hover:bg-secondary/10 transition-all group cursor-pointer">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className="w-10 h-10 rounded bg-secondary flex items-center justify-center border border-border shrink-0 group-hover:bg-primary/10 transition-colors">
                            <Ship size={16} className="text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-serif font-bold text-base truncate">{shift.vesselName}</p>
                            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                              {shift.startDate} → {shift.endDate} · {shift.workDays}d on board
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 shrink-0">
                          {/* Width bar */}
                          <div className="hidden md:flex flex-col items-end gap-1">
                            <div className="w-28 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <p className="text-[10px] text-muted-foreground font-mono">{pct.toFixed(1)}% of total</p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold text-primary text-base">{formatCurrency(shift.earnings, shift.currency)}</p>
                            <p className="text-[10px] text-muted-foreground font-mono">{formatCurrency(shift.dayRate ?? 0, shift.currency)}/d</p>
                          </div>
                          <ArrowRight size={14} className="text-muted-foreground group-hover:text-primary transition-colors hidden md:block" />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Tabs>
    </div>
  );
}
