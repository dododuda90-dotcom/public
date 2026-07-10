import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { useTheme } from '@/hooks/use-theme';

import { AppLayout } from './components/layout';
import Dashboard from './pages/dashboard';
import Shifts from './pages/shifts';
import NewShift from './pages/shifts/new';
import ShiftDetail from './pages/shifts/[id]';
import Settings from './pages/settings';
import Calendar from './pages/calendar';
import Earnings from './pages/earnings';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/shifts" component={Shifts} />
        <Route path="/shifts/new" component={NewShift} />
        <Route path="/shifts/:id" component={ShiftDetail} />
        <Route path="/earnings" component={Earnings} />
        <Route path="/calendar" component={Calendar} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  useTheme();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;