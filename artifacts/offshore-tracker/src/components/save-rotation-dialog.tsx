import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import {
  getGetDashboardQueryKey,
  getGetEarningsSummaryQueryKey,
  getListShiftsQueryKey,
  useCreateShift,
  useGetSettings,
} from '@workspace/api-client-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDateRange } from '@/lib/format';
import { inclusiveDays, toISODate } from '@/lib/dates';
import type { RotationPeriod } from '@/lib/rotation';

interface SaveRotationDialogProps {
  period: RotationPeriod | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (shiftId: number) => void;
}

/**
 * Confirms turning a predicted rotation window into a real *planned* shift.
 * Pre-fills the day rate/currency from the user's settings. Shared by the
 * calendar overlay and the dashboard's upcoming-rotations list.
 */
export function SaveRotationDialog({
  period,
  open,
  onOpenChange,
  onSaved,
}: SaveRotationDialogProps) {
  const { data: settings } = useGetSettings();
  const createShift = useCreateShift();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [vesselName, setVesselName] = useState('Rotation');

  useEffect(() => {
    if (open) setVesselName('Rotation');
  }, [open, period]);

  if (!period) return null;

  const startISO = toISODate(period.startDate);
  const endISO = toISODate(period.endDate);
  const days = inclusiveDays(period.startDate, period.endDate);
  const dayRate = settings?.dayRate ?? 0;
  const currency = settings?.currency ?? 'EUR';

  const handleSave = () => {
    createShift.mutate(
      {
        data: {
          vesselName: vesselName.trim() || 'Rotation',
          startDate: startISO,
          endDate: endISO,
          status: 'planned',
          dayRate,
        },
      },
      {
        onSuccess: (res) => {
          queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
          toast({ title: 'Rotation saved', description: 'Added to your planned shifts.' });
          onOpenChange(false);
          onSaved?.(res.id);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus size={18} className="text-primary" /> Save as planned shift
          </DialogTitle>
          <DialogDescription>
            Turn this predicted rotation into a shift you can track and edit.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="rounded-xl bg-muted/60 p-4">
            <p className="tabular text-sm font-medium text-foreground">
              {formatDateRange(startISO, endISO)}
            </p>
            <p className="tabular mt-1 text-xs text-muted-foreground">
              {days} days · {formatCurrency(dayRate, currency)}/day
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rotation-vessel">Vessel / asset name</Label>
            <Input
              id="rotation-vessel"
              value={vesselName}
              onChange={(e) => setVesselName(e.target.value)}
              placeholder="e.g. Deep Sea Explorer"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={createShift.isPending}>
            {createShift.isPending ? 'Saving…' : 'Save shift'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
