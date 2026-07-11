import { useListShifts } from '@workspace/api-client-react';
import { getCurrentShift, getLiveStatus, type LiveStatus } from '@/lib/shift-status';

/**
 * Loads every shift and derives the live onboard/home status from today's
 * date. Shared by the dashboard hero and the Logbook's "Current" tab so both
 * agree on whether the user is at sea right now.
 */
export function useLiveStatus() {
  const { data: shifts, isLoading } = useListShifts();
  const status: LiveStatus | null = shifts ? getLiveStatus(shifts) : null;
  const currentShift = shifts ? getCurrentShift(shifts) : undefined;
  return { status, currentShift, shifts: shifts ?? [], isLoading };
}
