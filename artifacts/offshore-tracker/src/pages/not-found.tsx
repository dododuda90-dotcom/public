import { Link } from 'wouter';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Compass size={30} />
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Page not found</h1>
      <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
        We couldn't find the page you were looking for. It may have moved or never existed.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Back to dashboard</Link>
      </Button>
    </div>
  );
}
