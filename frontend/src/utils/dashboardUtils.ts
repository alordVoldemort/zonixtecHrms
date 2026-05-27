import type { Attendance, Task } from '../types';

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

export interface AttendanceSummary {
  present: number;
  halfDay: number;
  wfh: number;
  leave: number;
  absent: number;
}

export interface TaskStats {
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
}

/** Raw shape returned by GET /tasks/stats — backend may nest under "assigned" */
export interface RawTaskStatsResponse {
  pending?: number;
  in_progress?: number;
  completed?: number;
  overdue?: number;
  assigned?: {
    pending?: number;
    in_progress?: number;
    completed?: number;
    overdue?: number;
  };
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

const STATUS_KEY_MAP: Record<string, keyof AttendanceSummary> = {
  present:  'present',
  half_day: 'halfDay',
  wfh:      'wfh',
  leave:    'leave',
  absent:   'absent',
  holiday:  'absent', // treat holiday as absent for display purposes — adjust if needed
};

/** Derives an `AttendanceSummary` from the monthly attendance records array. */
export function computeAttendanceSummary(records: Attendance[]): AttendanceSummary {
  return records.reduce<AttendanceSummary>(
    (acc, att) => {
      const key = STATUS_KEY_MAP[att.status];
      if (key) acc[key]++;
      return acc;
    },
    { present: 0, halfDay: 0, wfh: 0, leave: 0, absent: 0 },
  );
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

/** Normalises the raw task stats API response (handles nested `assigned` key). */
export function normalizeTaskStats(raw: RawTaskStatsResponse): TaskStats {
  const src = ('assigned' in raw && raw.assigned) ? raw.assigned : raw;
  return {
    pending:    src.pending    ?? 0,
    inProgress: src.in_progress ?? 0,
    completed:  src.completed  ?? 0,
    overdue:    src.overdue    ?? 0,
  };
}

/** Extracts up to `limit` tasks from a paginated or plain-array API response. */
export function extractTasks(data: unknown, limit = 5): Task[] {
  if (Array.isArray(data)) return (data as Task[]).slice(0, limit);
  const typed = data as { items?: Task[]; data?: Task[] };
  if (typed?.items) return typed.items.slice(0, limit);
  if (typed?.data)  return typed.data.slice(0, limit);
  return [];
}
