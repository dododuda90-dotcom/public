import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';

/** Icon button that cycles dark → light → auto, matching iOS appearance controls. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();

  const cycle = () =>
    setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'auto' : 'dark');

  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const label = `Appearance: ${theme}. Tap to change.`;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={cycle}
      aria-label={label}
      title={label}
      className={cn('rounded-full text-muted-foreground hover:text-foreground', className)}
    >
      <Icon size={20} />
    </Button>
  );
}
