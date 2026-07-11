import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Ship, Wallet } from 'lucide-react';
import {
  useCreateShift,
  useGetSettings,
  getListShiftsQueryKey,
  getGetDashboardQueryKey,
  getGetEarningsSummaryQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/page-header';
import { CURRENCY_OPTIONS } from '@/lib/constants';

const shiftSchema = z.object({
  vesselName: z.string().min(1, 'Vessel name is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  status: z.enum(['planned', 'completed']),
  dayRate: z.coerce.number().min(0, 'Must be a positive number'),
  currency: z.enum(['EUR', 'USD', 'RON']),
  notes: z.string().optional(),
});

type ShiftForm = z.infer<typeof shiftSchema>;

export default function NewShift() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createShift = useCreateShift();
  const { data: settings } = useGetSettings();

  const form = useForm<ShiftForm>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      vesselName: '',
      startDate: '',
      endDate: '',
      status: 'planned',
      dayRate: 0,
      currency: 'EUR',
      notes: '',
    },
  });

  // Pre-fill rate and currency from global settings once loaded.
  useEffect(() => {
    if (settings) {
      form.setValue('dayRate', settings.dayRate);
      form.setValue('currency', settings.currency as ShiftForm['currency']);
    }
  }, [settings, form]);

  const onSubmit = (data: ShiftForm) => {
    createShift.mutate(
      {
        data: {
          vesselName: data.vesselName,
          startDate: data.startDate,
          endDate: data.endDate,
          status: data.status,
          dayRate: data.dayRate,
          notes: data.notes,
        },
      },
      {
        onSuccess: (res) => {
          queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
          setLocation(`/shifts/${res.id}`);
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="New Shift" subtitle="Log an offshore rotation" backTo="/shifts" backLabel="Logbook" />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="rounded-xl border border-card-border bg-card p-5 shadow-sm">
            <FormField
              control={form.control}
              name="vesselName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <Ship size={15} className="text-primary" /> Vessel / asset name
                  </FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Deep Sea Explorer" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-card-border bg-card p-5 shadow-sm sm:grid-cols-2">
            <FormField
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Embark date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Disembark date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4 rounded-xl border border-card-border bg-card p-5 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Wallet size={14} className="text-primary" /> Compensation — overrides your default rate for this rotation
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="dayRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Day rate</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <Select key={field.value} onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {CURRENCY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="planned">Planned</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="rounded-xl border border-card-border bg-card p-5 shadow-sm">
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Logbook notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any particular details about this rotation…"
                      className="min-h-[100px] resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setLocation('/shifts')}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={createShift.isPending}>
              {createShift.isPending ? 'Saving…' : 'Create shift'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
