import type { Attendance, AttendanceStatus } from '../types';
import { ATTENDANCE_COLORS } from '../config/constants';

// ---------------------------------------------------------------------------
// Raw API data shapes (snake_case from PHP backend)
// ---------------------------------------------------------------------------

export interface RawAttendanceRecord {
  id?: number;
  date?: string;
  punch_in?: string | null;
  punch_out?: string | null;
  punchIn?: string | null;
  punchOut?: string | null;
  status?: string;
  working_hours?: number | null;
  workingHours?: number | null;
  remarks?: string | null;
  is_late?: boolean;
  isLate?: boolean;
  leave_type?: string | null;
  leaveType?: string | null;
  synthetic?: boolean;
}

export interface RawTodayResponse {
  /** Nested format: { attendance: {...}, date: "YYYY-MM-DD" } */
  attendance?: RawAttendanceRecord;
  /** Always present at top level in the nested format */
  date?: string;
  /** Flat format: all fields directly on the object */
  id?: number;
  punch_in?: string | null;
  punch_out?: string | null;
  punchIn?: string | null;
  punchOut?: string | null;
  status?: string;
  working_hours?: number | null;
  workingHours?: number | null;
  remarks?: string | null;
}

// ---------------------------------------------------------------------------
// Derived / computed shapes
// ---------------------------------------------------------------------------

export interface LateSummary {
  lateMarks: number;
  latePenalty: 'none' | 'half_day' | 'full_day';
  latePenaltyDesc: string;
}

export interface MonthlySummary {
  workingDays: number;
  present: number;
  halfDay: number;
  leave: number;
  wfh: number;
  absent: number;
  lateMarks: number;
}

// ---------------------------------------------------------------------------
// Time helpers
// ---------------------------------------------------------------------------

/** Formats a time string (HH:MM:SS, HH:MM, or full datetime) to 12-hour display. */
export function formatTimeDisplay(timeStr?: string): string {
  if (!timeStr) return '-';

  if (/^\d{2}:\d{2}(:\d{2})?$/.test(timeStr)) {
    const [hours, minutes] = timeStr.split(':');
    const hour = parseInt(hours, 10);
    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${hour12.toString().padStart(2, '0')}:${minutes} ${period}`;
  }

  return new Date(timeStr).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Calculates working hours between punch-in and punch-out. */
export function calculateWorkingHours(punchIn?: string, punchOut?: string): string {
  if (!punchIn || !punchOut) return '-';

  const parseTime = (t: string): Date => {
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(t)) {
      const today = new Date();
      const [h, m, s = '0'] = t.split(':');
      today.setHours(parseInt(h, 10), parseInt(m, 10), parseInt(s, 10), 0);
      return today;
    }
    return new Date(t);
  };

  const diff =
    (parseTime(punchOut).getTime() - parseTime(punchIn).getTime()) /
    (1000 * 60 * 60);
  return diff > 0 ? `${diff.toFixed(2)} hrs` : '-';
}

// ---------------------------------------------------------------------------
// Calendar helpers
// ---------------------------------------------------------------------------

export function getDaysInMonth(month: number, year: number): number {
  return new Date(year, month, 0).getDate();
}

export function getFirstDayOfMonth(month: number, year: number): number {
  return new Date(year, month - 1, 1).getDay();
}

// ---------------------------------------------------------------------------
// Color / display helpers
// ---------------------------------------------------------------------------

export function getAttendanceColor(
  status: AttendanceStatus,
  leaveType?: string | null,
): string {
  if (status === 'leave' && leaveType === 'earned') {
    return (ATTENDANCE_COLORS as Record<string, string>).paid_leave;
  }
  return (ATTENDANCE_COLORS as Record<string, string>)[status] ?? '#9ca3af';
}

// ---------------------------------------------------------------------------
// Performance: O(1) lookup map
// ---------------------------------------------------------------------------

/** Builds a date-keyed map from monthly attendance records for O(1) access. */
export function buildAttendanceMap(
  records: Attendance[],
): Record<string, Attendance> {
  return records.reduce<Record<string, Attendance>>((acc, att) => {
    const dateKey = att.date?.substring(0, 10);
    if (dateKey) acc[dateKey] = att;
    return acc;
  }, {});
}

// ---------------------------------------------------------------------------
// Summary computation
// ---------------------------------------------------------------------------

export function computeMonthlySummary(records: Attendance[]): MonthlySummary {
  return records.reduce<MonthlySummary>(
    (acc, att) => {
      if (att.status !== 'holiday') acc.workingDays++;
      if (att.status === 'present') acc.present++;
      if (att.status === 'half_day') acc.halfDay++;
      if (att.status === 'leave') acc.leave++;
      if (att.status === 'wfh') acc.wfh++;
      if (att.status === 'absent') acc.absent++;
      if (att.isLate) acc.lateMarks++;
      return acc;
    },
    {
      workingDays: 0,
      present: 0,
      halfDay: 0,
      leave: 0,
      wfh: 0,
      absent: 0,
      lateMarks: 0,
    },
  );
}

// ---------------------------------------------------------------------------
// Normalization: raw API → typed Attendance
// ---------------------------------------------------------------------------

export function normalizeTodayAttendance(raw: RawTodayResponse): Attendance {
  const att: RawAttendanceRecord = raw.attendance ?? raw;
  return {
    id: att.id ?? 0,
    date: raw.date ?? '',
    punchIn: (att.punch_in ?? att.punchIn) ?? undefined,
    punchOut: (att.punch_out ?? att.punchOut) ?? undefined,
    status: (att.status as AttendanceStatus) || 'present',
    workingHours: (att.working_hours ?? att.workingHours) ?? undefined,
    remarks: att.remarks ?? undefined,
  } as Attendance;
}

export function normalizeMonthlyRecord(raw: RawAttendanceRecord): Attendance {
  return {
    id: raw.id ?? 0,
    date: raw.date ?? '',
    punchIn: (raw.punchIn ?? raw.punch_in) ?? undefined,
    punchOut: (raw.punchOut ?? raw.punch_out) ?? undefined,
    status: (raw.status as AttendanceStatus) || 'present',
    workingHours: (raw.workingHours ?? raw.working_hours) ?? undefined,
    remarks: raw.remarks ?? undefined,
    isLate: Boolean(raw.isLate ?? raw.is_late ?? false),
    leaveType: (raw.leaveType ?? raw.leave_type) ?? undefined,
    synthetic: raw.synthetic ?? false,
  } as Attendance;
}
