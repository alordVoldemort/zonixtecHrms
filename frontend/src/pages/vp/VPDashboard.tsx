import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout';
import { Badge } from '../../components/ui';
import { PunchSection } from '../../components/dashboard';
import { useAuthStore } from '../../store';
import { getProfilePhotoUrl } from '../../services/profileService';
import api from '../../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  Users, Clock, Calendar, AlertTriangle, TrendingUp, Building2,
  CheckCircle2, ArrowRight, RefreshCw, XCircle, Check, X, Target,
  Activity, BarChart3, UserCheck, Award, Briefcase, Timer, ListChecks,
  CalendarDays, PieChart as PieChartIcon, ChevronLeft, ChevronRight
} from 'lucide-react';

// ── Types ────────────────────────────────────
interface VPStats {
  total_employees: number;
  active_employees: number;
  on_leave_today: number;
  present_today: number;
  half_day_today: number;
  wfh_today: number;
  absent_today: number;
  pending_leaves: number;
  departments: number;
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  pending_tasks: number;
  overdue_tasks: number;
  avg_completion_rate: number;
  avg_attendance_rate: number;
  total_projects: number;
  active_projects: number;
}

interface DepartmentSummary {
  id: number;
  name: string;
  employee_count: number;
  present_today: number;
  on_leave: number;
  completion_rate: number;
  tasks: number;
  completed: number;
}

interface TopPerformer {
  user_id: number;
  name: string;
  department: string;
  completion_rate: number;
  tasks_completed: number;
  on_time_rate: number;
}

