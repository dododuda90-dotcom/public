import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Centered spinner used as the Suspense fallback and for full-page loads. */
export function PageLoader({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center py-28', className)}>
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
