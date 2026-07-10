import { useState, useMemo } from 'react';
import { useLocation } from 'wouter';
import { useListShifts, useGetSettings, useCreateShift, getListShiftsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { 
  format, startOfMonth, endOfMonth, eachDayOfInterval, isBefore, 
  addDays, startOfDay, getYear, differenceInDays 
} from 'date-fns';
import { ChevronLeft, ChevronRight, Loader2, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { Shift } from '@workspace/api-client-react';

type DayStatus = 
  | { type: 'on-duty', shift: Shift }
  | { type: 'travel', shift: Shift }
  | { type: 'predicted', predicted: { startDate: Date, endDate: Date } }
  | { type: 'off-duty' };

function getDayStatus(date: Date, shifts: Shift[], predictedShifts: {startDate: Date, endDate: Date}[], todayStart: Date): DayStatus {
  const dateStr = format(date, 'yyyy-MM-dd');
  
  const realShift = shifts.find(s => {
    return dateStr >= s.startDate && dateStr <= s.endDate;
  });
  
  if (realShift) {
    let isTravel = false;
    if (realShift.travelDays > 0) {
      const shiftDays = eachDayOfInterval({ start: new Date(realShift.startDate), end: new Date(realShift.endDate) });
      const tDays = realShift.travelDays;
      const firstPart = Math.ceil(tDays / 2);
      const lastPart = Math.floor(tDays / 2);
      
      const isFirstPart = dateStr >= format(shiftDays[0], 'yyyy-MM-dd') && dateStr <= format(shiftDays[Math.min(firstPart - 1, shiftDays.length - 1)], 'yyyy-MM-dd');
      const isLastPart = dateStr >= format(shiftDays[Math.max(shiftDays.length - lastPart, 0)], 'yyyy-MM-dd') && dateStr <= format(shiftDays[shiftDays.length - 1], 'yyyy-MM-dd');
      
      if (isFirstPart || isLastPart) {
        isTravel = true;
      }
    }
    return { type: isTravel ? 'travel' : 'on-duty', shift: realShift };
  }
  
  if (!isBefore(date, todayStart)) {
    const predicted = predictedShifts.find(p => {
      return date >= p.startDate && date <= p.endDate;
    });
    if (predicted) {
      return { type: 'predicted', predicted };
    }
  }
  
  return { type: 'off-duty' };
}

function MonthCalendar({ 
  month, 
  shifts, 
  predictedShifts, 
  onDayClick,
  todayStart
}: { 
  month: Date, 
  shifts: Shift[], 
  predictedShifts: {startDate: Date, endDate: Date}[],
  onDayClick: (status: DayStatus, date: Date) => void,
  todayStart: Date
}) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const startWeekDay = days[0].getDay(); 
  
  return (
    <div className="flex flex-col gap-2 p-4 bg-card rounded-xl border border-card-border shadow-sm">
      <h3 className="font-serif font-semibold text-lg text-card-foreground text-center uppercase tracking-widest">{format(month, 'MMMM')}</h3>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono text-muted-foreground mb-2 opacity-70">
        <div>S</div><div>M</div><div>T</div><div>W</div><div>T</div><div>F</div><div>S</div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startWeekDay }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square rounded-sm bg-transparent" />
        ))}
        {days.map(day => {
          const status = getDayStatus(day, shifts, predictedShifts, todayStart);
          
          let cellClass = "aspect-square flex items-center justify-center rounded-sm text-sm cursor-pointer transition-all duration-200 font-mono";
          
          if (status.type === 'on-duty') {
            cellClass = cn(cellClass, "bg-primary text-primary-foreground font-bold shadow-[0_0_8px_rgba(var(--primary),0.4)] z-10 scale-[1.05]");
          } else if (status.type === 'travel') {
            cellClass = cn(cellClass, "bg-cyan-600 text-white font-bold shadow-[0_0_8px_rgba(8,145,178,0.4)] z-10 scale-[1.05]");
          } else if (status.type === 'predicted') {
            cellClass = cn(cellClass, "border border-dashed border-primary/60 text-primary hover:bg-primary/10 hover:border-primary");
          } else {
            cellClass = cn(cellClass, "hover:bg-secondary text-foreground/70");
          }
          
          const isToday = day.getTime() === todayStart.getTime();
          if (isToday && status.type === 'off-duty') {
            cellClass = cn(cellClass, "bg-accent/20 text-accent-foreground font-bold");
          }
          
          return (
            <div 
              key={day.toISOString()} 
              className={cellClass}
              onClick={() => onDayClick(status, day)}
              title={status.type !== 'off-duty' ? status.type : undefined}
            >
              {format(day, 'd')}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Calendar() {
  const [currentYear, setCurrentYear] = useState(getYear(new Date()));
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: shifts = [], isLoading: isLoadingShifts } = useListShifts({ status: 'all' });
  const { data: settings, isLoading: isLoadingSettings } = useGetSettings();
  
  const createShift = useCreateShift();
  const [selectedPredicted, setSelectedPredicted] = useState<{startDate: Date, endDate: Date} | null>(null);
  const [vesselName, setVesselName] = useState("");

  const todayStart = useMemo(() => startOfDay(new Date()), []);

  const predictedShifts = useMemo(() => {
    if (!settings?.rotationStartDate || !settings.rotationOnDays || !settings.rotationOffDays) return [];
    
    const periods: {startDate: Date, endDate: Date}[] = [];
    const start = startOfDay(new Date(settings.rotationStartDate));
    const onDays = settings.rotationOnDays;
    const offDays = settings.rotationOffDays;
    const cycleDays = onDays + offDays;
    
    let cursor = start;
    const maxDate = new Date(currentYear + 2, 0, 1);
    
    if (isBefore(cursor, todayStart)) {
      const diff = differenceInDays(todayStart, cursor);
      const cyclesSince = Math.floor(diff / cycleDays);
      cursor = addDays(cursor, cyclesSince * cycleDays);
    }
    
    while (isBefore(cursor, maxDate)) {
      const periodStart = cursor;
      const periodEnd = addDays(cursor, onDays - 1);
      
      if (!isBefore(periodEnd, todayStart)) {
         periods.push({
           startDate: periodStart,
           endDate: periodEnd
         });
      }
      
      cursor = addDays(cursor, cycleDays);
    }
    return periods;
  }, [settings, currentYear, todayStart]);

  const handleDayClick = (status: DayStatus) => {
    if (status.type === 'on-duty' || status.type === 'travel') {
      setLocation(`/shifts/${status.shift.id}`);
    } else if (status.type === 'predicted') {
      setSelectedPredicted(status.predicted);
      setVesselName("");
    }
  };

  const handleCreatePredicted = () => {
    if (!selectedPredicted || !vesselName) return;
    
    createShift.mutate({
      data: {
        vesselName,
        startDate: format(selectedPredicted.startDate, 'yyyy-MM-dd'),
        endDate: format(selectedPredicted.endDate, 'yyyy-MM-dd'),
        status: 'planned'
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListShiftsQueryKey() });
        toast({ title: "Shift created", description: "Predicted shift has been planned." });
        setSelectedPredicted(null);
      }
    });
  };

  if (isLoadingShifts || isLoadingSettings) {
    return (
      <div className="flex py-32 items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const months = Array.from({ length: 12 }, (_, i) => new Date(currentYear, i, 1));

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground flex items-center gap-3">
            <CalendarDays className="w-8 h-8 text-primary" /> 
            Rotation Calendar
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-mono uppercase tracking-wider">
            Year-at-a-glance
          </p>
        </div>
        
        <div className="flex items-center gap-4 bg-secondary/30 p-2 rounded-lg border border-border w-fit">
          <Button variant="ghost" size="icon" onClick={() => setCurrentYear(y => y - 1)}>
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <span className="font-serif text-2xl font-bold w-20 text-center">{currentYear}</span>
          <Button variant="ghost" size="icon" onClick={() => setCurrentYear(y => y + 1)}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {months.map(month => (
          <MonthCalendar 
            key={month.toISOString()} 
            month={month} 
            shifts={shifts} 
            predictedShifts={predictedShifts} 
            onDayClick={handleDayClick}
            todayStart={todayStart}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 p-4 bg-secondary/20 rounded-lg border border-border justify-center font-mono text-xs uppercase tracking-wider text-muted-foreground mt-8">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-primary rounded-sm shadow-[0_0_8px_rgba(var(--primary),0.4)]" />
          <span>On Duty</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-cyan-600 rounded-sm shadow-[0_0_8px_rgba(8,145,178,0.4)]" />
          <span>Travel Day</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border border-dashed border-primary/60 bg-transparent rounded-sm" />
          <span>Predicted</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-accent/20 rounded-sm" />
          <span>Today</span>
        </div>
      </div>

      <Dialog open={!!selectedPredicted} onOpenChange={(open) => !open && setSelectedPredicted(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Confirm Shift</DialogTitle>
            <DialogDescription className="font-mono text-xs uppercase mt-2">
              Predicted Window: {selectedPredicted && format(selectedPredicted.startDate, 'MMM d, yyyy')} to {selectedPredicted && format(selectedPredicted.endDate, 'MMM d, yyyy')}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="font-mono text-xs uppercase text-muted-foreground tracking-wider">Vessel / Project Name</Label>
              <Input 
                value={vesselName} 
                onChange={e => setVesselName(e.target.value)} 
                placeholder="e.g. Deepwater Horizon"
                className="font-mono text-lg h-12"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedPredicted(null)}>Cancel</Button>
            <Button 
              disabled={!vesselName || createShift.isPending} 
              onClick={handleCreatePredicted}
              className="font-bold tracking-wide uppercase shadow-sm"
            >
              {createShift.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Create Planned Shift
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
