import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useTheme } from '@/hooks/use-theme';
import { AppLayout } from '@/components/layout';
import { PageLoader } from '@/components/app-loading';

// Route-level code splitting keeps the initial bundle small (charts, forms and
// the calendar only load when their screen is visited).
const Dashboard = lazy(() => import('./pages/dashboard'));
const Shifts = lazy(() => import('./pages/shifts'));
const NewShift = lazy(() => import('./pages/shifts/new'));
const ShiftDetail = lazy(() => import('./pages/shifts/[id]'));
const Settings = lazy(() => import('./pages/settings'));
const Calendar = lazy(() => import('./pages/calendar'));
const Earnings = lazy(() => import('./pages/earnings'));
const NotFound = lazy(() => import('@/pages/not-found'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Suspense fallback={<PageLoader />}>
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
      </Suspense>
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
