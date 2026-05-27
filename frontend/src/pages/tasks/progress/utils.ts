import { 
  Award, TrendingUp, Target, Minus, AlertCircle, Calendar, CheckCircle2, Clock 
} from 'lucide-react';
import type { ApiProgressData, ProgressData, PerformanceLevel, Warning, AttendanceMetrics, TaskMetrics } from './types';

// Transform API response (snake_case) to frontend format (camelCase)
export const transformProgressData = (data: ApiProgressData): ProgressData => {
  const taskStats = data.task_stats || {
    total_tasks: 0,
    completed_tasks: 0,
    in_progress_tasks: 0,
    pending_tasks: 0,
    overdue_tasks: 0,
    total_time_minutes: 0,
    total_estimated_hours: 0
  };

  return {
    id: data.id,
    employeeId: data.employee_id,
    name: data.name,
    designation: data.designation,
    profilePhoto: data.profile_photo,
    departmentName: data.department_name,
    taskStats: {
      totalTasks: Number(taskStats.total_tasks) || 0,
      completedTasks: Number(taskStats.completed_tasks) || 0,
      inProgressTasks: Number(taskStats.in_progress_tasks) || 0,
      pendingTasks: Number(taskStats.pending_tasks) || 0,
      overdueTasks: Number(taskStats.overdue_tasks) || 0,
      totalTimeMinutes: Number(taskStats.total_time_minutes) || 0,
      totalEstimatedHours: Number(taskStats.total_estimated_hours) || 0
    },
    projects: (data.projects || []).map(p => ({
      id: p.id,
      name: p.name,
      code: p.code,
      status: p.status,
      memberRole: p.member_role,
      myTasks: Number(p.my_tasks) || 0,
      myCompleted: Number(p.my_completed) || 0
    })),
    recentCompleted: (data.recent_completed || []).map(t => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      completedAt: t.completed_at,
      timeSpentMinutes: Number(t.time_spent_minutes) || 0,
      projectName: t.project_name
    })),
    dailyTimeLogs: (data.daily_time_logs || []).map(l => ({
      logDate: l.log_date,
      totalMinutes: Number(l.total_minutes) || 0,
      logCount: Number(l.log_count) || 0
    })),
    performanceScore: Number(data.performance_score) || 0
  };
};

// Format minutes into human-readable time string
export const formatTime = (minutes: number): string => {
  if (!minutes || minutes === 0) return '0m';
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
};

// Get performance level based on score
export const getPerformanceLevel = (score: number): PerformanceLevel => {
  if (score >= 90) return { label: 'Outstanding', color: 'text-green-600', bg: 'bg-green-100', bgDark: 'bg-green-500', icon: Award };
  if (score >= 75) return { label: 'Excellent', color: 'text-blue-600', bg: 'bg-blue-100', bgDark: 'bg-blue-500', icon: TrendingUp };
  if (score >= 60) return { label: 'Good', color: 'text-indigo-600', bg: 'bg-indigo-100', bgDark: 'bg-indigo-500', icon: Target };
  if (score >= 40) return { label: 'Average', color: 'text-yellow-600', bg: 'bg-yellow-100', bgDark: 'bg-yellow-500', icon: Minus };
  return { label: 'Needs Improvement', color: 'text-red-600', bg: 'bg-red-100', bgDark: 'bg-red-500', icon: AlertCircle };
};

// Get the appropriate icon component for a warning type
export const getWarningIconComponent = (iconType: string) => {
  switch (iconType) {
    case 'calendar': return Calendar;
    case 'tasks': return CheckCircle2;
    case 'clock': return Clock;
    default: return AlertCircle;
  }
};

// Calculate overall performance score with proper weighting
export const calculatePerformanceScore = (
  taskMetrics: TaskMetrics,
  attendanceMetrics: AttendanceMetrics
): number => {
  // Weights: Task Completion 35%, On-Time 15%, Attendance 30%, Punctuality 20%
  const taskWeight = 0.35;
  const onTimeWeight = 0.15;
  const attendanceWeight = 0.30;
  const punctualityWeight = 0.20;

  // Base scores
  const taskScore = taskMetrics.completionRate * taskWeight;
  const onTimeScore = taskMetrics.onTimeRate * onTimeWeight;
  const attendanceScore = attendanceMetrics.attendanceRate * attendanceWeight;
  const punctualityScore = attendanceMetrics.punctualityRate * punctualityWeight;

  // Apply penalties for very low attendance or task completion
  let penaltyMultiplier = 1;

  if (attendanceMetrics.attendanceRate < 50) {
    // Severe attendance penalty - reduce overall score by 20-40%
    penaltyMultiplier *= 0.6 + (attendanceMetrics.attendanceRate / 125); // 0.6-1.0 range
  } else if (attendanceMetrics.attendanceRate < 70) {
    // Moderate attendance penalty - reduce by 10-20%
    penaltyMultiplier *= 0.8 + (attendanceMetrics.attendanceRate / 350); // 0.8-1.0 range
  }

  if (taskMetrics.completionRate < 40) {
    // Low task completion penalty
    penaltyMultiplier *= 0.7 + (taskMetrics.completionRate / 133); // 0.7-1.0 range
  }

  // If there are overdue tasks, apply additional penalty
  if (taskMetrics.overdueTasks > 0 && taskMetrics.totalTasks > 0) {
    const overdueRatio = taskMetrics.overdueTasks / taskMetrics.totalTasks;
    penaltyMultiplier *= (1 - overdueRatio * 0.3); // Up to 30% penalty for overdue
  }

  const rawScore = taskScore + onTimeScore + attendanceScore + punctualityScore;
  const finalScore = Math.round(rawScore * penaltyMultiplier);

  return Math.max(0, Math.min(100, finalScore));
};

// Generate warnings based on metrics
export const generateWarnings = (
  taskMetrics: TaskMetrics,
  attendanceMetrics: AttendanceMetrics
): Warning[] => {
  const warningsList: Warning[] = [];

  if (attendanceMetrics.attendanceRate < 50) {
    warningsList.push({
      type: 'critical',
      message: `Low attendance (${attendanceMetrics.attendanceRate}%) - This significantly affects your performance score`,
      iconType: 'calendar'
    });
  } else if (attendanceMetrics.attendanceRate < 70) {
    warningsList.push({
      type: 'warning',
      message: `Attendance below target (${attendanceMetrics.attendanceRate}%) - Aim for 80%+ attendance`,
      iconType: 'calendar'
    });
  }

  if (taskMetrics.completionRate < 40 && taskMetrics.totalTasks > 0) {
    warningsList.push({
      type: 'critical',
      message: `Low task completion (${taskMetrics.completionRate}%) - Focus on completing pending tasks`,
      iconType: 'tasks'
    });
  }

  if (taskMetrics.overdueTasks > 2) {
    warningsList.push({
      type: 'warning',
      message: `${taskMetrics.overdueTasks} overdue tasks - Prioritize completing these`,
      iconType: 'clock'
    });
  }

  return warningsList;
};