interface PendingLeave {
  id: number;
  user_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  department: string;
}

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
export const VPDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<VPStats | null>(null);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<PendingLeave[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingLeaveId, setProcessingLeaveId] = useState<number | null>(null);
  const [activeModal, setActiveModal] = useState<'employees' | 'attendance' | 'projects' | 'tasks' | null>(null);
  const [employeeList, setEmployeeList] = useState<any[]>([]);
  const [projectList, setProjectList] = useState<any[]>([]);
  const [empProgressData, setEmpProgressData] = useState<any[]>([]);
  const [attendanceList, setAttendanceList] = useState<any[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [employeePage, setEmployeePage] = useState(1);
  const [employeeTotalPages, setEmployeeTotalPages] = useState(1);
  const [employeeTotal, setEmployeeTotal] = useState(0);
  const employeePerPage = 20;

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const [
        employeeRes,
        pendingLeavesRes,
        departmentsRes,
        progressRes,
        projectRes,
        attendanceOverviewRes
      ] = await Promise.all([
        api.get('/reports/employees').catch(() => ({ data: { data: {} } })),
        api.get('/leave/pending').catch(() => ({ data: { data: [] } })),
        api.get('/departments').catch(() => ({ data: { data: [] } })),
        api.get('/employee-progress').catch(() => ({ data: { data: [] } })),
        api.get('/projects/stats').catch(() => ({ data: { data: {} } })),
        api.get('/attendance/overview').catch(() => ({ data: { data: {} } }))
      ]);

      // ── Parse API responses ───────────────────────────────────────────
      const overview = employeeRes.data?.data?.overview || {};
      const pendingLeaveData: any[] = Array.isArray(pendingLeavesRes.data?.data)
        ? pendingLeavesRes.data.data
        : pendingLeavesRes.data?.data?.items || pendingLeavesRes.data?.data?.data || [];
      const deptData: any[] = departmentsRes.data?.data || [];
      const progressData: any[] = progressRes.data?.data || [];

      // /projects/stats returns { projects:{total,planning,active,on_hold,completed},
      //                           tasks:{total,completed,overdue}, top_performers:[...] }
      const projectMeta = projectRes.data?.data || {};
      const projectData = projectMeta.projects || {};
      // Company-wide task totals (all tasks, not per-user)
      const serverTaskData = projectMeta.tasks || {};

      // ── Aggregate task counts from employee-progress data ─────────────
      // (covers every active employee and their assigned tasks)
      const aggTotal      = progressData.reduce((s: number, e: any) => s + (parseInt(e.total_tasks)      || 0), 0);
      const aggCompleted  = progressData.reduce((s: number, e: any) => s + (parseInt(e.completed_tasks)  || 0), 0);
      const aggInProgress = progressData.reduce((s: number, e: any) => s + (parseInt(e.in_progress_tasks)|| 0), 0);
      const aggPending    = progressData.reduce((s: number, e: any) => s + (parseInt(e.pending_tasks)    || 0), 0);
      const aggOverdue    = progressData.reduce((s: number, e: any) => s + (parseInt(e.overdue_tasks)    || 0), 0);

      // Prefer /projects/stats company-wide counts; fall back to aggregated progress data
      const totalTasks     = parseInt(serverTaskData.total)     || aggTotal;
      const completedTasks = parseInt(serverTaskData.completed) || aggCompleted;
      const overdueTasks   = parseInt(serverTaskData.overdue)   || aggOverdue;

      // ── Build per-department task map from progress data ──────────────
      const deptTaskMap: Record<string, { total: number; completed: number }> = {};
      progressData.forEach((emp: any) => {
        const dn = (emp.department_name || 'Unknown').trim();
        if (!deptTaskMap[dn]) deptTaskMap[dn] = { total: 0, completed: 0 };
        deptTaskMap[dn].total     += parseInt(emp.total_tasks)     || 0;
        deptTaskMap[dn].completed += parseInt(emp.completed_tasks) || 0;
      });

      // ── Company-wide metrics ──────────────────────────────────────────
      const avgCompletion = progressData.length > 0
        ? Math.round(progressData.reduce((s: number, e: any) => s + (parseFloat(e.completion_rate) || 0), 0) / progressData.length)
        : 0;

      const activeEmp = parseInt(overview.active)   || 0;
      const onLeave   = parseInt(overview.on_leave) || 0;

      // Use real punch-in data from /attendance/overview
      const attOverview = attendanceOverviewRes.data?.data || {};
      const realPresent   = parseInt(attOverview.present_today)  || 0;
      const realHalfDay   = parseInt(attOverview.half_day_today) || 0;
      const realWfh       = parseInt(attOverview.wfh_today)      || 0;
      const realOnLeave   = parseInt(attOverview.on_leave_today) !== 0
        ? parseInt(attOverview.on_leave_today)
        : onLeave;
      const totalForRate  = parseInt(attOverview.total_employees) || activeEmp;
      // present_today = full-day present + half-day (late punch-ins) + WFH
      const presentToday  = realPresent + realHalfDay + realWfh;
      const avgAttendance = totalForRate > 0
        ? Math.round((presentToday / totalForRate) * 100)
        : 0;

      const realAbsent    = parseInt(attOverview.absent_today)   || 0;

      setStats({
        total_employees:    parseInt(overview.total) || parseInt(attOverview.total_employees) || 0,
        active_employees:   activeEmp,
        on_leave_today:     realOnLeave,
        present_today:      presentToday,
        half_day_today:     realHalfDay,
        wfh_today:          realWfh,
        absent_today:       realAbsent,
        pending_leaves:     pendingLeaveData.length,
        departments:        deptData.length,
        total_tasks:        totalTasks,
        completed_tasks:    completedTasks,
        in_progress_tasks:  aggInProgress,
        pending_tasks:      aggPending,
        overdue_tasks:      overdueTasks,
        avg_completion_rate: avgCompletion,
        avg_attendance_rate: avgAttendance,
        total_projects:     parseInt(projectData.total)   || 0,
        active_projects:    parseInt(projectData.active)  || 0,
      });

      // ── Department summaries ──────────────────────────────────────────
      // Completion rate computed from aggregated progress data per department
      setDepartments(deptData.slice(0, 8).map((dept: any) => {
        const dn = (dept.name || '').trim();
        const dt = deptTaskMap[dn] || { total: 0, completed: 0 };
        const cr = dt.total > 0 ? Math.round((dt.completed / dt.total) * 100) : 0;
        return {
          id: dept.id,
          name: dn.length > 12 ? dn.slice(0, 12) + '…' : dn,
          employee_count: parseInt(dept.employee_count) || 0,
          present_today:  0,   // not provided by /departments
          on_leave:       0,   // not provided by /departments
          completion_rate: cr,
          tasks:     dt.total,
          completed: dt.completed,
        };
      }));

      // ── Top performers from progress data ─────────────────────────────
      // Sorted by completion_rate desc, only employees with at least 1 task
      const sortedPerformers = [...progressData]
        .filter((e: any) => (parseInt(e.total_tasks) || 0) > 0)
        .sort((a: any, b: any) => (parseFloat(b.completion_rate) || 0) - (parseFloat(a.completion_rate) || 0))
        .slice(0, 5);

      setTopPerformers(sortedPerformers.map((p: any) => ({
        user_id:          p.user_id,
        name:             p.name || 'Unknown',
        department:       p.department_name || 'N/A',
        completion_rate:  Math.round(parseFloat(p.completion_rate) || 0),
        tasks_completed:  parseInt(p.completed_tasks) || 0,
        on_time_rate:     Math.round(parseFloat(p.on_time_rate) || 0),
      })));

      // Elevate progress data for modal usage
      setEmpProgressData(progressData);

      // Set pending leaves
      setPendingLeaves(pendingLeaveData.slice(0, 5).map((leave: any) => ({
        id: leave.id,
        user_name: `${leave.first_name || ''} ${leave.last_name || ''}`.trim() || leave.user_name || leave.employee_name || 'Unknown',
        leave_type: leave.leave_type || leave.type || 'Leave',
        start_date: leave.start_date,
        end_date: leave.end_date,
        days: parseInt(leave.days) || 1,
        department: leave.department_name || leave.department || 'N/A'
      })));

    } catch {
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveLeave = async (leaveId: number) => {
    setProcessingLeaveId(leaveId);
    try {
      await api.put(`/leave/${leaveId}/approve`);
      setPendingLeaves(prev => prev.filter(l => l.id !== leaveId));
      setStats(prev => prev ? { ...prev, pending_leaves: Math.max(0, prev.pending_leaves - 1) } : prev);
    } catch { /* approve leave failed */ } finally {
      setProcessingLeaveId(null);
    }
  };

  const handleRejectLeave = async (leaveId: number) => {
    setProcessingLeaveId(leaveId);
    try {
      await api.put(`/leave/${leaveId}/reject`, { rejection_reason: 'Rejected by VP' });
      setPendingLeaves(prev => prev.filter(l => l.id !== leaveId));
      setStats(prev => prev ? { ...prev, pending_leaves: Math.max(0, prev.pending_leaves - 1) } : prev);
    } catch { /* reject leave failed */ } finally {
      setProcessingLeaveId(null);
    }
  };

  const fetchEmployeesPage = async (page: number) => {
    setModalLoading(true);
    try {
      const res = await api.get(`/employees?page=${page}&per_page=${employeePerPage}`).catch(() => ({ data: { data: { items: [], pagination: { total: 0, total_pages: 1, current_page: 1 } } } }));
      const data = res.data?.data || {};
      const raw = data.items || [];
      const pagination = data.pagination || {};
      
      setEmployeeList(Array.isArray(raw) ? raw : []);
      setEmployeePage(pagination.current_page || page);
      setEmployeeTotalPages(pagination.total_pages || 1);
      setEmployeeTotal(pagination.total || 0);
    } finally {
      setModalLoading(false);
    }
  };

  const openModal = async (type: 'employees' | 'attendance' | 'projects' | 'tasks') => {
    setActiveModal(type);
    if (type === 'employees') {
      await fetchEmployeesPage(1);
    }
    if (type === 'attendance') {
      setModalLoading(true);
      setAttendanceList([]);
      try {
        const today = new Date().toISOString().split('T')[0];
        const res = await api.get(`/attendance/all-employees?date=${today}`).catch(() => ({ data: { data: { employees: [] } } }));
        const raw = res.data?.data?.employees || [];
        setAttendanceList(Array.isArray(raw) ? raw : []);
      } finally {
        setModalLoading(false);
      }
    }
    if (type === 'projects' && projectList.length === 0) {
      setModalLoading(true);
      try {
        const res = await api.get('/projects').catch(() => ({ data: { data: { items: [] } } }));
        const raw = res.data?.data?.items || [];
        setProjectList(Array.isArray(raw) ? raw : []);
      } finally {
        setModalLoading(false);
      }
    }
  };

  const closeModal = () => {
    setActiveModal(null);
    setEmployeePage(1);
  };

  const handleEmployeePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= employeeTotalPages) {
      fetchEmployeesPage(newPage);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch {
      return dateStr;
    }
  };

  const getPerformanceColor = (rate: number) => {
    if (rate >= 80) return 'text-green-600 bg-green-100';
    if (rate >= 60) return 'text-blue-600 bg-blue-100';
    if (rate >= 40) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  // ── Chart Data ─────────────────────────────
  const taskDistribution = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'Completed', value: stats.completed_tasks, color: COLORS.success },
      { name: 'In Progress', value: stats.in_progress_tasks, color: COLORS.info },
      { name: 'Pending', value: stats.pending_tasks, color: COLORS.warning },
      { name: 'Overdue', value: stats.overdue_tasks, color: COLORS.danger }
    ].filter(d => d.value > 0);
  }, [stats]);

  const departmentChartData = useMemo(() => {
    return departments.map(d => ({
      name: d.name,
      employees: d.employee_count,
      completion: d.completion_rate
    }));
  }, [departments]);

  const employeeStatusData = useMemo(() => {
    if (!stats) return [];
    // present_today is the combined total; subtract half_day and wfh to get full-day-only count
    const fullDayPresent = stats.present_today - stats.half_day_today - stats.wfh_today;
    return [
      { name: 'Present',   value: fullDayPresent,        color: COLORS.success },
      { name: 'Half Day',  value: stats.half_day_today,  color: '#f97316' },
      { name: 'WFH',       value: stats.wfh_today,       color: COLORS.info },
      { name: 'On Leave',  value: stats.on_leave_today,  color: COLORS.warning },
      { name: 'Absent',    value: stats.absent_today,    color: COLORS.danger }
    ].filter(d => d.value > 0);
  }, [stats]);

  // ── Loading State ──────────────────────────
  if (isLoading) {
    return (
      <DashboardLayout role="vp" title="VP Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-gray-500">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Error State ────────────────────────────
  if (error) {
    return (
      <DashboardLayout role="vp" title="VP Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4 text-center">
            <XCircle className="w-12 h-12 text-red-500" />
            <p className="text-gray-700 font-medium">{error}</p>
            <button 
              onClick={fetchDashboardData}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Main Render ────────────────────────────
  return (
    <DashboardLayout role="vp" title="VP Dashboard">
      <div className="flex flex-col gap-4 sm:gap-5 lg:gap-6">

        {/* ─── Header Banner ───────────────────── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-xl sm:rounded-2xl p-4 sm:p-5 md:p-7 shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                <Briefcase className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-white truncate">Welcome back, {user?.name || 'VP'}!</h1>
                <p className="text-xs sm:text-sm text-indigo-200 mt-0.5 truncate">Here's your company-wide overview</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              {(stats?.pending_leaves || 0) > 0 && (
                <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-amber-500/20 backdrop-blur-sm rounded-xl border border-amber-400/30">
                  <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-xs sm:text-sm font-medium text-amber-100">{stats?.pending_leaves} <span className="hidden sm:inline">Pending Approvals</span><span className="sm:hidden">Pending</span></span>
                </div>
              )}
              <button
                onClick={fetchDashboardData}
                className="flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl text-white text-xs sm:text-sm font-medium transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden xs:inline">Refresh</span>
              </button>
            </div>
          </div>
          
          {/* Mini Stats in Header */}
          <div className="relative mt-6 grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total Employees', value: stats?.total_employees || 0, icon: Users, color: 'from-blue-500 to-blue-600', modalType: 'employees' as const },
              { label: 'Present Today', value: stats?.present_today || 0, icon: UserCheck, color: 'from-green-500 to-green-600', modalType: 'attendance' as const },
              { label: 'Active Projects', value: stats?.active_projects || 0, icon: Briefcase, color: 'from-purple-500 to-purple-600', modalType: 'projects' as const },
              { label: 'Task Completion', value: `${stats?.avg_completion_rate || 0}%`, icon: Target, color: 'from-orange-500 to-orange-600', modalType: 'tasks' as const }
            ].map((stat, i) => (
              <button
                key={i}
                onClick={() => openModal(stat.modalType)}
                className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-3.5 border border-white/10 hover:bg-white/20 hover:border-white/25 transition-all cursor-pointer group text-left w-full"
              >
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 bg-gradient-to-br ${stat.color} rounded-lg shadow flex-shrink-0`}>
                    <stat.icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] sm:text-xs text-indigo-200 uppercase font-medium truncate">{stat.label}</p>
                    <p className="text-base sm:text-lg font-bold text-white">{stat.value}</p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-white/40 group-hover:text-white/70 transition-colors shrink-0" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ─── Punch Section ───────────────────── */}
        <PunchSection />

        {/* ─── Main Stats Grid ─────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-blue-100 rounded-xl flex-shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] text-gray-500 font-medium uppercase truncate">Employees</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{stats?.total_employees || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-green-100 rounded-xl flex-shrink-0">
                <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] text-gray-500 font-medium uppercase truncate">Present</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{stats?.present_today || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-purple-100 rounded-xl flex-shrink-0">
                <ListChecks className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] text-gray-500 font-medium uppercase truncate">Total Tasks</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{stats?.total_tasks || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-emerald-100 rounded-xl flex-shrink-0">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] text-gray-500 font-medium uppercase truncate">Completed</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{stats?.completed_tasks || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-orange-100 rounded-xl flex-shrink-0">
                <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] text-gray-500 font-medium uppercase truncate">Departments</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{stats?.departments || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-red-100 rounded-xl flex-shrink-0">
                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] sm:text-[10px] text-gray-500 font-medium uppercase truncate">Overdue</p>
                <p className="text-lg sm:text-xl font-bold text-red-600">{stats?.overdue_tasks || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Charts Row ──────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Task Distribution Pie Chart */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-indigo-600" /> Task Distribution
            </h3>
            {taskDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={taskDistribution}
                    cx="50%" cy="50%"
                    innerRadius={45} outerRadius={75}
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
              <div className="flex items-center justify-center h-[200px] text-gray-400 text-sm">No task data</div>
            )}
          </div>

          {/* Employee Status Pie */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" /> Employee Status Today
            </h3>
            {employeeStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={employeeStatusData}
                    cx="50%" cy="50%"
                    innerRadius={45} outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {employeeStatusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <RechartsTooltip formatter={(value: any, name: any) => [`${value} employees`, name]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-gray-400 text-sm">No data</div>
            )}
          </div>

          {/* Performance Summary */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" /> Key Metrics
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-gray-600">Task Completion</span>
                  <span className="text-sm font-bold text-gray-900">{stats?.avg_completion_rate || 0}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700 bg-green-500" style={{ width: `${stats?.avg_completion_rate || 0}%` }} />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-gray-600">Attendance Rate</span>
                  <span className="text-sm font-bold text-gray-900">{stats?.avg_attendance_rate || 0}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700 bg-blue-500" style={{ width: `${stats?.avg_attendance_rate || 0}%` }} />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-gray-600">Projects Active</span>
                  <span className="text-sm font-bold text-gray-900">{stats?.active_projects || 0}/{stats?.total_projects || 0}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-700 bg-purple-500" 
                    style={{ width: stats?.total_projects ? `${(stats.active_projects / stats.total_projects) * 100}%` : '0%' }} 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Department Chart & Top Performers ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {/* Department Performance Bar Chart */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" /> Department Performance
              </h3>
              <Link to="/vp/reports" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 flex-shrink-0">
                <span className="hidden sm:inline">Details</span>
                <span className="sm:hidden">View</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {departmentChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={departmentChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} domain={[0, 100]} unit="%" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                  <RechartsTooltip formatter={(value: any) => [`${value}%`, 'Completion Rate']} />
                  <Bar dataKey="completion" fill={COLORS.success} radius={[0, 4, 4, 0]} name="Completion" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[240px] text-gray-400 text-sm">No department data</div>
            )}
          </div>

          {/* Top Performers */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-yellow-500" /> Top Performers
              </h3>
              <Link to="/vp/progress" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {topPerformers.length > 0 ? (
              <div className="space-y-2.5">
                {topPerformers.map((performer, index) => (
                  <div key={performer.user_id || index} className="flex items-center justify-between p-2.5 sm:p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                      <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0 ${
                        index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-amber-600' : 'bg-indigo-500'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{performer.name}</p>
                        <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">{performer.department} · {performer.tasks_completed} tasks</p>
                      </div>
                    </div>
                    <Badge className={`text-[10px] sm:text-xs ${getPerformanceColor(performer.completion_rate)} flex-shrink-0`}>
                      {performer.completion_rate}%
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400">
                <Award className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No performance data available</p>
              </div>
            )}
          </div>
        </div>

        {/* ─── Pending Leaves & Quick Actions ──── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          {/* Pending Leave Requests */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-orange-500" /> Pending Leave Requests
                {pendingLeaves.length > 0 && (
                  <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
                    {pendingLeaves.length}
                  </span>
                )}
              </h3>
              <Link to="/vp/leave" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {pendingLeaves.length > 0 ? (
              <div className="space-y-2.5">
                {pendingLeaves.map((leave) => (
                  <div key={leave.id} className="flex items-center justify-between p-2.5 sm:p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-orange-100 rounded-full flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{leave.user_name}</p>
                        <p className="text-[9px] sm:text-[10px] text-gray-500">
                          <span className="capitalize">{leave.leave_type}</span> · {formatDate(leave.start_date)} - {formatDate(leave.end_date)} ({leave.days}d)
                        </p>
                        <p className="text-[9px] sm:text-[10px] text-gray-400 truncate">{leave.department}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 sm:gap-1.5 shrink-0">
                      <button
                        onClick={() => handleApproveLeave(leave.id)}
                        disabled={processingLeaveId === leave.id}
                        className="p-1.5 sm:p-2 bg-green-100 hover:bg-green-200 rounded-lg text-green-700 transition-colors disabled:opacity-50"
                      >
                        {processingLeaveId === leave.id ? <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" /> : <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                      </button>
                      <button
                        onClick={() => handleRejectLeave(leave.id)}
                        disabled={processingLeaveId === leave.id}
                        className="p-1.5 sm:p-2 bg-red-100 hover:bg-red-200 rounded-lg text-red-700 transition-colors disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-green-300" />
                <p className="text-sm text-gray-500">All caught up! No pending requests</p>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <h3 className="text-xs sm:text-sm font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-600" /> Quick Actions
            </h3>
            <div className="space-y-2">
              <Link to="/vp/employees" className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors">
                <div className="p-1.5 sm:p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">All Employees</p>
                  <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">Manage company staff</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
              </Link>
              <Link to="/vp/attendance" className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-green-50 hover:bg-green-100 rounded-xl transition-colors">
                <div className="p-1.5 sm:p-2 bg-green-100 rounded-lg flex-shrink-0">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">Attendance</p>
                  <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">Track time records</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
              </Link>
              <Link to="/vp/progress" className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors">
                <div className="p-1.5 sm:p-2 bg-purple-100 rounded-lg flex-shrink-0">
                  <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">Progress</p>
                  <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">View performance</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
              </Link>
              <Link to="/vp/reports" className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 bg-orange-50 hover:bg-orange-100 rounded-xl transition-colors">
                <div className="p-1.5 sm:p-2 bg-orange-100 rounded-lg flex-shrink-0">
                  <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">Reports</p>
                  <p className="text-[9px] sm:text-[10px] text-gray-500 truncate">Analytics & insights</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
              </Link>
            </div>
          </div>
        </div>

        {/* ─── Task Overview Section ───────────── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-indigo-600" /> Task Overview
            </h3>
            <Link to="/vp/tasks" className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1">
              Manage Tasks <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 sm:p-4 bg-blue-50 rounded-xl text-center">
              <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 mx-auto mb-1.5 sm:mb-2" />
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats?.in_progress_tasks || 0}</p>
              <p className="text-[10px] sm:text-xs text-gray-600">In Progress</p>
            </div>
            <div className="p-3 sm:p-4 bg-green-50 rounded-xl text-center">
              <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 mx-auto mb-1.5 sm:mb-2" />
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats?.completed_tasks || 0}</p>
              <p className="text-[10px] sm:text-xs text-gray-600">Completed</p>
            </div>
            <div className="p-3 sm:p-4 bg-yellow-50 rounded-xl text-center">
              <Timer className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600 mx-auto mb-1.5 sm:mb-2" />
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats?.pending_tasks || 0}</p>
              <p className="text-[10px] sm:text-xs text-gray-600">Pending</p>
            </div>
            <div className="p-3 sm:p-4 bg-red-50 rounded-xl text-center">
              <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600 mx-auto mb-1.5 sm:mb-2" />
              <p className="text-xl sm:text-2xl font-bold text-red-600">{stats?.overdue_tasks || 0}</p>
              <p className="text-[10px] sm:text-xs text-gray-600">Overdue</p>
            </div>
          </div>
        </div>

      </div>

      {/* ─── Detail Modals ───────────────────── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          onClick={closeModal}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          {/* Modal Panel */}
          <div
            className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-slate-800 to-indigo-900 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-xl">
                  {activeModal === 'employees' && <Users className="w-5 h-5 text-blue-300" />}
                  {activeModal === 'attendance' && <UserCheck className="w-5 h-5 text-green-300" />}
                  {activeModal === 'projects' && <Briefcase className="w-5 h-5 text-purple-300" />}
                  {activeModal === 'tasks' && <Target className="w-5 h-5 text-orange-300" />}
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {activeModal === 'employees' && 'All Employees'}
                    {activeModal === 'attendance' && "Today's Attendance"}
                    {activeModal === 'projects' && 'Active Projects'}
                    {activeModal === 'tasks' && 'Task Completion Overview'}
                  </h2>
                  <p className="text-xs text-indigo-300">
                    {activeModal === 'employees' && `${stats?.total_employees || 0} total`}
                    {activeModal === 'attendance' && `${stats?.present_today || 0} present today`}
                    {activeModal === 'projects' && `${stats?.active_projects || 0} active`}
                    {activeModal === 'tasks' && `${stats?.avg_completion_rate || 0}% completion rate`}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-white/10 rounded-xl transition-colors text-white/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {modalLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <RefreshCw className="w-7 h-7 text-indigo-500 animate-spin" />
                  <p className="text-sm text-gray-500">Loading data…</p>
                </div>
              ) : (
                <>
                  {/* ── Employees Modal ── */}
                  {activeModal === 'employees' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Total', value: stats?.total_employees || 0, cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                          { label: 'Active', value: stats?.active_employees || 0, cls: 'bg-green-50 text-green-700 border-green-200' },
                          { label: 'On Leave', value: stats?.on_leave_today || 0, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                        ].map(s => (
                          <div key={s.label} className={`rounded-xl border p-3 text-center ${s.cls}`}>
                            <p className="text-xl font-bold">{s.value}</p>
                            <p className="text-xs font-medium mt-0.5">{s.label}</p>
                          </div>
                        ))}
                      </div>
                      {employeeList.length > 0 ? (
                        <>
                          <div className="space-y-2">
                            {employeeList.map((emp: any, idx: number) => (
                              <div key={emp.id || idx} className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
                                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm shrink-0 overflow-hidden">
                                  {emp.profile_photo ? (
                                    <img src={getProfilePhotoUrl(emp.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                  ) : (
                                    (emp.first_name || emp.name || 'U')[0].toUpperCase()
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-gray-900 truncate">
                                    {`${emp.first_name || ''} ${emp.last_name || ''}`.trim() || emp.name || 'Unknown'}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">
                                    {emp.designation || emp.role || 'Employee'}{emp.department_name ? ` · ${emp.department_name}` : ''}
                                  </p>
                                </div>
                                <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                                  emp.status === 'active' || !emp.status ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                                }`}>
                                  {emp.status || 'Active'}
                                </span>
                              </div>
                            ))}
                          </div>
                          
                          {/* Pagination Controls */}
                          {employeeTotalPages > 1 && (
                            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                              <p className="text-xs text-gray-500">
                                Showing {((employeePage - 1) * employeePerPage) + 1} to {Math.min(employeePage * employeePerPage, employeeTotal)} of {employeeTotal} employees
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleEmployeePageChange(employeePage - 1)}
                                  disabled={employeePage === 1 || modalLoading}
                                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                  title="Previous page"
                                >
                                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                                </button>
                                <span className="text-sm font-medium text-gray-700 min-w-[80px] text-center">
                                  Page {employeePage} of {employeeTotalPages}
                                </span>
                                <button
                                  onClick={() => handleEmployeePageChange(employeePage + 1)}
                                  disabled={employeePage === employeeTotalPages || modalLoading}
                                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                  title="Next page"
                                >
                                  <ChevronRight className="w-4 h-4 text-gray-600" />
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-10 text-gray-400">
                          <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                          <p className="text-sm">No employee data available</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Attendance Modal ── */}
                  {activeModal === 'attendance' && (
                    <div className="space-y-4">
                      {/* Summary chips */}
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {[
                          { label: 'Present', value: stats?.present_today || 0, cls: 'bg-green-50 text-green-700 border-green-200' },
                          { label: 'Absent', value: stats?.absent_today || 0, cls: 'bg-red-50 text-red-700 border-red-200' },
                          { label: 'Half Day', value: stats?.half_day_today || 0, cls: 'bg-orange-50 text-orange-700 border-orange-200' },
                          { label: 'WFH', value: stats?.wfh_today || 0, cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                          { label: 'On Leave', value: stats?.on_leave_today || 0, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                          { label: 'Total', value: stats?.total_employees || 0, cls: 'bg-gray-50 text-gray-700 border-gray-200' },
                        ].map(s => (
                          <div key={s.label} className={`rounded-xl border p-2 text-center ${s.cls}`}>
                            <p className="text-lg font-bold">{s.value}</p>
                            <p className="text-[10px] font-medium mt-0.5 leading-tight">{s.label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Present employees list — only those who punched in today */}
                      {(() => {
                        const presentOnly = attendanceList.filter((emp: any) =>
                          ['present', 'half_day', 'wfh'].includes(emp.status) || !!emp.punch_in
                        );
                        const statusMap: Record<string, { label: string; cls: string }> = {
                          present:  { label: 'Present',  cls: 'bg-green-100 text-green-700' },
                          half_day: { label: 'Half Day', cls: 'bg-orange-100 text-orange-700' },
                          wfh:      { label: 'WFH',      cls: 'bg-blue-100 text-blue-700' },
                        };
                        return presentOnly.length > 0 ? (
                          <div>
                            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                              Present Today — {presentOnly.length} employee{presentOnly.length !== 1 ? 's' : ''}
                            </h4>
                            <div className="space-y-2">
                              {presentOnly.map((emp: any, idx: number) => {
                                const badge = statusMap[emp.status] || { label: 'Present', cls: 'bg-green-100 text-green-700' };
                                const punchInTime = emp.punch_in
                                  ? new Date(`1970-01-01T${emp.punch_in}`).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
                                  : null;
                                const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || emp.name || 'Unknown';
                                return (
                                  <div key={emp.id || idx} className="flex items-center justify-between gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                      <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm shrink-0 overflow-hidden">
                                        {emp.profile_photo ? (
                                          <img src={getProfilePhotoUrl(emp.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                        ) : (
                                          fullName[0].toUpperCase()
                                        )}
                                      </div>
                                      <p className="text-sm font-semibold text-gray-900 truncate">{fullName}</p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      {punchInTime && (
                                        <span className="text-xs text-gray-500 flex items-center gap-1">
                                          <Clock className="w-3 h-3" />{punchInTime}
                                        </span>
                                      )}
                                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-10 text-gray-400">
                            <UserCheck className="w-10 h-10 mx-auto mb-2 opacity-40" />
                            <p className="text-sm">No employees present today</p>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* ── Projects Modal ── */}
                  {activeModal === 'projects' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Total', value: stats?.total_projects || 0, cls: 'bg-gray-50 text-gray-700 border-gray-200' },
                          { label: 'Active', value: stats?.active_projects || 0, cls: 'bg-green-50 text-green-700 border-green-200' },
                          { label: 'Departments', value: stats?.departments || 0, cls: 'bg-purple-50 text-purple-700 border-purple-200' },
                          { label: 'Tasks', value: stats?.total_tasks || 0, cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                        ].map(s => (
                          <div key={s.label} className={`rounded-xl border p-3 text-center ${s.cls}`}>
                            <p className="text-xl font-bold">{s.value}</p>
                            <p className="text-xs font-medium mt-0.5">{s.label}</p>
                          </div>
                        ))}
                      </div>
                      {projectList.length > 0 ? (
                        <div className="space-y-2">
                          {projectList.map((project: any, idx: number) => (
                            <div key={project.id || idx} className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors border border-gray-100">
                              <div className="flex items-start justify-between gap-2 mb-1.5">
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-gray-900 truncate">{project.name || project.title || 'Untitled Project'}</p>
                                  <p className="text-xs text-gray-500 truncate mt-0.5">
                                    {project.department_name || ''}{project.end_date ? ` · Due ${formatDate(project.end_date)}` : ''}
                                  </p>
                                </div>
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                                  project.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                                  project.status === 'active' ? 'bg-green-100 text-green-700' :
                                  project.status === 'on_hold' ? 'bg-red-100 text-red-700' :
                                  'bg-gray-100 text-gray-600'
                                }`}>
                                  {project.status || 'Active'}
                                </span>
                              </div>
                              {project.completion_percentage !== undefined && (
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] text-gray-500">Progress</span>
                                    <span className="text-[10px] font-semibold text-gray-700">{project.completion_percentage || 0}%</span>
                                  </div>
                                  <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                                      style={{ width: `${project.completion_percentage || 0}%` }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-10 text-gray-400">
                          <Briefcase className="w-10 h-10 mx-auto mb-2 opacity-40" />
                          <p className="text-sm">No project data available</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── Tasks Modal ── */}
                  {activeModal === 'tasks' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {[
                          { label: 'Total', value: stats?.total_tasks || 0, icon: ListChecks, cls: 'bg-gray-50 border-gray-200', text: 'text-gray-700', ib: 'bg-gray-100 text-gray-500' },
                          { label: 'Completed', value: stats?.completed_tasks || 0, icon: CheckCircle2, cls: 'bg-green-50 border-green-200', text: 'text-green-700', ib: 'bg-green-100 text-green-600' },
                          { label: 'In Progress', value: stats?.in_progress_tasks || 0, icon: Activity, cls: 'bg-blue-50 border-blue-200', text: 'text-blue-700', ib: 'bg-blue-100 text-blue-600' },
                          { label: 'Pending', value: stats?.pending_tasks || 0, icon: Timer, cls: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-700', ib: 'bg-yellow-100 text-yellow-600' },
                          { label: 'Overdue', value: stats?.overdue_tasks || 0, icon: AlertTriangle, cls: 'bg-red-50 border-red-200', text: 'text-red-700', ib: 'bg-red-100 text-red-600' },
                          { label: 'Avg Rate', value: `${stats?.avg_completion_rate || 0}%`, icon: Target, cls: 'bg-indigo-50 border-indigo-200', text: 'text-indigo-700', ib: 'bg-indigo-100 text-indigo-600' },
                        ].map(s => (
                          <div key={s.label} className={`rounded-xl border ${s.cls} p-3 flex items-center gap-3`}>
                            <div className={`p-2 rounded-lg ${s.ib}`}>
                              <s.icon className="w-4 h-4" />
                            </div>
                            <div>
                              <p className={`text-xl font-bold ${s.text}`}>{s.value}</p>
                              <p className="text-xs text-gray-500">{s.label}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">Overall Completion</span>
                          <span className="text-sm font-bold text-gray-900">{stats?.avg_completion_rate || 0}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700"
                            style={{ width: `${stats?.avg_completion_rate || 0}%` }}
                          />
                        </div>
                      </div>
                      {empProgressData.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Employee Performance</h4>
                          <div className="space-y-2">
                            {[...empProgressData]
                              .filter((e: any) => (parseInt(e.total_tasks) || 0) > 0)
                              .sort((a: any, b: any) => (parseFloat(b.completion_rate) || 0) - (parseFloat(a.completion_rate) || 0))
                              .slice(0, 15)
                              .map((emp: any, idx: number) => {
                                const rate = Math.round(parseFloat(emp.completion_rate) || 0);
                                const barColor = rate >= 80 ? 'bg-green-500' : rate >= 60 ? 'bg-blue-500' : rate >= 40 ? 'bg-yellow-500' : 'bg-red-500';
                                const badgeCls = rate >= 80 ? 'bg-green-100 text-green-700' : rate >= 60 ? 'bg-blue-100 text-blue-700' : rate >= 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';
                                return (
                                  <div key={emp.user_id || idx} className="p-3 bg-white border border-gray-100 rounded-lg">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-[11px] shrink-0 overflow-hidden">
                                          {emp.profile_photo ? (
                                            <img src={getProfilePhotoUrl(emp.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                          ) : (
                                            (emp.name || 'U')[0].toUpperCase()
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="text-xs font-semibold text-gray-900 truncate">{emp.name || 'Unknown'}</p>
                                          <p className="text-[10px] text-gray-500">{emp.department_name || 'N/A'}</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="text-[10px] text-gray-400">{emp.completed_tasks}/{emp.total_tasks}</span>
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${badgeCls}`}>{rate}%</span>
                                      </div>
                                    </div>
                                    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                                      <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${rate}%` }} />
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between shrink-0">
              <p className="text-xs text-gray-500">
                {activeModal === 'employees' && `${employeeList.length} employees loaded`}
                {activeModal === 'attendance' && `${attendanceList.filter((e: any) => ['present','half_day','wfh'].includes(e.status) || !!e.punch_in).length} present today`}
                {activeModal === 'projects' && `${projectList.length} projects loaded`}
                {activeModal === 'tasks' && `${empProgressData.length} employees tracked`}
              </p>
              <button
                onClick={closeModal}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </DashboardLayout>
  );
};
