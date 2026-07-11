import { useEffect, useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import {
  Check,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Ship,
  Trash,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetDashboardQueryKey,
  getGetEarningsSummaryQueryKey,
  getGetShiftQueryKey,
  getListShiftsQueryKey,
  getListTravelDaysQueryKey,
  type ShiftUpdateCurrency,
  useAddTravelDay,
  useDeleteShift,
  useDeleteTravelDay,
  useGetShift,
  useListTravelDays,
  useUpdateShift,
} from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PageHeader } from '@/components/page-header';
import { PageLoader } from '@/components/app-loading';
import { StatCard } from '@/components/stat-card';
import { StatusPill, type ShiftStatusValue } from '@/components/status-pill';
import { EmptyState } from '@/components/empty-state';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/format';
import { CURRENCY_OPTIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';

type EditFields = {
  vesselName: string;
  startDate: string;
  endDate: string;
  status: 'planned' | 'completed';
  dayRate: string;
  currency: string;
  notes: string;
};

const DIRECTION_LABELS: Record<string, string> = {
  departure: 'To rig',
  arrival: 'To home',
  transit: 'Transit',
};

function BreakdownRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular font-medium text-foreground">{value}</span>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-card-border bg-card p-4 shadow-sm">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="tabular mt-1 font-semibold text-foreground">{value}</p>
    </div>
  );
}

