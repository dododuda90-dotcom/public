import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Settings as SettingsIcon, Wallet, Loader2, CalendarSync } from "lucide-react";

const financialSchema = z.object({
  dayRate: z.coerce.number().min(0, "Day rate must be positive"),
  currency: z.enum(["EUR", "USD", "RON"]),
});

const rotationSchema = z.object({
  preset: z.string(),
  rotationOnDays: z.coerce.number().min(1, "Required").optional().or(z.literal(0)),
  rotationOffDays: z.coerce.number().min(1, "Required").optional().or(z.literal(0)),
  rotationStartDate: z.string().optional().nullable(),
});

const PRESETS = [
  { label: "28 on / 28 off", on: 28, off: 28 },
  { label: "14 on / 14 off", on: 14, off: 14 },
  { label: "21 on / 21 off", on: 21, off: 21 },
  { label: "28 on / 14 off", on: 28, off: 14 },
  { label: "7 on / 7 off", on: 7, off: 7 },
];

function getPresetMatch(on?: number | null, off?: number | null) {
  if (!on || !off) return "custom";
  const match = PRESETS.find(p => p.on === on && p.off === off);
  return match ? `${on}/${off}` : "custom";
}

export default function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const financialForm = useForm<z.infer<typeof financialSchema>>({
    resolver: zodResolver(financialSchema),
    defaultValues: { dayRate: 0, currency: "EUR" },
  });

  const rotationForm = useForm<z.infer<typeof rotationSchema>>({
    resolver: zodResolver(rotationSchema),
    defaultValues: { preset: "custom", rotationOnDays: 0, rotationOffDays: 0, rotationStartDate: "" },
  });

  const presetValue = useWatch({ control: rotationForm.control, name: "preset" });

  useEffect(() => {
    if (settings) {
      financialForm.reset({
        dayRate: settings.dayRate,
        currency: settings.currency as any,
      });
      
      const on = settings.rotationOnDays;
      const off = settings.rotationOffDays;
      const matchedPreset = getPresetMatch(on, off);
      
      rotationForm.reset({
        preset: matchedPreset,
        rotationOnDays: on || 0,
        rotationOffDays: off || 0,
        rotationStartDate: settings.rotationStartDate ? settings.rotationStartDate.split('T')[0] : "",
      });
    }
  }, [settings, financialForm, rotationForm]);

  const onFinancialSubmit = (data: z.infer<typeof financialSchema>) => {
    updateSettings.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "Preferences saved", description: "Your default rates have been updated." });
      }
    });
  };

  const onRotationSubmit = (data: z.infer<typeof rotationSchema>) => {
    let on = data.rotationOnDays;
    let off = data.rotationOffDays;

    if (data.preset !== "custom") {
      const parts = data.preset.split('/');
      if (parts.length === 2) {
        on = parseInt(parts[0], 10);
        off = parseInt(parts[1], 10);
      }
    }

    updateSettings.mutate({ 
      data: { 
        rotationOnDays: on || null, 
        rotationOffDays: off || null,
        rotationStartDate: data.rotationStartDate ? new Date(data.rotationStartDate).toISOString() : null
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        toast({ title: "Rotation saved", description: "Your rotation scheme has been updated." });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex py-32 items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1 text-sm font-mono uppercase tracking-wider">Configure your profile</p>
      </div>
      
      <Card className="bg-card shadow-md border-card-border overflow-hidden">
        <div className="h-2 bg-primary w-full" />
        <CardHeader className="pb-6">
          <CardTitle className="font-serif text-2xl flex items-center gap-2">
            <Wallet size={20} className="text-primary" /> Financial Defaults
          </CardTitle>
          <CardDescription className="text-sm font-mono leading-relaxed max-w-2xl mt-2">
            Set your standard compensation terms. These apply automatically when drafting new shifts. Past shifts retain the rates they were created with.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...financialForm}>
            <form onSubmit={financialForm.handleSubmit(onFinancialSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-secondary/20 p-6 rounded-lg border border-border">
                <FormField
                  control={financialForm.control}
                  name="dayRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider font-mono text-muted-foreground">Standard Day Rate</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input type="number" step="0.01" className="h-12 text-lg font-mono pl-4" {...field} />
                        </div>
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
                      <FormLabel className="text-xs uppercase tracking-wider font-mono text-muted-foreground">Base Currency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 font-mono text-lg px-4">
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="EUR" className="font-mono text-base">EUR (€)</SelectItem>
                          <SelectItem value="USD" className="font-mono text-base">USD ($)</SelectItem>
                          <SelectItem value="RON" className="font-mono text-base">RON (lei)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateSettings.isPending} className="h-12 px-8 font-bold tracking-wide uppercase shadow-sm">
                  {updateSettings.isPending ? "Applying..." : "Save Financial"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="bg-card shadow-md border-card-border overflow-hidden">
        <div className="h-2 bg-primary w-full" />
        <CardHeader className="pb-6">
          <CardTitle className="font-serif text-2xl flex items-center gap-2">
            <CalendarSync size={20} className="text-primary" /> Rotation Scheme
          </CardTitle>
          <CardDescription className="text-sm font-mono leading-relaxed max-w-2xl mt-2">
            Set your rotation pattern to see predicted shifts on the calendar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...rotationForm}>
            <form onSubmit={rotationForm.handleSubmit(onRotationSubmit)} className="space-y-8">
              <div className="grid grid-cols-1 gap-8 bg-secondary/20 p-6 rounded-lg border border-border">
                
                <FormField
                  control={rotationForm.control}
                  name="preset"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider font-mono text-muted-foreground">Rotation Preset</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 font-mono text-lg px-4">
                            <SelectValue placeholder="Select preset" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {PRESETS.map((p) => (
                            <SelectItem key={`${p.on}/${p.off}`} value={`${p.on}/${p.off}`} className="font-mono text-base">
                              {p.label}
                            </SelectItem>
                          ))}
                          <SelectItem value="custom" className="font-mono text-base">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {presetValue === "custom" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <FormField
                      control={rotationForm.control}
                      name="rotationOnDays"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs uppercase tracking-wider font-mono text-muted-foreground">Days On</FormLabel>
                          <FormControl>
                            <Input type="number" className="h-12 text-lg font-mono px-4" {...field} />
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
                          <FormLabel className="text-xs uppercase tracking-wider font-mono text-muted-foreground">Days Off</FormLabel>
                          <FormControl>
                            <Input type="number" className="h-12 text-lg font-mono px-4" {...field} />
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
                      <FormLabel className="text-xs uppercase tracking-wider font-mono text-muted-foreground">First Rotation Start Date</FormLabel>
                      <FormControl>
                        <Input type="date" className="h-12 text-lg font-mono px-4" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormDescription className="text-xs font-mono">
                        When did your first ever shift start under this rotation?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateSettings.isPending} className="h-12 px-8 font-bold tracking-wide uppercase shadow-sm">
                  {updateSettings.isPending ? "Applying..." : "Save Rotation"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <div className="text-center py-8">
        <SettingsIcon className="w-8 h-8 mx-auto text-muted-foreground opacity-20 mb-2" />
        <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest">Offshore Tracker Core System</p>
      </div>
    </div>
  );
}