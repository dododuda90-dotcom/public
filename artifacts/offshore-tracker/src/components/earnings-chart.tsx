import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency, formatCurrencyCompact } from '@/lib/format';

export interface EarningsChartDatum {
  label: string;
  earnings: number;
}

interface EarningsBarChartProps {
  data: EarningsChartDatum[];
  currency: string;
  height?: number;
}

/**
 * Reusable bar chart for earnings over time. Default-exported so it can be
 * lazy-loaded (React.lazy) — this keeps Recharts out of the initial bundle
 * and off the dashboard's critical rendering path.
 */
export default function EarningsBarChart({ data, currency, height = 260 }: EarningsBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: 4, bottom: 8 }}>
        <XAxis
          dataKey="label"
          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          width={44}
          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) => formatCurrencyCompact(value as number, currency)}
        />
        <Tooltip
          cursor={{ fill: 'hsl(var(--muted))' }}
          contentStyle={{
            backgroundColor: 'hsl(var(--popover))',
            border: '1px solid hsl(var(--border))',
            borderRadius: '12px',
            boxShadow: 'var(--shadow-md)',
            color: 'hsl(var(--popover-foreground))',
          }}
          formatter={(value: number) => [formatCurrency(value, currency), 'Earnings']}
        />
        <Bar dataKey="earnings" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}
