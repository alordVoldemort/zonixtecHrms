import { useState, useEffect, useMemo, useCallback } from 'react';
import { attendanceService, taskService, leaveService } from '../services';
import type { Task, LeaveBalance, Attendance } from '../../../types';
import type { AttendanceSummary, TaskStats, RawTaskStatsResponse } from '../../../utils/dashboardUtils';
import { computeAttendanceSummary, normalizeTaskStats, extractTasks } from '../../../utils/dashboardUtils';
import type { MonthlyAttendanceApiData } from '../services/attendanceService';
import type { RawAttendanceRecord } from '../../../utils/attendanceUtils';
import { normalizeMonthlyRecord } from '../../../utils/attendanceUtils';
import { getAndUpdateLastLogin } from '../../../utils/deviceUtils';

export interface UseDashboardReturn {
  tasks: Task[];
  taskStats: TaskStats;
  leaveBalance: LeaveBalance | null;
  attendanceSummary: AttendanceSummary;
  lastLogin: string;
  tasksLoading: boolean;
  attendanceLoading: boolean;
  leaveLoading: boolean;
  tasksError: string | null;
  attendanceError: string | null;
  leaveError: string | null;
}

const DEFAULT_TASK_STATS: TaskStats = {
  pending: 0,
  inProgress: 0,
  completed: 0,
  overdue: 0,
};

export function useDashboard(): UseDashboardReturn {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskStats, setTaskStats] = useState<TaskStats>(DEFAULT_TASK_STATS);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [lastLogin] = useState<string>(() => getAndUpdateLastLogin());

  const [tasksLoading, setTasksLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [leaveLoading, setLeaveLoading] = useState(true);

  const [tasksError, setTasksError] = useState<string | null>(null);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // Fetch tasks + task stats
  // -------------------------------------------------------------------------
  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    setTasksError(null);
    try {
      const [tasksRes, statsRes] = await Promise.all([
        taskService.getMyTasks({ limit: 5 }),
        taskService.getTaskStats(),
      ]);

      if (tasksRes.success) {
        setTasks(extractTasks(tasksRes.data));
      }

      if (statsRes.success && statsRes.data) {
        setTaskStats(normalizeTaskStats(statsRes.data as unknown as RawTaskStatsResponse));
      }
    } catch {
      setTasksError('Failed to load tasks. Please refresh.');
    } finally {
      setTasksLoading(false);
    }
  }, []);

  // -------------------------------------------------------------------------
  // Fetch leave balance
  // -------------------------------------------------------------------------
  const fetchLeave = useCallback(async () => {
    setLeaveLoading(true);
    setLeaveError(null);
    try {
      const res = await leaveService.getLeaveBalance();
      if (res.success && res.data) {
        setLeaveBalance(res.data);
      }
    } catch {
      setLeaveError('Failed to load leave balance.');
    } finally {
      setLeaveLoading(false);
    }
  }, []);

  // -------------------------------------------------------------------------
  // Fetch monthly attendance
  // -------------------------------------------------------------------------
  const fetchAttendance = useCallback(async () => {
    setAttendanceLoading(true);
    setAttendanceError(null);
    try {
      const now = new Date();
      const res = await attendanceService.getMonthlyAttendance(
        now.getMonth() + 1,
        now.getFullYear(),
      );

      if (res.success && res.data) {
        // Handle both new { records, summary } shape and legacy array shape
        const data = res.data as unknown as MonthlyAttendanceApiData | RawAttendanceRecord[];
        const rawRecords = Array.isArray(data)
          ? data
          : (data as MonthlyAttendanceApiData).records ?? [];
        setAttendanceRecords(rawRecords.map(normalizeMonthlyRecord));
      }
    } catch {
      setAttendanceError('Failed to load attendance data.');
    } finally {
      setAttendanceLoading(false);
    }
  }, []);

  // -------------------------------------------------------------------------
  // Bootstrap — all three fetches run in parallel
  // -------------------------------------------------------------------------
  useEffect(() => {
    fetchTasks();
    fetchLeave();
    fetchAttendance();
  }, [fetchTasks, fetchLeave, fetchAttendance]);

  // -------------------------------------------------------------------------
  // Derived state — memoized
  // -------------------------------------------------------------------------
  const attendanceSummary = useMemo(
    () => computeAttendanceSummary(attendanceRecords),
    [attendanceRecords],
  );

  return {
    tasks,
    taskStats,
    leaveBalance,
    attendanceSummary,
    lastLogin,
    tasksLoading,
    attendanceLoading,
    leaveLoading,
    tasksError,
    attendanceError,
    leaveError,
  };
}
