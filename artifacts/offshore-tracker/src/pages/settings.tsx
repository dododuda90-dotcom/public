import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarSync, Wallet } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetSettingsQueryKey,
  useGetSettings,
  useUpdateSettings,
} from '@workspace/api-client-react';
import {
  Form,
  FormControl,
  FormDescription,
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
import { PageHeader } from '@/components/page-header';
import { PageLoader } from '@/components/app-loading';
import { useToast } from '@/hooks/use-toast';
import { CURRENCY_OPTIONS, ROTATION_PRESETS } from '@/lib/constants';

const financialSchema = z.object({
  dayRate: z.coerce.number().min(0, 'Day rate must be positive'),
  currency: z.enum(['EUR', 'USD', 'RON']),
});

const rotationSchema = z.object({
  preset: z.string(),
  rotationOnDays: z.coerce.number().min(1, 'Required').optional().or(z.literal(0)),
  rotationOffDays: z.coerce.number().min(1, 'Required').optional().or(z.literal(0)),
  rotationStartDate: z.string().optional().nullable(),
});

function getPresetMatch(on?: number | null, off?: number | null) {
  if (!on || !off) return 'custom';
  const match = ROTATION_PRESETS.find((p) => p.on === on && p.off === off);
  return match ? `${on}/${off}` : 'custom';
}

/** A titled card wrapper for a settings section. */
function SettingsSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Wallet;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-card-border bg-card shadow-sm">
      <div className="border-b border-border p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Icon size={18} className="text-primary" /> {title}
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const financialForm = useForm<z.infer<typeof financialSchema>>({
    resolver: zodResolver(financialSchema),
    defaultValues: { dayRate: 0, currency: 'EUR' },
  });

  const rotationForm = useForm<z.infer<typeof rotationSchema>>({
    resolver: zodResolver(rotationSchema),
    defaultValues: { preset: 'custom', rotationOnDays: 0, rotationOffDays: 0, rotationStartDate: '' },
  });

  const presetValue = useWatch({ control: rotationForm.control, name: 'preset' });

  useEffect(() => {
    if (!settings) return;
    financialForm.reset({
      dayRate: settings.dayRate,
      currency: settings.currency as z.infer<typeof financialSchema>['currency'],
    });
    rotationForm.reset({
      preset: getPresetMatch(settings.rotationOnDays, settings.rotationOffDays),
      rotationOnDays: settings.rotationOnDays || 0,
      rotationOffDays: settings.rotationOffDays || 0,
      rotationStartDate: settings.rotationStartDate ? settings.rotationStartDate.split('T')[0] : '',
    });
  }, [settings, financialForm, rotationForm]);

  const onFinancialSubmit = (data: z.infer<typeof financialSchema>) => {
    updateSettings.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
          toast({ title: 'Preferences saved', description: 'Your default rates have been updated.' });
        },
      },
    );
  };

  const onRotationSubmit = (data: z.infer<typeof rotationSchema>) => {
    let on = data.rotationOnDays;
    let off = data.rotationOffDays;

    if (data.preset !== 'custom') {
      const [presetOn, presetOff] = data.preset.split('/');
      on = parseInt(presetOn, 10);
      off = parseInt(presetOff, 10);
    }

    updateSettings.mutate(
      {
        data: {
          rotationOnDays: on || null,
          rotationOffDays: off || null,
          // Store the raw calendar date (yyyy-MM-dd). Converting to a UTC
          // timestamp here would shift the day for users in some timezones.
          rotationStartDate: data.rotationStartDate || null,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
          toast({ title: 'Rotation saved', description: 'Your rotation scheme has been updated.' });
        },
      },
    );
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" subtitle="Your defaults and rotation scheme" />

      <SettingsSection
        icon={Wallet}
        title="Financial Defaults"
        description="Applied automatically when drafting new shifts. Past shifts keep the rates they were created with."
      >
        <Form {...financialForm}>
          <form onSubmit={financialForm.handleSubmit(onFinancialSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={financialForm.control}
                name="dayRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Standard day rate</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={financialForm.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base currency</FormLabel>
                    <Select key={field.value} onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select currency" />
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
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={updateSettings.isPending}>
                {updateSettings.isPending ? 'Saving…' : 'Save financial'}
              </Button>
            </div>
          </form>
        </Form>
      </SettingsSection>

      <SettingsSection
        icon={CalendarSync}
        title="Rotation Scheme"
        description="Set your pattern to see predicted rotations on the calendar and dashboard."
      >
        <Form {...rotationForm}>
          <form onSubmit={rotationForm.handleSubmit(onRotationSubmit)} className="space-y-5">
            <FormField
              control={rotationForm.control}
              name="preset"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rotation preset</FormLabel>
                  <Select key={field.value} onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select preset" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ROTATION_PRESETS.map((preset) => (
                        <SelectItem key={`${preset.on}/${preset.off}`} value={`${preset.on}/${preset.off}`}>
                          {preset.label}
                        </SelectItem>
                      ))}
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {presetValue === 'custom' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={rotationForm.control}
                  name="rotationOnDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Days on</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={rotationForm.control}
                  name="rotationOffDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Days off</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <FormField
              control={rotationForm.control}
              name="rotationStartDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First rotation start date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} value={field.value || ''} />
                  </FormControl>
                  <FormDescription>
                    When did your first shift under this rotation begin?
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end">
              <Button type="submit" disabled={updateSettings.isPending}>
                {updateSettings.isPending ? 'Saving…' : 'Save rotation'}
              </Button>
            </div>
          </form>
        </Form>
      </SettingsSection>
    </div>
  );
}