export default function ShiftDetail() {
  const [, params] = useRoute('/shifts/:id');
  const id = Number(params?.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: shift, isLoading: shiftLoading } = useGetShift(id, {
    query: { enabled: !!id, queryKey: getGetShiftQueryKey(id) },
  });
  const { data: travelDays } = useListTravelDays(id, {
    query: { enabled: !!id, queryKey: getListTravelDaysQueryKey(id) },
  });

  const updateShift = useUpdateShift();
  const deleteShift = useDeleteShift();
  const addTravelDay = useAddTravelDay();
  const removeTravelDay = useDeleteTravelDay();

  const [newTravelDate, setNewTravelDate] = useState('');
  const [newTravelDir, setNewTravelDir] = useState<'departure' | 'arrival' | 'transit'>('departure');
  const [isEditing, setIsEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editFields, setEditFields] = useState<EditFields>({
    vesselName: '',
    startDate: '',
    endDate: '',
    status: 'planned',
    dayRate: '',
    currency: 'EUR',
    notes: '',
  });

  const resetEditFields = () => {
    if (!shift) return;
    setEditFields({
      vesselName: shift.vesselName,
      startDate: shift.startDate,
      endDate: shift.endDate,
      status: shift.status as 'planned' | 'completed',
      dayRate: String(shift.dayRate ?? ''),
      currency: shift.currency ?? 'EUR',
      notes: shift.notes ?? '',
    });
  };

  useEffect(() => {
    resetEditFields();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shift]);

  if (shiftLoading) return <PageLoader />;

  if (!shift) {
    return (
      <div className="space-y-5">
        <PageHeader title="Shift" backTo="/shifts" backLabel="Logbook" />
        <EmptyState icon={Ship} title="Shift not found" description="This rotation may have been deleted." />
      </div>
    );
  }

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetShiftQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
  };

  const handleSaveEdit = () => {
    const dayRateNum = parseFloat(editFields.dayRate);
    updateShift.mutate(
      {
        id,
        data: {
          vesselName: editFields.vesselName,
          startDate: editFields.startDate,
          endDate: editFields.endDate,
          status: editFields.status,
          dayRate: isNaN(dayRateNum) ? null : dayRateNum,
          currency: editFields.currency as ShiftUpdateCurrency,
          notes: editFields.notes || null,
        },
      },
      {
        onSuccess: () => {
          invalidateAll();
          setIsEditing(false);
          toast({ title: 'Rotation updated', description: 'All parameters saved.' });
        },
      },
    );
  };

  const handleCancelEdit = () => {
    resetEditFields();
    setIsEditing(false);
  };

  const confirmDelete = () => {
    deleteShift.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
          setDeleteOpen(false);
          setLocation('/shifts');
          toast({ title: 'Shift deleted', description: 'The rotation has been removed from your logbook.' });
        },
      },
    );
  };

  const handleAddTravel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTravelDate) return;
    addTravelDay.mutate(
      { id, data: { date: newTravelDate, direction: newTravelDir } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTravelDaysQueryKey(id) });
          invalidateAll();
          setNewTravelDate('');
          toast({ title: 'Travel added', description: 'Itinerary updated. Earnings recalculated.' });
        },
      },
    );
  };

  const handleRemoveTravel = (travelId: number) => {
    removeTravelDay.mutate(
      { id, travelDayId: travelId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTravelDaysQueryKey(id) });
          invalidateAll();
          toast({ title: 'Travel removed', description: 'Itinerary updated. Earnings recalculated.' });
        },
      },
    );
  };

  const field = (key: keyof EditFields) => ({
    value: editFields[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setEditFields((prev) => ({ ...prev, [key]: e.target.value })),
  });

  const dayRate = shift.dayRate || 0;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        title={isEditing ? 'Edit shift' : shift.vesselName}
        subtitle={isEditing ? undefined : `Logbook entry #${shift.id}`}
        icon={isEditing ? undefined : Ship}
        backTo="/shifts"
        backLabel="Logbook"
        action={
          isEditing ? (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={handleCancelEdit} className="gap-1.5">
                <X size={15} /> Cancel
              </Button>
              <Button size="sm" onClick={handleSaveEdit} disabled={updateShift.isPending} className="gap-1.5">
                <Check size={15} /> Save
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setIsEditing(true)} className="gap-1.5">
              <Pencil size={15} /> Edit
            </Button>
          )
        }
      />

      {isEditing ? (
        <div className="space-y-4 rounded-xl border border-card-border bg-card p-5 shadow-sm">
          <div className="space-y-1.5">
            <Label htmlFor="edit-vessel">Vessel / asset name</Label>
            <Input id="edit-vessel" {...field('vesselName')} placeholder="Vessel name" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-start">Embark date</Label>
              <Input id="edit-start" type="date" {...field('startDate')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-end">Disembark date</Label>
              <Input id="edit-end" type="date" {...field('endDate')} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-rate">Day rate</Label>
              <Input id="edit-rate" type="number" step="0.01" {...field('dayRate')} placeholder="e.g. 500" />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select
                value={editFields.currency}
                onValueChange={(v) => setEditFields((prev) => ({ ...prev, currency: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={editFields.status}
                onValueChange={(v) => setEditFields((prev) => ({ ...prev, status: v as 'planned' | 'completed' }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-notes">Logbook notes</Label>
            <Textarea
              id="edit-notes"
              className="min-h-[100px] resize-none"
              placeholder="Any details about this rotation…"
              value={editFields.notes}
              onChange={(e) => setEditFields((prev) => ({ ...prev, notes: e.target.value }))}
            />
          </div>
        </div>
      ) : (
        <>
          {/* Earnings + breakdown */}
          <div className="rounded-2xl border border-card-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-muted-foreground">Total earnings</span>
              <StatusPill status={shift.status as ShiftStatusValue} />
            </div>
            <p className="tabular mt-1 text-4xl font-bold text-primary">
              {formatCurrency(shift.earnings, shift.currency)}
            </p>
            <div className="mt-4 space-y-2.5 border-t border-border pt-4">
              <BreakdownRow label="Base rate" value={`${formatCurrency(dayRate, shift.currency)}/d`} />
              <BreakdownRow
                label={`Onboard (${shift.workDays}d × 1.0)`}
                value={formatCurrency(shift.workDays * dayRate, shift.currency)}
              />
              <BreakdownRow
                label={`Transit (${shift.travelDays}d × 0.5)`}
                value={formatCurrency(shift.travelDays * dayRate * 0.5, shift.currency)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <InfoTile label="Embark" value={formatDate(shift.startDate)} />
            <InfoTile label="Disembark" value={formatDate(shift.endDate)} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Duration" value={shift.totalDays} sublabel="days" />
            <StatCard label="Onboard" value={shift.workDays} sublabel="days" tone="primary" />
            <StatCard label="Transit" value={shift.travelDays} sublabel="days" />
          </div>

          {shift.notes && (
            <div className="rounded-xl border border-card-border bg-card p-4 shadow-sm">
              <p className="text-[13px] font-medium text-muted-foreground">Notes</p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {shift.notes}
              </p>
            </div>
          )}
        </>
      )}

      {/* Itinerary */}
      <section className="rounded-xl border border-card-border bg-card p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Plane size={17} className="text-primary" />
          <h2 className="font-semibold text-foreground">Itinerary</h2>
        </div>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Transit days pay 0.5× your day rate.</p>

        <form onSubmit={handleAddTravel} className="mt-4 flex flex-col gap-3 rounded-xl bg-muted/50 p-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="travel-date" className="text-xs">
              Date
            </Label>
            <Input
              id="travel-date"
              type="date"
              value={newTravelDate}
              onChange={(e) => setNewTravelDate(e.target.value)}
              required
            />
          </div>
          <div className="flex-1 space-y-1.5">
            <Label className="text-xs">Leg</Label>
            <Select value={newTravelDir} onValueChange={(v) => setNewTravelDir(v as typeof newTravelDir)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="departure">Departure (to rig)</SelectItem>
                <SelectItem value="arrival">Arrival (to home)</SelectItem>
                <SelectItem value="transit">Transit (between)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={addTravelDay.isPending} className="gap-1.5">
            <Plus size={16} /> Log
          </Button>
        </form>

        <div className="mt-4 space-y-2">
          {!travelDays || travelDays.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-border py-8 text-center">
              <MapPin className="mb-2 h-7 w-7 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No transit days recorded.</p>
            </div>
          ) : (
            travelDays.map((td) => (
              <div
                key={td.id}
                className="flex items-center justify-between rounded-xl border border-card-border bg-background/50 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex w-20 justify-center rounded-full bg-muted px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                    {DIRECTION_LABELS[td.direction] ?? td.direction}
                  </span>
                  <span className="tabular text-sm font-medium text-foreground">{formatDate(td.date)}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveTravel(td.id)}
                  disabled={removeTravelDay.isPending}
                  className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash size={15} />
                </Button>
              </div>
            ))
          )}
        </div>
      </section>

      {!isEditing && (
        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 py-3 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10',
          )}
        >
          <Trash size={16} /> Delete shift
        </button>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this shift?</DialogTitle>
            <DialogDescription>
              This removes the rotation and recalculates your earnings. This can't be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteShift.isPending}>
              {deleteShift.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
