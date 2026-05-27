import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { PunchSection } from "../../../components/dashboard";
import { useAuthStore } from '../../../store';
import { getProfilePhotoUrl } from '../services/profileService';
import api from '../../../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  Users, Clock, Calendar, FileText, Building2,
  CheckCircle2, ArrowUpRight, ArrowRight, UserPlus, RefreshCw, XCircle,
  Check, X, UserCheck, ChevronLeft, ChevronRight
} from 'lucide-react';

interface HRStats {
  total_employees: number;
  active_employees: number;
  on_leave_today: number;
  present_today: number;
  pending_leaves: number;
  pending_regularizations: number;
  open_tickets: number;
  departments: number;
  new_joiners_month: number;
}

interface PendingLeave {
  id: number;
  user_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  profile_photo?: string;
}

interface RecentEmployee {
  employee_id: string;
  first_name: string;
  last_name: string;
  designation: string;
  department: string;
  joining_date: string;
  profile_photo?: string;
}

interface QuickAction {
  name: string;
  description: string;
  icon: React.ReactNode;
  path: string;
  color: string;
}

interface DepartmentSummary {
  id: number;
  name: string;
  employee_count: number;
  completion_rate: number;
}

const COLORS = {
  primary: '#6366f1',
  success: '#10b981',
  warning: '#f59e0b',
  danger:  '#ef4444',
  info:    '#3b82f6',
  purple:  '#8b5cf6',
};

