    import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Button } from '../../components/ui';
import api from '../../services/api';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area,
  RadialBarChart, RadialBar
} from 'recharts';
import { 
  RefreshCw, Users, CheckCircle2, Clock, TrendingUp, Building2, Target,
  AlertTriangle, BarChart3, Calendar, ChevronDown, FileText,
  Award, Briefcase, Activity, Timer,
  PieChart as PieChartIcon, UserCheck, ListChecks
} from 'lucide-react';

// ── Types ────────────────────────────────────
interface DepartmentStats {
  name: string;
  employees: number;
  tasks: number;
  completed: number;
  attendance_rate: number;
}

interface PerformerData {
  name: string;
  department: string;
  score: number;
  tasks_completed: number;
  on_time_rate: number;
}

interface ReportData {
  summary: {
    total_employees: number;
    active_employees: number;
    on_leave: number;
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    avg_completion_rate: number;
    avg_attendance_rate: number;
    avg_on_time_rate: number;
    total_projects: number;
    active_projects: number;
  };
  departments: DepartmentStats[];
  top_performers: PerformerData[];
  low_performers: PerformerData[];
  task_trend: { date: string; completed: number; created: number }[];
  attendance_trend: { date: string; present: number; absent: number; late: number }[];
}

type ReportTab = 'overview' | 'attendance' | 'tasks' | 'performance' | 'departments';

// ── Constants ────────────────────────────────
const COLORS = {
  primary: '#6366f1',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#3b82f6',
  purple: '#8b5cf6',
  cyan: '#06b6d4',
  pink: '#ec4899',
};

