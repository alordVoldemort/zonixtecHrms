import type { LeaveRequest, LeaveStatus } from '../types';

export interface StatusBadgeConfig {
  variant: 'warning' | 'success' | 'danger' | 'default';
  label: string;
}

const STATUS_BADGE_MAP: Record<LeaveStatus, StatusBadgeConfig> = {
  pending: { variant: 'warning', label: 'Pending' },
  approved: { variant: 'success', label: 'Approved' },
  rejected: { variant: 'danger', label: 'Rejected' },
  cancelled: { variant: 'default', label: 'Cancelled' },
};

export function getStatusBadgeConfig(status: LeaveStatus): StatusBadgeConfig {
  return STATUS_BADGE_MAP[status] ?? { variant: 'default', label: status };
}

/**
 * Calculate the number of leave days for a date range.
 * Returns 0.5 when `isHalfDay` is true, regardless of the date range.
 */
export function calculateLeaveDays(
  fromDate: string,
  toDate: string,
  isHalfDay: boolean,
): number {
  if (!fromDate || !toDate) return 0;
  if (isHalfDay) return 0.5;
  const from = new Date(fromDate);
  const to = new Date(toDate);
  return Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

/**
 * Formats a date string to the Indian locale (e.g. "16 Apr 2026").
 */
export function formatLeaveDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('en-IN');
  } catch {
    return dateStr;
  }
}

/**
 * Returns the number of days in a leave record for display in the table.
 */
export function getLeaveDurationDisplay(leave: LeaveRequest): string {
  if (leave.isHalfDay) return '0.5';
  const days = calculateLeaveDays(leave.fromDate, leave.toDate, false);
  return String(days);
}