export const HRDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<HRStats | null>(null);
  const [pendingLeaves, setPendingLeaves] = useState<PendingLeave[]>([]);
  const [recentJoins, setRecentJoins] = useState<RecentEmployee[]>([]);
  const [departments, setDepartments] = useState<DepartmentSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingLeaveId, setProcessingLeaveId] = useState<number | null>(null);
  const [activeModal, setActiveModal] = useState<'employees' | 'attendance' | 'departments' | null>(null);
  const [employeeList, setEmployeeList] = useState<any[]>([]);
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
        regularizationsRes,
        ticketStatsRes,
        departmentsRes,
        attendanceOverviewRes
      ] = await Promise.all([
        api.get('/reports/employees').catch(() => ({ data: { data: {} } })),
        api.get('/leave/pending').catch(() => ({ data: { data: [] } })),
        api.get('/attendance/regularization-requests').catch(() => ({ data: { data: [] } })),
        api.get('/tickets/stats').catch(() => ({ data: { data: {} } })),
        api.get('/departments').catch(() => ({ data: { data: [] } })),
        api.get('/attendance/overview').catch(() => ({ data: { data: {} } }))
      ]);

      const overview = employeeRes.data?.data?.overview || {};
      const pendingLeaveData = Array.isArray(pendingLeavesRes.data?.data)
        ? pendingLeavesRes.data.data
        : pendingLeavesRes.data?.data?.data || [];

      const regularizations = regularizationsRes.data?.data || [];
      const ticketStats = ticketStatsRes.data?.data || {};
      const deptData: any[] = departmentsRes.data?.data || [];
      const recentJoinsData = employeeRes.data?.data?.recent_joins || [];

      const pendingRegCount = Array.isArray(regularizations)
        ? regularizations.filter((r: any) => r.status === 'pending').length
        : 0;

      const attOverview = attendanceOverviewRes.data?.data || {};
      const realPresent  = parseInt(attOverview.present_today)  || 0;
      const realHalfDay  = parseInt(attOverview.half_day_today) || 0;
      const realWfh      = parseInt(attOverview.wfh_today)      || 0;
      const presentToday = realPresent + realHalfDay + realWfh;

      // Fetch employee progress for department task completion rates
      const progressRes = await api.get('/employee-progress').catch(() => ({ data: { data: [] } }));
      const progressData: any[] = progressRes.data?.data || [];

      // Build per-department task map
      const deptTaskMap: Record<string, { total: number; completed: number }> = {};
      progressData.forEach((emp: any) => {
        const dn = (emp.department_name || 'Unknown').trim();
        if (!deptTaskMap[dn]) deptTaskMap[dn] = { total: 0, completed: 0 };
        deptTaskMap[dn].total     += parseInt(emp.total_tasks)     || 0;
        deptTaskMap[dn].completed += parseInt(emp.completed_tasks) || 0;
      });

      setStats({
        total_employees: parseInt(overview.total) || parseInt(attOverview.total_employees) || 0,
        active_employees: parseInt(overview.active) || 0,
        on_leave_today: parseInt(attOverview.on_leave_today) || parseInt(overview.on_leave) || 0,
        present_today: presentToday,
        pending_leaves: pendingLeaveData.length,
        pending_regularizations: pendingRegCount,
        open_tickets: ticketStats.open || 0,
        departments: deptData.length,
        new_joiners_month: recentJoinsData.length
      });

      // Build department summaries with task completion
      setDepartments(deptData.map((dept: any) => {
        const dn = (dept.name || '').trim();
        const dt = deptTaskMap[dn] || { total: 0, completed: 0 };
        const cr = dt.total > 0 ? Math.round((dt.completed / dt.total) * 100) : 0;
        return {
          id: dept.id,
          name: dn,
          employee_count: parseInt(dept.employee_count) || 0,
          completion_rate: cr,
        };
      }));

      setPendingLeaves(pendingLeaveData.slice(0, 5).map((leave: any) => ({
        id: leave.id,
        user_name: `${leave.first_name || ''} ${leave.last_name || ''}`.trim() || leave.user_name || 'Unknown',
        leave_type: leave.leave_type || leave.type || 'Leave',
        start_date: leave.start_date,
        end_date: leave.end_date,
        days: leave.days || 1
      })));

      setRecentJoins(recentJoinsData.slice(0, 5));

    } catch (err) {
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveLeave = async (leaveId: number) => {
    setProcessingLeaveId(leaveId);
    try {
      await api.put(`/leave/${leaveId}/approve`);
      // Remove from list and update count
      setPendingLeaves(prev => prev.filter(l => l.id !== leaveId));
      setStats(prev => prev ? { ...prev, pending_leaves: Math.max(0, prev.pending_leaves - 1) } : prev);
    } catch (err) {
      // Failed to approve leave
    } finally {
      setProcessingLeaveId(null);
    }
  };

  const handleRejectLeave = async (leaveId: number) => {
    setProcessingLeaveId(leaveId);
    try {
      await api.put(`/leave/${leaveId}/reject`, { rejection_reason: 'Rejected by HR' });
      // Remove from list and update count
      setPendingLeaves(prev => prev.filter(l => l.id !== leaveId));
      setStats(prev => prev ? { ...prev, pending_leaves: Math.max(0, prev.pending_leaves - 1) } : prev);
    } catch (err) {
      // Failed to reject leave
    } finally {
      setProcessingLeaveId(null);
    }
  };

  // ── Modal helpers ───────────────────────────────────────────────────
  const fetchEmployeesPage = async (page: number) => {
    setModalLoading(true);
    try {
      const res = await api.get(`/employees?page=${page}&per_page=${employeePerPage}`).catch(() => ({
        data: { data: { items: [], pagination: { total: 0, total_pages: 1, current_page: 1 } } }
      }));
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

  const openModal = async (type: 'employees' | 'attendance' | 'departments') => {
    setActiveModal(type);
    if (type === 'employees') {
      await fetchEmployeesPage(1);
    }
    if (type === 'attendance') {
      setModalLoading(true);
      setAttendanceList([]);
      try {
        const today = new Date().toISOString().split('T')[0];
        const res = await api.get(`/attendance/all-employees?date=${today}`).catch(() => ({
          data: { data: { employees: [] } }
        }));
        const raw = res.data?.data?.employees || [];
        setAttendanceList(Array.isArray(raw) ? raw : []);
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

  const quickActions: QuickAction[] = [
    { name: 'Add Employee', description: 'Onboard new hire', icon: <UserPlus className="w-5 h-5" />, path: '/hr/employees', color: 'bg-blue-500' },
    { name: 'Leave Requests', description: `${stats?.pending_leaves || 0} pending`, icon: <Calendar className="w-5 h-5" />, path: '/hr/leave', color: 'bg-purple-500' },
    { name: 'Attendance', description: 'Track time', icon: <Clock className="w-5 h-5" />, path: '/hr/attendance', color: 'bg-green-500' },
    { name: 'Reports', description: 'HR analytics', icon: <FileText className="w-5 h-5" />, path: '/hr/reports', color: 'bg-orange-500' },
  ];

  // ── Chart data ──────────────────────────────────────────────────────
  const departmentChartData = useMemo(() => departments.map(d => ({
    name: d.name.length > 12 ? d.name.slice(0, 12) + '…' : d.name,
    employees: d.employee_count,
    completion: d.completion_rate,
  })), [departments]);

  const attendanceStatusData = useMemo(() => {
    if (!stats) return [];
    const fullDay = stats.present_today - 0; // present_today already includes half+wfh
    return [
      { name: 'Present',  value: fullDay,               color: COLORS.success },
      { name: 'On Leave', value: stats.on_leave_today,  color: COLORS.warning },
      { name: 'Absent',   value: Math.max(0, stats.active_employees - fullDay - stats.on_leave_today), color: COLORS.danger },
    ].filter(d => d.value > 0);
  }, [stats]);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout role="hr_admin" title="HR Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout role="hr_admin" title="HR Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4 text-center">
            <XCircle className="w-12 h-12 text-red-500" />
            <p className="text-gray-700 font-medium">{error}</p>
            <button 
              onClick={fetchDashboardData}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="HR Dashboard">
      <div className="flex flex-col gap-4 sm:gap-5 lg:gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 p-4 sm:p-5 md:p-7 text-white shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-2xl font-bold truncate">Welcome back, {user?.name || 'HR Admin'}!</h1>
              <p className="mt-1 text-sm text-emerald-200">Here's your human resources overview for today.</p>
            </div>
            <div className="flex items-center flex-wrap gap-2 sm:gap-3">
              <button
                onClick={fetchDashboardData}
                className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl px-3 sm:px-4 py-2 hover:bg-white/20 transition-colors text-sm whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                <span className="font-medium">Refresh</span>
              </button>
              <div className="flex items-center gap-2 sm:gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-3 sm:px-4 py-2 text-sm whitespace-nowrap">
                {(stats?.pending_leaves || 0) > 0 ? (
                  <>
                    <div className="w-3 h-3 rounded-full bg-amber-400 animate-pulse"></div>
                    <span className="font-medium hidden sm:inline">{stats?.pending_leaves} Pending Approvals</span>
                    <span className="font-medium sm:hidden">{stats?.pending_leaves} Pending</span>
                  </>
                ) : (
                  <>
                    <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></div>
                    <span className="font-medium">All Caught Up!</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Clickable mini-stat cards — VP style */}
          <div className="relative mt-5 grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Total Employees',  value: stats?.total_employees  || 0,          icon: Users,      color: 'from-blue-500 to-blue-600',    modal: 'employees'   as const },
              { label: 'Present Today',    value: stats?.present_today    || 0,          icon: UserCheck,  color: 'from-green-500 to-green-600',  modal: 'attendance'  as const },
              { label: 'Departments',      value: stats?.departments      || 0,          icon: Building2,  color: 'from-purple-500 to-purple-600', modal: 'departments' as const },
              { label: 'Pending Leaves',   value: stats?.pending_leaves   || 0,          icon: Calendar,   color: 'from-amber-500 to-orange-500',  modal: null },
            ].map((card, i) => (
              card.modal ? (
                <button
                  key={i}
                  onClick={() => openModal(card.modal!)}
                  className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-3.5 border border-white/10 hover:bg-white/20 hover:border-white/25 transition-all cursor-pointer group text-left w-full"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 bg-gradient-to-br ${card.color} rounded-lg shadow flex-shrink-0`}>
                      <card.icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] sm:text-xs text-emerald-200 uppercase font-medium truncate">{card.label}</p>
                      <p className="text-base sm:text-lg font-bold text-white">{card.value}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-white/40 group-hover:text-white/70 transition-colors shrink-0" />
                  </div>
                </button>
              ) : (
                <Link
                  key={i}
                  to="/hr/leave"
                  className="bg-white/10 backdrop-blur-sm rounded-xl p-3 sm:p-3.5 border border-white/10 hover:bg-white/20 hover:border-white/25 transition-all cursor-pointer group text-left w-full block"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 bg-gradient-to-br ${card.color} rounded-lg shadow flex-shrink-0`}>
                      <card.icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] sm:text-xs text-emerald-200 uppercase font-medium truncate">{card.label}</p>
                      <p className="text-base sm:text-lg font-bold text-white">{card.value}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-white/40 group-hover:text-white/70 transition-colors shrink-0" />
                  </div>
                </Link>
              )
            ))}
          </div>
        </div>

        {/* Punch Section for HR */}
        <PunchSection />

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.path}
              className="group flex items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-300"
            >
              <div className={`p-2.5 sm:p-3 ${action.color} rounded-xl text-white group-hover:scale-110 transition-transform flex-shrink-0`}>
                {action.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm sm:text-base font-semibold text-gray-900 group-hover:text-emerald-600 transition-colors truncate">{action.name}</p>
                <p className="text-xs text-gray-500 truncate">{action.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all flex-shrink-0" />
            </Link>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
          {/* Pending Leave Requests */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-100">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <h2 className="text-sm sm:text-base font-semibold text-gray-900 truncate">Pending Leave Requests</h2>
                  {(stats?.pending_leaves || 0) > 0 && (
                    <span className="px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-700 rounded-full flex-shrink-0">
                      {stats?.pending_leaves}
                    </span>
                  )}
                </div>
                <Link to="/hr/leave" className="text-xs sm:text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1 flex-shrink-0">
                  <span className="hidden sm:inline">View All</span>
                  <span className="sm:hidden">All</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="divide-y divide-gray-50">
              {pendingLeaves.length > 0 ? (
                pendingLeaves.map((leave) => (
                  <div key={leave.id} className="px-3 sm:px-5 py-3 sm:py-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between gap-2 sm:gap-4">
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-xs sm:text-sm font-semibold overflow-hidden">
                          {leave.profile_photo ? (
                            <img src={getProfilePhotoUrl(leave.profile_photo)!} className="w-full h-full object-cover" />
                          ) : (
                            leave.user_name.charAt(0)
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{leave.user_name}</p>
                          <p className="text-[10px] sm:text-xs text-gray-500">
                            <span className="capitalize">{leave.leave_type}</span> • {leave.days}d • {formatDate(leave.start_date)}
                            {leave.start_date !== leave.end_date && ` - ${formatDate(leave.end_date)}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                        <button
                          onClick={() => handleApproveLeave(leave.id)}
                          disabled={processingLeaveId === leave.id}
                          className="p-1.5 sm:p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Approve"
                        >
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                        <button
                          onClick={() => handleRejectLeave(leave.id)}
                          disabled={processingLeaveId === leave.id}
                          className="p-1.5 sm:p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Reject"
                        >
                          <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-5 py-8 text-center">
                  <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="text-gray-500">No pending leave requests</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Joiners */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-100">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm sm:text-base font-semibold text-gray-900 truncate">Recent Joiners</h2>
                <Link to="/hr/employees" className="text-xs sm:text-sm text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1 flex-shrink-0">
                  <span className="hidden sm:inline">View All</span>
                  <span className="sm:hidden">All</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="divide-y divide-gray-50">
              {recentJoins.length > 0 ? (
                recentJoins.map((employee, index) => (
                  <div key={index} className="px-3 sm:px-5 py-3 sm:py-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs sm:text-sm font-semibold overflow-hidden">
                          {employee.profile_photo ? (
                            <img src={getProfilePhotoUrl(employee.profile_photo)!} className="w-full h-full object-cover" />
                          ) : (
                            employee.first_name?.charAt(0) || 'E'
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                            {employee.first_name} {employee.last_name}
                          </p>
                          <p className="text-[10px] sm:text-xs text-gray-500 truncate">{employee.designation || 'Employee'}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs sm:text-sm text-gray-700 truncate max-w-[100px] sm:max-w-none">{employee.department || 'N/A'}</p>
                        <p className="text-[10px] sm:text-xs text-gray-500 whitespace-nowrap">{formatDate(employee.joining_date)}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-5 py-8 text-center">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No recent joiners</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {[
            { label: 'Active Employees', value: stats?.active_employees || 0, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'On Leave', value: stats?.on_leave_today || 0, icon: Calendar, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'New This Month', value: stats?.new_joiners_month || 0, icon: UserPlus, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Regularizations', value: stats?.pending_regularizations || 0, icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Departments', value: stats?.departments || 0, icon: Building2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map((stat, index) => (
            <div key={index} className={`bg-white rounded-xl border border-gray-100 p-3 sm:p-4 shadow-sm hover:shadow-md transition-all${index === 4 ? ' col-span-2 sm:col-span-1' : ''}`}>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className={`p-1.5 sm:p-2 rounded-lg ${stat.bg} flex-shrink-0`}>
                  <stat.icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${stat.color}`} />
                </div>
                <div className="min-w-0">
                  <p className={`text-lg sm:text-xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-[10px] sm:text-xs text-gray-500 truncate">{stat.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Department Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {/* Department Bar Chart */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" /> Department Overview
              </h3>
              <button
                onClick={() => openModal('departments')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {departmentChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={departmentChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} domain={[0, 100]} unit="%" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={90} />
                  <RechartsTooltip formatter={(value: any, name: any) => [
                    name === 'completion' ? `${value}%` : value,
                    name === 'completion' ? 'Completion Rate' : 'Employees'
                  ]} />
                  <Bar dataKey="completion" fill={COLORS.success} radius={[0, 4, 4, 0]} name="completion" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[240px] text-gray-400 text-sm">No department data</div>
            )}
          </div>

          {/* Attendance Status Pie */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" /> Attendance Status Today
              </h3>
              <button
                onClick={() => openModal('attendance')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1"
              >
                Details <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {attendanceStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={attendanceStatusData}
                    cx="50%" cy="50%"
                    innerRadius={55} outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {attendanceStatusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <RechartsTooltip formatter={(value: any, name: any) => [`${value} employees`, name]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[240px] text-gray-400 text-sm">No attendance data</div>
            )}
          </div>
        </div>

      </div>

      {/* ─── Detail Modals ───────────────────────────────────────────── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          onClick={closeModal}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-emerald-700 to-teal-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-xl">
                  {activeModal === 'employees'   && <Users className="w-5 h-5 text-blue-200" />}
                  {activeModal === 'attendance'  && <UserCheck className="w-5 h-5 text-green-200" />}
                  {activeModal === 'departments' && <Building2 className="w-5 h-5 text-purple-200" />}
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {activeModal === 'employees'   && 'All Employees'}
                    {activeModal === 'attendance'  && "Today's Attendance"}
                    {activeModal === 'departments' && 'All Departments'}
                  </h2>
                  <p className="text-xs text-emerald-200">
                    {activeModal === 'employees'   && `${stats?.total_employees || 0} total`}
                    {activeModal === 'attendance'  && `${stats?.present_today || 0} present today`}
                    {activeModal === 'departments' && `${departments.length} departments`}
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
                  <RefreshCw className="w-7 h-7 text-emerald-500 animate-spin" />
                  <p className="text-sm text-gray-500">Loading data…</p>
                </div>
              ) : (
                <>
                  {/* ── Employees Modal ── */}
                  {activeModal === 'employees' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: 'Total',    value: stats?.total_employees  || 0, cls: 'bg-blue-50 text-blue-700 border-blue-200' },
                          { label: 'Active',   value: stats?.active_employees || 0, cls: 'bg-green-50 text-green-700 border-green-200' },
                          { label: 'On Leave', value: stats?.on_leave_today   || 0, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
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
                                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm shrink-0 overflow-hidden">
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
                          {employeeTotalPages > 1 && (
                            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                              <p className="text-xs text-gray-500">
                                {((employeePage - 1) * employeePerPage) + 1}–{Math.min(employeePage * employeePerPage, employeeTotal)} of {employeeTotal}
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleEmployeePageChange(employeePage - 1)}
                                  disabled={employeePage === 1 || modalLoading}
                                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {[
                          { label: 'Present',  value: stats?.present_today    || 0, cls: 'bg-green-50 text-green-700 border-green-200' },
                          { label: 'On Leave', value: stats?.on_leave_today   || 0, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                          { label: 'Absent',   value: Math.max(0, (stats?.active_employees || 0) - (stats?.present_today || 0) - (stats?.on_leave_today || 0)), cls: 'bg-red-50 text-red-700 border-red-200' },
                          { label: 'Pending',  value: stats?.pending_leaves   || 0, cls: 'bg-purple-50 text-purple-700 border-purple-200' },
                          { label: 'Total',    value: stats?.total_employees  || 0, cls: 'bg-gray-50 text-gray-700 border-gray-200' },
                        ].map(s => (
                          <div key={s.label} className={`rounded-xl border p-2 text-center ${s.cls}`}>
                            <p className="text-lg font-bold">{s.value}</p>
                            <p className="text-[10px] font-medium mt-0.5">{s.label}</p>
                          </div>
                        ))}
                      </div>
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
                              Present — {presentOnly.length} employee{presentOnly.length !== 1 ? 's' : ''}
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
                                        ) : fullName[0].toUpperCase()}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">{fullName}</p>
                                        <p className="text-xs text-gray-500 truncate">{emp.department_name || emp.department || ''}</p>
                                      </div>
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
                            <p className="text-sm">No punch-in data for today</p>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* ── Departments Modal ── */}
                  {activeModal === 'departments' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3 mb-2">
                        <div className="rounded-xl border bg-emerald-50 border-emerald-200 p-3 text-center">
                          <p className="text-xl font-bold text-emerald-700">{departments.length}</p>
                          <p className="text-xs font-medium text-emerald-600 mt-0.5">Total Departments</p>
                        </div>
                        <div className="rounded-xl border bg-blue-50 border-blue-200 p-3 text-center">
                          <p className="text-xl font-bold text-blue-700">{stats?.total_employees || 0}</p>
                          <p className="text-xs font-medium text-blue-600 mt-0.5">Total Employees</p>
                        </div>
                      </div>
                      {departments.length > 0 ? (
                        <div className="space-y-2">
                          {departments.map((dept) => (
                            <div key={dept.id} className="p-3 sm:p-4 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-100 transition-colors">
                              <div className="flex items-center justify-between gap-3 mb-2">
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <div className="p-1.5 bg-emerald-100 rounded-lg shrink-0">
                                    <Building2 className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-sm font-semibold text-gray-900 truncate">{dept.name}</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="flex items-center gap-1 text-xs text-gray-500">
                                    <Users className="w-3.5 h-3.5" />
                                    {dept.employee_count}
                                  </span>
                                  <Badge className={`text-[10px] ${
                                    dept.completion_rate >= 80 ? 'bg-green-100 text-green-700' :
                                    dept.completion_rate >= 50 ? 'bg-blue-100 text-blue-700' :
                                    dept.completion_rate > 0   ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-gray-100 text-gray-500'
                                  }`}>
                                    {dept.completion_rate}%
                                  </Badge>
                                </div>
                              </div>
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] text-gray-500">Task Completion</span>
                                  <span className="text-[10px] font-medium text-gray-700">{dept.completion_rate}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      dept.completion_rate >= 80 ? 'bg-green-500' :
                                      dept.completion_rate >= 50 ? 'bg-blue-500' :
                                      dept.completion_rate > 0   ? 'bg-yellow-500' :
                                      'bg-gray-300'
                                    }`}
                                    style={{ width: `${dept.completion_rate}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-10 text-gray-400">
                          <Building2 className="w-10 h-10 mx-auto mb-2 opacity-40" />
                          <p className="text-sm">No department data available</p>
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
                {activeModal === 'employees'   && `${employeeList.length} employees loaded`}
                {activeModal === 'attendance'  && `${attendanceList.filter((e: any) => ['present','half_day','wfh'].includes(e.status) || !!e.punch_in).length} present today`}
                {activeModal === 'departments' && `${departments.length} departments`}
              </p>
              <button
                onClick={closeModal}
                className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-medium rounded-lg transition-colors"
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

export default HRDashboard;
