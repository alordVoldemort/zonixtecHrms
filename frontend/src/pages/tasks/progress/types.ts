import type { ComponentType } from 'react';

// Type for API response data (snake_case from backend)
export interface ApiProgressData {
  id: number;
  employee_id: string;
  name: string;
  designation?: string;
  profile_photo?: string;
  department_name?: string;
  task_stats?: {
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    total_time_minutes: number;
    total_estimated_hours: number;
  };
  projects?: Array<{
    id: number;
    name: string;
    code: string;
    status: string;
    member_role: string;
    my_tasks: number;
    my_completed: number;
  }>;
  recent_completed?: Array<{
    id: number;
    title: string;
    priority: string;
    completed_at: string;
    time_spent_minutes: number;
    project_name?: string;
  }>;
  daily_time_logs?: Array<{
    log_date: string;
    total_minutes: number;
    log_count: number;
  }>;
  performance_score?: number;
}

// Transformed type for frontend use
export interface ProgressData {
  id: number;
  employeeId: string;
  name: string;
  designation?: string;
  profilePhoto?: string;
  departmentName?: string;
  taskStats: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    totalTimeMinutes: number;
    totalEstimatedHours: number;
  };
  projects: Array<{
    id: number;
    name: string;
    code: string;
    status: string;
    memberRole: string;
    myTasks: number;
    myCompleted: number;
  }>;
  recentCompleted: Array<{
    id: number;
    title: string;
    priority: string;
    completedAt: string;
    timeSpentMinutes: number;
    projectName?: string;
  }>;
  dailyTimeLogs: Array<{
    logDate: string;
    totalMinutes: number;
    logCount: number;
  }>;
  performanceScore: number;
}

export interface AttendanceMetrics {
  present: number;
  halfDays: number;
  late: number;
  wfh: number;
  absent: number;
  workingDays: number;
  totalDaysInMonth: number;
  attendanceRate: number;
  punctualityRate: number;
}

export interface TaskMetrics {
  completionRate: number;
  onTimeRate: number;
  efficiencyRate: number;
  avgTimePerTask: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  totalTimeMinutes: number;
  totalEstimatedMinutes: number;
}

export interface Warning {
  type: 'critical' | 'warning';
  message: string;
  iconType: 'calendar' | 'tasks' | 'clock' | 'alert';
}

export interface PerformanceLevel {
  label: string;
  color: string;
  bg: string;
  bgDark: string;
  icon: ComponentType<{ className?: string }>;
}

export interface ChartSegment {
  value: number;
  color: string;
  label: string;
}

export interface BarChartData {
  label: string;
  value: number;
}
