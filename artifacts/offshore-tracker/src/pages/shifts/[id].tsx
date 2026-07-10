import { useRoute, useLocation } from "wouter";
import { useGetShift, useUpdateShift, useDeleteShift, useListTravelDays, useAddTravelDay, useDeleteTravelDay, getGetShiftQueryKey, getListShiftsQueryKey, getListTravelDaysQueryKey, getGetDashboardQueryKey, getGetEarningsSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plane, Calendar, Ship, Trash, Plus, Pencil, ArrowLeft, Loader2, MapPin, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

type EditFields = {
  vesselName: string;
  startDate: string;
  endDate: string;
  status: "planned" | "completed";
  dayRate: string;
  currency: string;
  notes: string;
};

export default function ShiftDetail() {
  const [, params] = useRoute("/shifts/:id");
  const id = Number(params?.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: shift, isLoading: shiftLoading } = useGetShift(id, { query: { enabled: !!id, queryKey: getGetShiftQueryKey(id) } });
  const { data: travelDays, isLoading: travelLoading } = useListTravelDays(id, { query: { enabled: !!id, queryKey: getListTravelDaysQueryKey(id) } });

  const updateShift = useUpdateShift();
  const deleteShift = useDeleteShift();
  const addTravelDay = useAddTravelDay();
  const removeTravelDay = useDeleteTravelDay();

  const [newTravelDate, setNewTravelDate] = useState("");
  const [newTravelDir, setNewTravelDir] = useState<"departure" | "arrival" | "transit">("departure");
  const [isEditing, setIsEditing] = useState(false);
  const [editFields, setEditFields] = useState<EditFields>({
    vesselName: "",
    startDate: "",
    endDate: "",
    status: "planned",
    dayRate: "",
    currency: "EUR",
    notes: "",
  });

  useEffect(() => {
    if (shift) {
      setEditFields({
        vesselName: shift.vesselName,
        startDate: shift.startDate,
        endDate: shift.endDate,
        status: shift.status as "planned" | "completed",
        dayRate: String(shift.dayRate ?? ""),
        currency: shift.currency ?? "EUR",
        notes: shift.notes ?? "",
      });
    }
  }, [shift]);

  if (shiftLoading || travelLoading) {
    return (
      <div className="flex py-32 items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!shift) return <div className="text-center py-20 text-muted-foreground font-mono">Shift not found</div>;

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetShiftQueryKey(id) });
    queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
  };

  const handleSaveEdit = () => {
    const dayRateNum = parseFloat(editFields.dayRate);
    updateShift.mutate({
      id,
      data: {
        vesselName: editFields.vesselName,
        startDate: editFields.startDate,
        endDate: editFields.endDate,
        status: editFields.status,
        dayRate: isNaN(dayRateNum) ? null : dayRateNum,
        currency: editFields.currency,
        notes: editFields.notes || null,
      }
    }, {
      onSuccess: () => {
        invalidateAll();
        setIsEditing(false);
        toast({ title: "Rotation updated", description: "All parameters saved." });
      }
    });
  };

  const handleCancelEdit = () => {
    if (shift) {
      setEditFields({
        vesselName: shift.vesselName,
        startDate: shift.startDate,
        endDate: shift.endDate,
        status: shift.status as "planned" | "completed",
        dayRate: String(shift.dayRate ?? ""),
        currency: shift.currency ?? "EUR",
        notes: shift.notes ?? "",
      });
    }
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this shift? This will recalculate your earnings.")) {
      deleteShift.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetEarningsSummaryQueryKey() });
          setLocation("/shifts");
          toast({ title: "Shift deleted", description: "The rotation has been removed from your logbook." });
        }
      });
    }
  };

  const handleAddTravel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTravelDate) return;
    addTravelDay.mutate({ id, data: { date: newTravelDate, direction: newTravelDir } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTravelDaysQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetShiftQueryKey(id) });
        invalidateAll();
        setNewTravelDate("");
        toast({ title: "Travel added", description: "Itinerary updated. Earnings recalculated." });
      }
    });
  };

  const handleRemoveTravel = (travelId: number) => {
    removeTravelDay.mutate({ id, travelDayId: travelId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTravelDaysQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getGetShiftQueryKey(id) });
        invalidateAll();
        toast({ title: "Travel removed", description: "Itinerary updated. Earnings recalculated." });
      }
    });
  };

  const field = (key: keyof EditFields) => ({
    value: editFields[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setEditFields(prev => ({ ...prev, [key]: e.target.value })),
  });

  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center gap-4 border-b border-border pb-6">
        <div className="flex items-center gap-4 flex-1">
          <Button variant="outline" onClick={() => setLocation("/shifts")} size="icon" className="h-10 w-10 shrink-0 border-border">
            <ArrowLeft size={18} />
          </Button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded bg-primary/10 flex items-center justify-center border border-primary/20">
              <Ship className="text-primary w-6 h-6" />
            </div>
            <div>
              {isEditing ? (
                <Input
                  className="h-9 text-xl font-serif font-bold w-64"
                  {...field("vesselName")}
                  placeholder="Vessel name"
                />
              ) : (
                <h1 className="text-3xl font-serif font-bold text-foreground leading-tight">{shift.vesselName}</h1>
              )}
              <p className="text-muted-foreground text-xs font-mono tracking-wider uppercase mt-1">Logbook Entry #{shift.id}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {isEditing ? (
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveEdit} disabled={updateShift.isPending} className="h-9 px-5 font-bold tracking-wide gap-1.5">
                <Check size={14} /> Save All
              </Button>
              <Button size="sm" variant="outline" onClick={handleCancelEdit} className="h-9 px-4 gap-1.5">
                <X size={14} /> Cancel
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setIsEditing(true)} className="h-9 px-4 gap-2 font-mono text-xs uppercase tracking-wide">
              <Pencil size={14} /> Edit Rotation
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">

          {/* Shift Parameters Card */}
          <Card className="bg-card shadow-md border-card-border overflow-hidden">
            <CardHeader className="bg-secondary/20 border-b border-border pb-4">
              <CardTitle className="font-serif text-xl flex items-center gap-2">
                <Calendar size={18} className="text-primary" /> Shift Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {isEditing ? (
                <div className="space-y-5">
                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">Embark Date</Label>
                      <Input type="date" className="h-11 font-mono" {...field("startDate")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">Disembark Date</Label>
                      <Input type="date" className="h-11 font-mono" {...field("endDate")} />
                    </div>
                  </div>

                  {/* Rate + Currency + Status */}
                  <div className="grid grid-cols-3 gap-4 p-4 bg-secondary/20 rounded-lg border border-border">
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">Day Rate</Label>
                      <Input type="number" step="0.01" className="h-11 font-mono text-lg" {...field("dayRate")} placeholder="e.g. 500" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">Currency</Label>
                      <Select value={editFields.currency} onValueChange={v => setEditFields(prev => ({ ...prev, currency: v }))}>
                        <SelectTrigger className="h-11 font-mono"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EUR" className="font-mono">EUR (€)</SelectItem>
                          <SelectItem value="USD" className="font-mono">USD ($)</SelectItem>
                          <SelectItem value="RON" className="font-mono">RON (lei)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">Status</Label>
                      <Select value={editFields.status} onValueChange={v => setEditFields(prev => ({ ...prev, status: v as "planned" | "completed" }))}>
                        <SelectTrigger className="h-11 font-mono"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="planned" className="font-mono">Planned</SelectItem>
                          <SelectItem value="completed" className="font-mono">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase tracking-wider font-mono text-muted-foreground">Logbook Notes</Label>
                    <Textarea
                      className="min-h-[100px] resize-none font-mono text-sm"
                      placeholder="Any details about this rotation..."
                      value={editFields.notes}
                      onChange={e => setEditFields(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 divide-x divide-border border border-border rounded-lg overflow-hidden">
                    <div className="p-5">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-2">Embark</p>
                      <p className="font-mono text-lg font-medium">{formatDate(shift.startDate)}</p>
                    </div>
                    <div className="p-5">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-2">Disembark</p>
                      <p className="font-mono text-lg font-medium">{formatDate(shift.endDate)}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-border border border-border rounded-lg overflow-hidden">
                    <div className="p-5 text-center">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-2">Duration</p>
                      <p className="font-mono font-bold text-3xl text-foreground">{shift.totalDays}<span className="text-sm font-normal text-muted-foreground ml-1">d</span></p>
                    </div>
                    <div className="p-5 text-center bg-primary/5">
                      <p className="text-[10px] uppercase tracking-wider text-primary font-mono mb-2">On Board</p>
                      <p className="font-mono font-bold text-3xl text-primary">{shift.workDays}<span className="text-sm font-normal opacity-70 ml-1">d</span></p>
                    </div>
                    <div className="p-5 text-center bg-secondary/30">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-2">Transit</p>
                      <p className="font-mono font-bold text-3xl text-foreground">{shift.travelDays}<span className="text-sm font-normal text-muted-foreground ml-1">d</span></p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 p-4 bg-secondary/20 rounded-lg border border-border">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-1">Day Rate</p>
                      <p className="font-mono font-bold text-lg">{formatCurrency(shift.dayRate || 0, shift.currency)}<span className="text-xs text-muted-foreground ml-1">/day</span></p>
                    </div>
                    <div className="w-px h-8 bg-border" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-1">Currency</p>
                      <p className="font-mono font-bold text-lg">{shift.currency}</p>
                    </div>
                    <div className="w-px h-8 bg-border" />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-1">Status</p>
                      <Badge variant={shift.status === 'completed' ? 'default' : 'secondary'} className="text-[10px] uppercase tracking-widest font-mono">
                        {shift.status}
                      </Badge>
                    </div>
                  </div>

                  {shift.notes && (
                    <div className="p-5 border border-border rounded-lg bg-secondary/10">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-3">Logbook Notes</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{shift.notes}</p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {/* Travel / Itinerary Card */}
          <Card className="bg-card shadow-md border-card-border">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="font-serif text-xl flex items-center gap-2"><Plane size={18} className="text-primary" /> Itinerary</CardTitle>
                  <CardDescription className="mt-1 font-mono text-xs">Transit days calculate at 0.5x day rate</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleAddTravel} className="flex flex-col sm:flex-row gap-4 mb-8 bg-secondary/20 p-4 rounded-lg border border-border">
                <div className="space-y-1.5 flex-1">
                  <Label className="text-[10px] uppercase tracking-wider font-mono">Date</Label>
                  <Input type="date" value={newTravelDate} onChange={e => setNewTravelDate(e.target.value)} required className="h-10 font-mono" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <Label className="text-[10px] uppercase tracking-wider font-mono">Leg</Label>
                  <Select value={newTravelDir} onValueChange={(v: any) => setNewTravelDir(v)}>
                    <SelectTrigger className="h-10 font-mono text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="departure" className="font-mono text-sm">Departure (To Rig)</SelectItem>
                      <SelectItem value="arrival" className="font-mono text-sm">Arrival (To Home)</SelectItem>
                      <SelectItem value="transit" className="font-mono text-sm">Transit (Between)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" disabled={addTravelDay.isPending} className="h-10 self-end px-6 font-bold tracking-wide"><Plus size={16} className="mr-2" /> Log</Button>
              </form>

              <div className="space-y-3">
                {travelDays?.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border rounded-lg bg-secondary/10">
                    <MapPin className="mx-auto h-8 w-8 text-muted-foreground opacity-30 mb-3" />
                    <p className="text-sm text-muted-foreground font-mono">No transit days recorded.</p>
                  </div>
                ) : (
                  travelDays?.map(td => (
                    <div key={td.id} className="flex items-center justify-between p-4 rounded-md border border-border bg-card hover:bg-secondary/20 transition-colors shadow-sm">
                      <div className="flex gap-5 items-center">
                        <Badge variant="outline" className={`uppercase text-[10px] tracking-widest w-28 justify-center py-1 ${td.direction === 'departure' ? 'border-primary/50 text-primary' : td.direction === 'arrival' ? 'border-chart-4/50 text-chart-4' : ''}`}>
                          {td.direction}
                        </Badge>
                        <span className="font-mono text-sm font-medium">{formatDate(td.date)}</span>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveTravel(td.id)} disabled={removeTravelDay.isPending} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8">
                        <Trash size={14} />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          <Card className="bg-card shadow-lg border-primary/20 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
            <CardHeader className="relative z-10 pb-2">
              <CardTitle className="font-serif text-lg text-primary">Calculation</CardTitle>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-4xl md:text-5xl font-bold font-mono tracking-tighter mb-8 text-foreground drop-shadow-sm">
                {formatCurrency(shift.earnings, shift.currency)}
              </div>
              <div className="space-y-4 text-sm font-mono border-t border-border/50 pt-6">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="uppercase text-[10px] tracking-widest">Base Rate</span>
                  <span className="text-foreground">{formatCurrency(shift.dayRate || 0, shift.currency)}/d</span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="uppercase text-[10px] tracking-widest">Rig ({shift.workDays}d × 1.0)</span>
                  <span className="text-foreground">{formatCurrency(shift.workDays * (shift.dayRate || 0), shift.currency)}</span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="uppercase text-[10px] tracking-widest">Transit ({shift.travelDays}d × 0.5)</span>
                  <span className="text-foreground">{formatCurrency(shift.travelDays * (shift.dayRate || 0) * 0.5, shift.currency)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive/20 bg-destructive/5 shadow-sm">
            <CardContent className="p-6">
              <div className="mb-4">
                <h4 className="text-destructive text-sm font-bold uppercase tracking-wider mb-1">Danger Zone</h4>
                <p className="text-xs text-muted-foreground font-mono">This action cannot be undone.</p>
              </div>
              <Button variant="destructive" className="w-full gap-2 font-bold tracking-wide uppercase h-11" onClick={handleDelete} disabled={deleteShift.isPending}>
                <Trash size={16} /> Delete Record
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
