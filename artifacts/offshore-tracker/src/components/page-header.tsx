import { Link } from 'wouter';
import { ChevronLeft, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional right-aligned action (e.g. a button). */
  action?: React.ReactNode;
  /** When set, renders an iOS-style back link above the title. */
  backTo?: string;
  backLabel?: string;
  icon?: LucideIcon;
  className?: string;
}

/** iOS "large title" page header with optional back link and trailing action. */
export function PageHeader({
  title,
  subtitle,
  action,
  backTo,
  backLabel = 'Back',
  icon: Icon,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('flex items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {backTo && (
          <Link
            href={backTo}
            className="mb-1.5 -ml-1 inline-flex items-center gap-0.5 text-[15px] font-medium text-primary transition-opacity hover:opacity-70"
          >
            <ChevronLeft size={18} />
            {backLabel}
          </Link>
        )}
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon size={20} />
            </span>
          )}
          <h1 className="truncate text-[28px] font-bold leading-tight tracking-tight text-foreground md:text-[34px]">
            {title}
          </h1>
        </div>
        {subtitle && <p className="mt-1 text-[15px] text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
