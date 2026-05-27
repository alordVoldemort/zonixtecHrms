import { useState, useEffect, useMemo, useCallback } from 'react';
import { attendanceService } from '../services';
import type { Attendance } from '../../../types';
import type { LateSummary, MonthlySummary } from '../../../utils/attendanceUtils';
import type { MonthlyAttendanceApiData } from '../services/attendanceService';
import {
  normalizeTodayAttendance,
  normalizeMonthlyRecord,
  buildAttendanceMap,
  computeMonthlySummary,
  type RawTodayResponse,
} from '../../../utils/attendanceUtils';

const DEFAULT_LATE_SUMMARY: LateSummary = {
  lateMarks: 0,
  latePenalty: 'none',
  latePenaltyDesc: '',
};

export interface UseAttendanceReturn {
  todayAttendance: Attendance | null;
  monthlyAttendance: Attendance[];
  /** O(1) date-keyed map of monthly records — use instead of array.find() */
  attendanceMap: Record<string, Attendance>;
  monthlySummary: MonthlySummary;
  lateSummary: LateSummary;
  selectedMonth: number;
  selectedYear: number;
  todayLoading: boolean;
  monthlyLoading: boolean;
  todayError: string | null;
  monthlyError: string | null;
  setSelectedMonth: (month: number) => void;
  setSelectedYear: (year: number) => void;
  refetchToday: () => void;
  refetchMonthly: () => void;
}

export function useAttendance(): UseAttendanceReturn {
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [monthlyAttendance, setMonthlyAttendance] = useState<Attendance[]>([]);
  const [lateSummary, setLateSummary] = useState<LateSummary>(DEFAULT_LATE_SUMMARY);

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [todayLoading, setTodayLoading] = useState(true);
  const [monthlyLoading, setMonthlyLoading] = useState(true);
  const [todayError, setTodayError] = useState<string | null>(null);
  const [monthlyError, setMonthlyError] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // Fetch today
  // -------------------------------------------------------------------------
  const fetchToday = useCallback(async () => {
    setTodayLoading(true);
    setTodayError(null);
    try {
      const response = await attendanceService.getTodayAttendance();
      if (response.success && response.data) {
        setTodayAttendance(
          normalizeTodayAttendance(response.data as unknown as RawTodayResponse),
        );
      } else {
        setTodayAttendance(null);
      }
    } catch {
      setTodayError("Failed to load today's attendance. Please try again.");
      setTodayAttendance(null);
    } finally {
      setTodayLoading(false);
    }
  }, []);

  // -------------------------------------------------------------------------
  // Fetch monthly — recreated whenever selectedMonth/selectedYear changes,
  // which causes the effect below to re-run automatically.
  // -------------------------------------------------------------------------
  const fetchMonthly = useCallback(async () => {
    setMonthlyLoading(true);
    setMonthlyError(null);
    try {
      const response = await attendanceService.getMonthlyAttendance(
        selectedMonth,
        selectedYear,
      );
      if (response.success && response.data) {
        // Handle both the new full-object shape and the legacy array shape
        const data = response.data as unknown as MonthlyAttendanceApiData | unknown[];

        if (Array.isArray(data)) {
          // Legacy: service returned records array directly (pre-fix deploy)
          setMonthlyAttendance(
            (data as Parameters<typeof normalizeMonthlyRecord>[0][]).map(
              normalizeMonthlyRecord,
            ),
          );
          setLateSummary(DEFAULT_LATE_SUMMARY);
        } else {
          const typed = data as MonthlyAttendanceApiData;
          if (typed.summary) {
            setLateSummary({
              lateMarks: typed.summary.late_marks ?? 0,
              latePenalty: typed.summary.late_penalty ?? 'none',
              latePenaltyDesc: typed.summary.late_penalty_desc ?? '',
            });
          } else {
            setLateSummary(DEFAULT_LATE_SUMMARY);
          }
          setMonthlyAttendance(
            (typed.records ?? []).map(normalizeMonthlyRecord),
          );
        }
      } else {
        setMonthlyAttendance([]);
        setLateSummary(DEFAULT_LATE_SUMMARY);
      }
    } catch {
      setMonthlyError('Failed to load monthly attendance. Please try again.');
      setMonthlyAttendance([]);
    } finally {
      setMonthlyLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  // -------------------------------------------------------------------------
  // Effects — two focused effects, each with a single responsibility
  // -------------------------------------------------------------------------
  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  useEffect(() => {
    fetchMonthly();
  }, [fetchMonthly]); // re-runs when selectedMonth/selectedYear changes

  // -------------------------------------------------------------------------
  // Derived state — memoized to avoid re-computation on unrelated renders
  // -------------------------------------------------------------------------
  const attendanceMap = useMemo(
    () => buildAttendanceMap(monthlyAttendance),
    [monthlyAttendance],
  );

  const monthlySummary = useMemo(
    () => computeMonthlySummary(monthlyAttendance),
    [monthlyAttendance],
  );

  return {
    todayAttendance,
    monthlyAttendance,
    attendanceMap,
    monthlySummary,
    lateSummary,
    selectedMonth,
    selectedYear,
    todayLoading,
    monthlyLoading,
    todayError,
    monthlyError,
    setSelectedMonth,
    setSelectedYear,
    refetchToday: fetchToday,
    refetchMonthly: fetchMonthly,
  };
}
