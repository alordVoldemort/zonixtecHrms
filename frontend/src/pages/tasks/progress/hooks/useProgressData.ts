import { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../../../../store';
import { projectService, attendanceService } from '../../../../services';
import type { Attendance } from '../../../../types';
import type { ProgressData, AttendanceMetrics, TaskMetrics, Warning, PerformanceLevel, ChartSegment, BarChartData } from '../types';
import type { ApiProgressData } from '../types';
import { transformProgressData, calculatePerformanceScore, generateWarnings, getPerformanceLevel } from '../utils';

export const useProgressData = () => {
  const { user } = useAuthStore();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Fetch progress data
        if (user?.id) {
          const progressResponse = await projectService.getEmployeeProgressDetail(user.id);
          if (progressResponse.success && progressResponse.data) {
            const transformedData = transformProgressData(progressResponse.data as unknown as ApiProgressData);
            setProgress(transformedData);
          } else {
            setError('Failed to fetch progress data');
          }
        }

        // Fetch attendance data for current month
        try {
          const now = new Date();
          const attendanceResponse = await attendanceService.getMonthlyAttendance(
            now.getMonth() + 1,
            now.getFullYear()
          );
          if (attendanceResponse.success && attendanceResponse.data) {
            setAttendance(Array.isArray(attendanceResponse.data) ? attendanceResponse.data : []);
          }
        } catch {
          // Don't fail the whole page if attendance fails
        }
      } catch {
        setError('Failed to load progress data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [user?.id]);

  // Calculate attendance metrics
  const attendanceMetrics: AttendanceMetrics = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const dayOfMonth = now.getDate();
    
    // Calculate working days up to today
    let workingDaysCount = 0;
    for (let d = 1; d <= dayOfMonth; d++) {
      const date = new Date(currentYear, currentMonth, d);
      const dayOfWeek = date.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Not Sunday or Saturday
        workingDaysCount++;
      }
    }

    const present = attendance.filter(a => a.status === 'present' || a.status === 'half_day').length;
    const halfDays = attendance.filter(a => a.status === 'half_day').length;
    // Calculate late arrivals based on punch in time (after 9:30 AM is considered late)
    const late = attendance.filter(a => {
      if (!a.punchIn) return false;
      const punchTime = new Date(`2000-01-01T${a.punchIn}`);
      const lateThreshold = new Date(`2000-01-01T09:30:00`);
      return punchTime > lateThreshold && !a.isLateApproved;
    }).length;
    const wfh = attendance.filter(a => a.status === 'wfh').length;
    const absent = attendance.filter(a => a.status === 'absent').length;

    const totalPresent = present + wfh - halfDays * 0.5;
    const attendanceRate = workingDaysCount > 0 ? Math.round((totalPresent / workingDaysCount) * 100) : 0;
    const punctualityRate = present > 0 ? Math.round(((present - late) / present) * 100) : 100;

    return {
      present,
      halfDays,
      late,
      wfh,
      absent,
      workingDays: workingDaysCount,
      totalDaysInMonth: daysInMonth,
      attendanceRate: Math.min(Math.max(attendanceRate, 0), 100),
      punctualityRate: Math.min(Math.max(punctualityRate, 0), 100)
    };
  }, [attendance]);

  // Calculate task metrics from taskStats
  const taskMetrics: TaskMetrics = useMemo(() => {
    if (!progress?.taskStats) {
      return {
        completionRate: 0,
        onTimeRate: 100,
        efficiencyRate: 100,
        avgTimePerTask: 0,
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        pendingTasks: 0,
        overdueTasks: 0,
        totalTimeMinutes: 0,
        totalEstimatedMinutes: 0
      };
    }

    const stats = progress.taskStats;
    const totalTasks = stats.totalTasks;
    const completedTasks = stats.completedTasks;
    const overdueTasks = stats.overdueTasks;
    const totalTimeMinutes = stats.totalTimeMinutes;
    const totalEstimatedMinutes = stats.totalEstimatedHours * 60; // Convert hours to minutes

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const onTimeRate = completedTasks > 0 ? Math.round(((completedTasks - overdueTasks) / completedTasks) * 100) : 100;
    
    // Efficiency: if you complete faster than estimated, efficiency > 100%
    const efficiencyRate = totalTimeMinutes > 0 && totalEstimatedMinutes > 0
      ? Math.round((totalEstimatedMinutes / totalTimeMinutes) * 100)
      : 100;

    // Average time per task in hours (round to 1 decimal)
    const avgTimePerTask = completedTasks > 0 
      ? Math.round((totalTimeMinutes / completedTasks / 60) * 10) / 10 
      : 0;

    return {
      completionRate,
      onTimeRate: Math.max(onTimeRate, 0),
      efficiencyRate: Math.min(efficiencyRate, 200), // Cap at 200%
      avgTimePerTask,
      totalTasks,
      completedTasks,
      inProgressTasks: stats.inProgressTasks,
      pendingTasks: stats.pendingTasks,
      overdueTasks,
      totalTimeMinutes,
      totalEstimatedMinutes
    };
  }, [progress?.taskStats]);

  // Calculate overall performance score
  const performanceScore = useMemo(() => {
    return calculatePerformanceScore(taskMetrics, attendanceMetrics);
  }, [taskMetrics, attendanceMetrics]);

  // Generate warnings
  const warnings: Warning[] = useMemo(() => {
    return generateWarnings(taskMetrics, attendanceMetrics);
  }, [attendanceMetrics, taskMetrics]);

  // Get performance level
  const performanceLevel: PerformanceLevel = useMemo(() => {
    return getPerformanceLevel(performanceScore);
  }, [performanceScore]);

  // Prepare chart data
  const taskDistributionData: ChartSegment[] = useMemo(() => [
    { value: taskMetrics.completedTasks, color: '#22c55e', label: 'Completed' },
    { value: taskMetrics.inProgressTasks, color: '#3b82f6', label: 'In Progress' },
    { value: taskMetrics.pendingTasks, color: '#f59e0b', label: 'Pending' },
    { value: taskMetrics.overdueTasks, color: '#ef4444', label: 'Overdue' }
  ], [taskMetrics]);

  const attendanceDistributionData: ChartSegment[] = useMemo(() => [
    { value: Math.max(attendanceMetrics.present - attendanceMetrics.halfDays, 0), color: '#22c55e', label: 'Present' },
    { value: attendanceMetrics.halfDays, color: '#f59e0b', label: 'Half Day' },
    { value: attendanceMetrics.wfh, color: '#3b82f6', label: 'WFH' },
    { value: attendanceMetrics.absent, color: '#ef4444', label: 'Absent' }
  ], [attendanceMetrics]);

  // Daily time logs for bar chart - fill in all 7 days with proper dates
  const dailyLogsData: BarChartData[] = useMemo(() => {
    const dayMap = new Map<string, { label: string; value: number; fullDate: string }>();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD format
      dayMap.set(dateStr, {
        label: date.toLocaleDateString('en-US', { weekday: 'short' }),
        value: 0,
        fullDate: dateStr
      });
    }
    
    // Fill in actual data from logs
    if (progress?.dailyTimeLogs && progress.dailyTimeLogs.length > 0) {
      progress.dailyTimeLogs.forEach(log => {
        const logDateStr = log.logDate; // Already in YYYY-MM-DD format
        if (dayMap.has(logDateStr)) {
          const existing = dayMap.get(logDateStr)!;
          existing.value = Math.round(log.totalMinutes / 60 * 10) / 10; // Convert to hours with 1 decimal
        }
      });
    }
    
    // Convert map to array sorted by date
    return Array.from(dayMap.values()).map(d => ({
      label: d.label,
      value: d.value
    }));
  }, [progress?.dailyTimeLogs]);

  // Calculate total time logged this week
  const weeklyTimeTotal = useMemo(() => {
    return dailyLogsData.reduce((sum, d) => sum + d.value, 0);
  }, [dailyLogsData]);

  return {
    user,
    progress,
    isLoading,
    error,
    attendanceMetrics,
    taskMetrics,
    performanceScore,
    performanceLevel,
    warnings,
    taskDistributionData,
    attendanceDistributionData,
    dailyLogsData,
    weeklyTimeTotal
  };
};
