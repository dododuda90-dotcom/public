import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  sublabel?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'primary' | 'success';
  className?: string;
}

const TONE_VALUE: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-foreground',
  primary: 'text-primary',
  success: 'text-success',
};

const TONE_ICON: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-muted text-muted-foreground',
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
};

/** Compact metric tile used across the dashboard and detail views. */
export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'default',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-card-border bg-card p-4 shadow-sm',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        {Icon && (
          <span
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-lg',
              TONE_ICON[tone],
            )}
          >
            <Icon size={15} />
          </span>
        )}
      </div>
      <div className={cn('tabular mt-2 text-2xl font-bold tracking-tight', TONE_VALUE[tone])}>
        {value}
      </div>
      {sublabel && <p className="mt-1 text-xs text-muted-foreground">{sublabel}</p>}
    </div>
  );
}