// ── Component ────────────────────────────────
export const VPReports: React.FC<{ role?: string }> = ({ role = 'vp' }) => {
  const [data, setData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [dateFilterMode, setDateFilterMode] = useState<'range' | 'specific'>('range');

  useEffect(() => {
    fetchReportData();
  }, [dateRange, selectedDate, dateFilterMode]);

  const fetchReportData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Build date params based on filter mode
      const dateParams = dateFilterMode === 'specific' && selectedDate
        ? `date=${selectedDate}`
        : `range=${dateRange}`;
      
      const [empRes, taskRes, progressRes, deptRes, projectRes, attendanceRes, taskTrendRes, attendanceTrendRes] = await Promise.all([
        api.get(`/reports/employees?${dateParams}`).catch(() => ({ data: { data: {} } })),
        api.get(`/reports/tasks?${dateParams}`).catch(() => ({ data: { data: {} } })),
        api.get(`/employee-progress?${dateFilterMode === 'specific' && selectedDate ? `date_from=${selectedDate}&date_to=${selectedDate}` : ''}`).catch(() => ({ data: { data: [] } })),
        api.get(`/reports/dept-stats?${dateParams}`).catch(() => ({ data: { data: [] } })),
        api.get(`/projects/stats?${dateParams}`).catch(() => ({ data: { data: {} } })),
        api.get(`/reports/attendance?${dateParams}`).catch(() => ({ data: { data: {} } })),
        api.get(`/reports/task-trend?${dateParams}`).catch(() => ({ data: { data: [] } })),
        api.get(`/reports/attendance-trend?${dateParams}`).catch(() => ({ data: { data: [] } })),
      ]);

      const empData      = empRes.data?.data?.overview || empRes.data?.data || {};
      const taskData     = taskRes.data?.data || {};
      const progressData = progressRes.data?.data || [];
      const deptData     = deptRes.data?.data || [];
      const projectData  = projectRes.data?.data?.projects || projectRes.data?.data || {};
      const attendanceData = attendanceRes.data?.data || {};

      // Real trend data from dedicated endpoints
      const taskTrend       = Array.isArray(taskTrendRes.data?.data) ? taskTrendRes.data.data : [];
      const attendanceTrend = Array.isArray(attendanceTrendRes.data?.data) ? attendanceTrendRes.data.data : [];

      // Department stats from /reports/dept-stats (includes tasks + attendance_rate)
      const departments: DepartmentStats[] = deptData.map((d: any) => ({
        name: d.name?.length > 15 ? d.name.slice(0, 15) + '…' : d.name || 'Unknown',
        employees: parseInt(d.employees) || parseInt(d.employee_count) || 0,
        tasks: parseInt(d.tasks) || parseInt(d.total_tasks) || 0,
        completed: parseInt(d.completed) || parseInt(d.completed_tasks) || 0,
        attendance_rate: parseFloat(d.attendance_rate) || 0,
      }));

      // Employee-level averages from progress data
      const avgCompletion = progressData.length > 0
        ? Math.round(progressData.reduce((sum: number, e: any) => sum + (parseFloat(e.completion_rate) || 0), 0) / progressData.length)
        : 0;
      const avgOnTime = progressData.length > 0
        ? Math.round(progressData.reduce((sum: number, e: any) => sum + (parseFloat(e.on_time_rate) || 0), 0) / progressData.length)
        : 0;

      // Attendance rate from /reports/attendance by_status summary
      const byStatus: any[] = attendanceData.summary?.by_status || [];
      const attPresent  = parseInt(byStatus.find((s: any) => s.status === 'present')?.count || '0');
      const attHalfDay  = parseInt(byStatus.find((s: any) => s.status === 'half_day')?.count || '0');
      const attAbsent   = parseInt(byStatus.find((s: any) => s.status === 'absent')?.count || '0');
      const attTotal    = attPresent + attHalfDay + attAbsent;
      const avgAttendanceRate = attTotal > 0
        ? Math.round((attPresent + attHalfDay * 0.5) * 100 / attTotal)
        : (progressData.length > 0
            ? Math.round(progressData.reduce((s: number, e: any) => s + (parseFloat(e.attendance_rate) || 0), 0) / progressData.length)
            : 0);

      // Sort performers by completion rate
      const sorted = [...progressData]
        .filter((p: any) => (parseInt(p.total_tasks) || 0) > 0)
        .sort((a: any, b: any) => (parseFloat(b.completion_rate) || 0) - (parseFloat(a.completion_rate) || 0));

      const mapPerformer = (p: any) => ({
        name: p.name || 'Unknown',
        department: p.department_name || 'N/A',
        score: parseFloat(p.completion_rate) || 0,
        tasks_completed: parseInt(p.completed_tasks) || 0,
        on_time_rate: parseFloat(p.on_time_rate) || 0,
      });

      setData({
        summary: {
          total_employees:    parseInt(empData.total)    || progressData.length || 0,
          active_employees:   parseInt(empData.active)   || progressData.length || 0,
          on_leave:           parseInt(empData.on_leave) || 0,
          total_tasks:        parseInt(taskData.total)       || 0,
          completed_tasks:    parseInt(taskData.completed)   || 0,
          in_progress_tasks:  parseInt(taskData.in_progress) || 0,
          pending_tasks:      parseInt(taskData.pending)     || 0,
          overdue_tasks:      parseInt(taskData.overdue)     || 0,
          avg_completion_rate: avgCompletion,
          avg_attendance_rate: avgAttendanceRate,
          avg_on_time_rate:    avgOnTime,
          total_projects:  parseInt(projectData.total)  || 0,
          active_projects: parseInt(projectData.active) || 0,
        },
        departments,
        top_performers: sorted.slice(0, 10).map(mapPerformer),
        low_performers: sorted.slice(-10).reverse().map(mapPerformer),
        task_trend:       taskTrend,
        attendance_trend: attendanceTrend,
      });
    } catch {
      setError('Failed to load report data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Chart Data ─────────────────────────────
  const taskDistribution = useMemo(() => {
    if (!data) return [];
    return [
      { name: 'Completed', value: data.summary.completed_tasks, color: COLORS.success },
      { name: 'In Progress', value: data.summary.in_progress_tasks, color: COLORS.info },
      { name: 'Pending', value: data.summary.pending_tasks, color: COLORS.warning },
      { name: 'Overdue', value: data.summary.overdue_tasks, color: COLORS.danger }
    ].filter(d => d.value > 0);
  }, [data]);

  const performanceRadial = useMemo(() => {
    if (!data) return [];
    return [
      { name: 'Completion Rate', value: data.summary.avg_completion_rate, fill: COLORS.success },
      { name: 'On-Time Rate', value: data.summary.avg_on_time_rate, fill: COLORS.info },
      { name: 'Attendance Rate', value: data.summary.avg_attendance_rate, fill: COLORS.purple }
    ];
  }, [data]);

  const departmentChartData = useMemo(() => {
    if (!data) return [];
    return data.departments.slice(0, 8).map(d => ({
      ...d,
      completion_rate: d.tasks > 0 ? Math.round(d.completed * 100 / d.tasks) : 0
    }));
  }, [data]);

  // ── Helpers ────────────────────────────────
  const getPerformanceBadge = (score: number) => {
    if (score >= 80) return { label: 'Excellent', color: 'bg-green-100 text-green-700' };
    if (score >= 60) return { label: 'Good', color: 'bg-blue-100 text-blue-700' };
    if (score >= 40) return { label: 'Average', color: 'bg-yellow-100 text-yellow-700' };
    return { label: 'Low', color: 'bg-red-100 text-red-700' };
  };

  const tabs: { id: ReportTab; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'attendance', label: 'Attendance', icon: UserCheck },
    { id: 'tasks', label: 'Tasks', icon: ListChecks },
    { id: 'performance', label: 'Performance', icon: Award },
    { id: 'departments', label: 'Departments', icon: Building2 }
  ];

  // ── Render ─────────────────────────────────
  return (
    <DashboardLayout role={role as any} title="Reports & Analytics">
      <div className="flex flex-col gap-5 md:gap-6">

        {/* ─── Header ───────────────────────────── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Reports & Analytics</h1>
                <p className="text-sm text-indigo-200 mt-0.5">Comprehensive insights across the organization</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              {/* Filter Mode Toggle */}
              <div className="flex gap-1 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-1">
                <button
                  onClick={() => setDateFilterMode('range')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                    dateFilterMode === 'range'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  Range
                </button>
                <button
                  onClick={() => setDateFilterMode('specific')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                    dateFilterMode === 'specific'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  Date
                </button>
              </div>

              {/* Date Range Selector (shown when mode is 'range') */}
              {dateFilterMode === 'range' && (
                <div className="relative">
                  <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value as any)}
                    className="appearance-none pl-3 pr-8 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white text-sm focus:ring-2 focus:ring-white/50 cursor-pointer"
                  >
                    <option value="week" className="text-gray-900">Last 7 Days</option>
                    <option value="month" className="text-gray-900">Last 30 Days</option>
                    <option value="quarter" className="text-gray-900">Last Quarter</option>
                    <option value="year" className="text-gray-900">Last Year</option>
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70 pointer-events-none" />
                </div>
              )}

              {/* Calendar Date Picker (shown when mode is 'specific') */}
              {dateFilterMode === 'specific' && (
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Quick Date Presets */}
                  <div className="flex gap-1 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-1">
                    <button
                      onClick={() => {
                        const today = new Date().toISOString().split('T')[0];
                        setSelectedDate(today);
                      }}
                      className="px-2 py-1 text-xs font-medium text-white hover:bg-white/10 rounded-lg transition-all"
                      title="Today"
                    >
                      Today
                    </button>
                    <button
                      onClick={() => {
                        const yesterday = new Date();
                        yesterday.setDate(yesterday.getDate() - 1);
                        setSelectedDate(yesterday.toISOString().split('T')[0]);
                      }}
                      className="px-2 py-1 text-xs font-medium text-white hover:bg-white/10 rounded-lg transition-all"
                      title="Yesterday"
                    >
                      Yesterday
                    </button>
                  </div>
                  
                  {/* Date Picker */}
                  <div className="relative">
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70 pointer-events-none" />
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        className="pl-9 pr-3 py-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white text-sm focus:ring-2 focus:ring-white/50 cursor-pointer [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:brightness-200"
                      />
                    </div>
                    {selectedDate && (
                      <button
                        onClick={() => setSelectedDate('')}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs font-bold transition-colors shadow-lg"
                        title="Clear date"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              )}

              <button
                onClick={fetchReportData}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl text-white text-sm font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* ─── Tab Navigation ───────────────────── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-1.5 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ─── Current Filter Info ──────────────── */}
        {!isLoading && data && (
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 rounded-xl p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white rounded-lg shadow-sm">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Viewing Reports For</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {dateFilterMode === 'specific' && selectedDate ? (
                      <>
                        {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })}
                      </>
                    ) : (
                      <>
                        {dateRange === 'week' && 'Last 7 Days'}
                        {dateRange === 'month' && 'Last 30 Days'}
                        {dateRange === 'quarter' && 'Last Quarter'}
                        {dateRange === 'year' && 'Last Year'}
                      </>
                    )}
                  </p>
                </div>
              </div>
              {dateFilterMode === 'specific' && selectedDate && (
                <button
                  onClick={() => setSelectedDate('')}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  View All Data
                </button>
              )}
            </div>
          </div>
        )}

        {/* ─── Loading ──────────────────────────── */}
        {isLoading && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-sm text-gray-500">Loading report data...</p>
          </div>
        )}

        {/* ─── Error ────────────────────────────── */}
        {error && !isLoading && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
            <p className="text-sm text-red-700 flex-1">{error}</p>
            <button onClick={fetchReportData} className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-medium">
              Retry
            </button>
          </div>
        )}

        {/* ─── Report Content ───────────────────── */}
        {!isLoading && data && (
          <>
            {/* ═══ OVERVIEW TAB ═══ */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                {/* Summary Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-blue-100 rounded-lg shrink-0">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Total Employees</p>
                        <p className="text-lg sm:text-xl font-bold text-gray-900">{data.summary.total_employees}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-green-100 rounded-lg shrink-0">
                        <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Active Today</p>
                        <p className="text-lg sm:text-xl font-bold text-gray-900">{data.summary.active_employees - data.summary.on_leave}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-purple-100 rounded-lg shrink-0">
                        <ListChecks className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Total Tasks</p>
                        <p className="text-lg sm:text-xl font-bold text-gray-900">{data.summary.total_tasks}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-emerald-100 rounded-lg shrink-0">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Completed</p>
                        <p className="text-lg sm:text-xl font-bold text-gray-900">{data.summary.completed_tasks}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-indigo-100 rounded-lg shrink-0">
                        <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Projects</p>
                        <p className="text-lg sm:text-xl font-bold text-gray-900">{data.summary.total_projects}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-red-100 rounded-lg shrink-0">
                        <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Overdue</p>
                        <p className="text-lg sm:text-xl font-bold text-gray-900">{data.summary.overdue_tasks}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Task Distribution Pie */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <PieChartIcon className="w-4 h-4 text-indigo-600" /> Task Status Distribution
                    </h3>
                    {taskDistribution.length > 0 ? (
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie
                            data={taskDistribution}
                            cx="50%" cy="50%"
                            innerRadius={50} outerRadius={80}
                            paddingAngle={3}
                            dataKey="value"
                            stroke="none"
                          >
                            {taskDistribution.map((d, i) => <Cell key={i} fill={d.color} />)}
                          </Pie>
                          <RechartsTooltip formatter={(value: any, name: any) => [`${value} tasks`, name]} />
                          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No task data</div>
                    )}
                  </div>

                  {/* Performance Radial */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Target className="w-4 h-4 text-indigo-600" /> Key Performance Metrics
                    </h3>
                    <ResponsiveContainer width="100%" height={220}>
                      <RadialBarChart cx="50%" cy="50%" innerRadius="30%" outerRadius="90%" data={performanceRadial} startAngle={180} endAngle={0}>
                        <RadialBar background dataKey="value" cornerRadius={10} />
                        <RechartsTooltip formatter={(value: any, name: any) => [`${value}%`, name]} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px' }} />
                      </RadialBarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Quick Metrics */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-indigo-600" /> Performance Summary
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-gray-600">Task Completion Rate</span>
                          <span className="text-sm font-bold text-gray-900">{data.summary.avg_completion_rate}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${data.summary.avg_completion_rate}%`, backgroundColor: COLORS.success }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-gray-600">On-Time Delivery</span>
                          <span className="text-sm font-bold text-gray-900">{data.summary.avg_on_time_rate}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${data.summary.avg_on_time_rate}%`, backgroundColor: COLORS.info }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs text-gray-600">Attendance Rate</span>
                          <span className="text-sm font-bold text-gray-900">{data.summary.avg_attendance_rate}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${data.summary.avg_attendance_rate}%`, backgroundColor: COLORS.purple }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Task Trend Area Chart */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-indigo-600" /> Task Completion Trend
                  </h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={data.task_trend}>
                      <defs>
                        <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={COLORS.success} stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={COLORS.info} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={COLORS.info} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <RechartsTooltip />
                      <Area type="monotone" dataKey="completed" stroke={COLORS.success} fillOpacity={1} fill="url(#colorCompleted)" name="Completed" />
                      <Area type="monotone" dataKey="created" stroke={COLORS.info} fillOpacity={1} fill="url(#colorCreated)" name="Created" />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* ═══ ATTENDANCE TAB ═══ */}
            {activeTab === 'attendance' && (
              <div className="space-y-5">
                {/* Attendance Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-green-50 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                      <div>
                        <p className="text-xs text-gray-500">Avg Attendance</p>
                        <p className="text-2xl font-bold text-gray-900">{data.summary.avg_attendance_rate}%</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <Users className="w-6 h-6 text-blue-600" />
                      <div>
                        <p className="text-xs text-gray-500">Active Employees</p>
                        <p className="text-2xl font-bold text-gray-900">{data.summary.active_employees}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-orange-50 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-6 h-6 text-orange-600" />
                      <div>
                        <p className="text-xs text-gray-500">On Leave</p>
                        <p className="text-2xl font-bold text-gray-900">{data.summary.on_leave}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <UserCheck className="w-6 h-6 text-emerald-600" />
                      <div>
                        <p className="text-xs text-gray-500">Present Today</p>
                        <p className="text-2xl font-bold text-gray-900">{data.summary.active_employees - data.summary.on_leave}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Attendance Trend */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600" /> Attendance Trend
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={data.attendance_trend}>
                      <defs>
                        <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.4}/>
                          <stop offset="95%" stopColor={COLORS.success} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <RechartsTooltip />
                      <Area type="monotone" dataKey="present" stroke={COLORS.success} fillOpacity={1} fill="url(#colorPresent)" name="Present" />
                      <Area type="monotone" dataKey="absent" stroke={COLORS.danger} fill={COLORS.danger} fillOpacity={0.2} name="Absent" />
                      <Area type="monotone" dataKey="late" stroke={COLORS.warning} fill={COLORS.warning} fillOpacity={0.2} name="Late" />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Department Attendance */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-600" /> Attendance by Department
                  </h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={departmentChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={100} />
                      <RechartsTooltip formatter={(value: any) => [`${value}%`, 'Attendance Rate']} />
                      <Bar dataKey="attendance_rate" fill={COLORS.success} radius={[0, 4, 4, 0]} name="Attendance Rate" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* ═══ TASKS TAB ═══ */}
            {activeTab === 'tasks' && (
              <div className="space-y-5">
                {/* Task Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
                    <ListChecks className="w-6 h-6 mx-auto mb-2 text-blue-600" />
                    <p className="text-2xl font-bold text-gray-900">{data.summary.total_tasks}</p>
                    <p className="text-xs text-gray-500">Total Tasks</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
                    <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-green-600" />
                    <p className="text-2xl font-bold text-gray-900">{data.summary.completed_tasks}</p>
                    <p className="text-xs text-gray-500">Completed</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
                    <Timer className="w-6 h-6 mx-auto mb-2 text-purple-600" />
                    <p className="text-2xl font-bold text-gray-900">{data.summary.in_progress_tasks}</p>
                    <p className="text-xs text-gray-500">In Progress</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
                    <Clock className="w-6 h-6 mx-auto mb-2 text-yellow-600" />
                    <p className="text-2xl font-bold text-gray-900">{data.summary.pending_tasks}</p>
                    <p className="text-xs text-gray-500">Pending</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
                    <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-red-600" />
                    <p className="text-2xl font-bold text-gray-900">{data.summary.overdue_tasks}</p>
                    <p className="text-xs text-gray-500">Overdue</p>
                  </div>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Task Distribution */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Task Distribution</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={taskDistribution}
                          cx="50%" cy="50%"
                          outerRadius={100}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {taskDistribution.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <RechartsTooltip formatter={(value: any, name: any) => [`${value} tasks`, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Department Tasks */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Department Task Performance</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={departmentChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={60} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <RechartsTooltip />
                        <Bar dataKey="tasks" fill={COLORS.info} name="Total Tasks" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="completed" fill={COLORS.success} name="Completed" radius={[4, 4, 0, 0]} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Completion Rate by Department */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-4">Completion Rate by Department</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {departmentChartData.map((dept, i) => (
                      <div key={i} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">{dept.name}</span>
                          <span className="text-sm font-bold text-gray-900">{dept.completion_rate}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${dept.completion_rate}%`,
                              backgroundColor: dept.completion_rate >= 70 ? COLORS.success : dept.completion_rate >= 50 ? COLORS.warning : COLORS.danger
                            }}
                          />
                        </div>
                        <p className="text-[10px] text-gray-500 mt-1.5">{dept.completed} of {dept.tasks} tasks</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ═══ PERFORMANCE TAB ═══ */}
            {activeTab === 'performance' && (
              <div className="space-y-5">
                {/* Performance Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.success}20` }}>
                        <Target className="w-5 h-5" style={{ color: COLORS.success }} />
                      </div>
                      <span className="text-sm text-gray-600">Avg Completion Rate</span>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{data.summary.avg_completion_rate}%</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.info}20` }}>
                        <Clock className="w-5 h-5" style={{ color: COLORS.info }} />
                      </div>
                      <span className="text-sm text-gray-600">On-Time Delivery</span>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{data.summary.avg_on_time_rate}%</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 rounded-lg" style={{ backgroundColor: `${COLORS.warning}20` }}>
                        <Award className="w-5 h-5" style={{ color: COLORS.warning }} />
                      </div>
                      <span className="text-sm text-gray-600">Top Performers</span>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{data.top_performers.filter(p => p.score >= 80).length}</p>
                  </div>
                </div>

                {/* Top & Low Performers */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Top Performers */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <Award className="w-4 h-4 text-green-600" /> Top Performers
                    </h3>
                    <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
                      {data.top_performers.map((p, i) => {
                        const badge = getPerformanceBadge(p.score);
                        return (
                          <div key={i} className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 ${
                                i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-gray-400' : i === 2 ? 'bg-amber-600' : 'bg-indigo-500'
                              }`}>
                                {i + 1}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">{p.name}</p>
                                <div className="flex items-center gap-2 text-[10px] text-gray-500">
                                  <span className="truncate">{p.department}</span>
                                  <span>·</span>
                                  <span>{p.tasks_completed} tasks</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.color}`}>{p.score}%</span>
                            </div>
                          </div>
                        );
                      })}
                      {data.top_performers.length === 0 && (
                        <p className="text-center text-sm text-gray-500 py-8">No performance data available</p>
                      )}
                    </div>
                  </div>

                  {/* Low Performers */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600" /> Needs Improvement
                    </h3>
                    <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
                      {data.low_performers.map((p, i) => {
                        const badge = getPerformanceBadge(p.score);
                        return (
                          <div key={i} className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-4 h-4 text-red-500" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">{p.name}</p>
                                <div className="flex items-center gap-2 text-[10px] text-gray-500">
                                  <span className="truncate">{p.department}</span>
                                  <span>·</span>
                                  <span>{p.tasks_completed} tasks</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.color}`}>{p.score}%</span>
                            </div>
                          </div>
                        );
                      })}
                      {data.low_performers.length === 0 && (
                        <p className="text-center text-sm text-gray-500 py-8">No data available</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Performance Distribution Chart */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Performance Distribution</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={[
                      { range: 'Excellent (80-100%)', count: data.top_performers.filter(p => p.score >= 80).length + data.low_performers.filter(p => p.score >= 80).length, fill: COLORS.success },
                      { range: 'Good (60-79%)', count: data.top_performers.filter(p => p.score >= 60 && p.score < 80).length + data.low_performers.filter(p => p.score >= 60 && p.score < 80).length, fill: COLORS.info },
                      { range: 'Average (40-59%)', count: data.top_performers.filter(p => p.score >= 40 && p.score < 60).length + data.low_performers.filter(p => p.score >= 40 && p.score < 60).length, fill: COLORS.warning },
                      { range: 'Low (<40%)', count: data.top_performers.filter(p => p.score < 40).length + data.low_performers.filter(p => p.score < 40).length, fill: COLORS.danger }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <RechartsTooltip />
                      <Bar dataKey="count" name="Employees" radius={[4, 4, 0, 0]}>
                        {[COLORS.success, COLORS.info, COLORS.warning, COLORS.danger].map((color, i) => <Cell key={i} fill={color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* ═══ DEPARTMENTS TAB ═══ */}
            {activeTab === 'departments' && (
              <div className="space-y-5">
                {/* Department Overview */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                  <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-600" /> Department Overview
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px]">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left text-xs font-semibold text-gray-500 uppercase py-3 px-4">Department</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase py-3 px-4">Employees</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase py-3 px-4">Tasks</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase py-3 px-4">Completed</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase py-3 px-4">Completion %</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase py-3 px-4">Attendance %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {data.departments.map((dept, i) => {
                          const completionRate = dept.tasks > 0 ? Math.round(dept.completed * 100 / dept.tasks) : 0;
                          return (
                            <tr key={i} className="hover:bg-gray-50 transition-colors">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                                    <Building2 className="w-4 h-4 text-indigo-600" />
                                  </div>
                                  <span className="text-sm font-medium text-gray-900">{dept.name}</span>
                                </div>
                              </td>
                              <td className="text-center py-3 px-4">
                                <span className="text-sm font-semibold text-gray-900">{dept.employees}</span>
                              </td>
                              <td className="text-center py-3 px-4">
                                <span className="text-sm text-gray-700">{dept.tasks}</span>
                              </td>
                              <td className="text-center py-3 px-4">
                                <span className="text-sm text-green-600 font-medium">{dept.completed}</span>
                              </td>
                              <td className="text-center py-3 px-4">
                                <div className="flex items-center justify-center gap-2">
                                  <div className="w-16 bg-gray-100 rounded-full h-2 overflow-hidden">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${completionRate}%`,
                                        backgroundColor: completionRate >= 70 ? COLORS.success : completionRate >= 50 ? COLORS.warning : COLORS.danger
                                      }}
                                    />
                                  </div>
                                  <span className="text-xs font-semibold text-gray-700">{completionRate}%</span>
                                </div>
                              </td>
                              <td className="text-center py-3 px-4">
                                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                  dept.attendance_rate >= 90 ? 'bg-green-100 text-green-700' :
                                  dept.attendance_rate >= 75 ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                                }`}>{dept.attendance_rate || 0}%</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Department Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Employees by Department */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Employees by Department</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={departmentChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={60} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <RechartsTooltip />
                        <Bar dataKey="employees" fill={COLORS.primary} radius={[4, 4, 0, 0]} name="Employees" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Department Performance Pie */}
                  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">Task Distribution by Department</h3>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie
                          data={departmentChartData.filter(d => d.tasks > 0)}
                          cx="50%" cy="50%"
                          outerRadius={90}
                          dataKey="tasks"
                          nameKey="name"
                          label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {departmentChartData.map((_, i) => (
                            <Cell key={i} fill={[COLORS.primary, COLORS.success, COLORS.warning, COLORS.info, COLORS.purple, COLORS.cyan, COLORS.pink, COLORS.danger][i % 8]} />
                          ))}
                        </Pie>
                        <RechartsTooltip formatter={(value: any, name: any) => [`${value} tasks`, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ─── Empty State ──────────────────────── */}
        {!isLoading && !data && !error && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 text-center">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-700 mb-1">No Report Data</h3>
            <p className="text-sm text-gray-500 mb-4">Unable to load report data. Please try again.</p>
            <Button onClick={fetchReportData}>Refresh Data</Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
