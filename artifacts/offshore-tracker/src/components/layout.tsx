import { Link, useLocation } from "wouter";
import { LayoutDashboard, Ship, Settings, Anchor, CalendarDays, Moon, Sun, Monitor, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { theme, setTheme } = useTheme();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/shifts", label: "Logbook", icon: Ship },
    { href: "/earnings", label: "Earnings", icon: TrendingUp },
    { href: "/calendar", label: "Calendar", icon: CalendarDays },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const cycleTheme = () => {
    if (theme === 'dark') setTheme('light');
    else if (theme === 'light') setTheme('auto');
    else setTheme('dark');
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-r border-border bg-sidebar flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-primary text-primary-foreground flex items-center justify-center shadow-md">
            <Anchor size={24} />
          </div>
          <span className="font-serif font-bold text-base tracking-wide uppercase text-sidebar-primary leading-tight">Offshore Shift<br/>Tracker</span>
        </div>
        <nav className="flex-1 px-4 pb-6 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-md transition-colors text-sm font-medium",
                isActive 
                  ? "bg-primary text-primary-foreground shadow-sm" 
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              )}>
                <item.icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border mt-auto flex items-center justify-between">
          <div className="text-xs text-sidebar-foreground/40 font-mono">
            v1.0.0
          </div>
          <button 
            onClick={cycleTheme}
            className="p-2 rounded-md text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
            title={`Current theme: ${theme}. Click to change.`}
          >
            <ThemeIcon size={16} />
          </button>
        </div>
      </aside>
      
      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto bg-background/50">
        <div className="max-w-5xl mx-auto h-full">
          {children}
        </div>
      </main>
    </div>
  );
}