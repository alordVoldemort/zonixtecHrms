import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout';
import api from '../../services/api';
import { getProfilePhotoUrl } from '../../services/profileService';
import {
  Users, Building2, Activity, Shield, Clock, RefreshCw, AlertCircle,
  UserPlus, Settings, BarChart3, ArrowUpRight, CheckCircle2,
  Zap, Globe, FileText, Server, Database, LogIn,
  CalendarDays, TrendingUp, TrendingDown, Smartphone, Megaphone,
  ClipboardList, ChevronRight, UserCheck, UserX,
  CalendarCheck, HelpCircle, Monitor
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
interface AdminStats {
  employees: {
    total: number;
    active: number;
    inactive: number;
    new_this_month: number;
    new_last_month: number;
  };
  role_distribution: { role: string; count: number }[];
  department_breakdown: { department: string; count: number }[];
  departments: number;
  active_sessions: number;
  attendance_today: {
    present: number;
    absent: number;
    on_leave: number;
    half_day: number;
    late: number;
  };
  attendance_trend: { date: string; present: number; absent: number; on_leave: number }[];
  monthly_attendance_rate: number;
  pending: { leaves: number; tickets: number };
  leave_by_type: { leave_type: string; count: number }[];
  tasks: { pending: number; in_progress: number; completed: number };
  recent_hires: { id: number; first_name: string; last_name: string; role: string; joining_date: string; department: string; profile_photo: string | null }[];
  recent_activity: RawActivity[];
  device_stats: { locked: number; unlocked: number };
  announcements_active: number;
}

interface RawActivity {
  id: number;
  action: string;
  target_type: string;
  created_at: string;
  ip_address: string;
  first_name: string;
  last_name: string;
  user_role: string;
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function activityMeta(a: RawActivity) {
  const userName = [a.first_name, a.last_name].filter(Boolean).join(' ') || 'System';
  const actionLower = (a.action || '').toLowerCase();
  let type = 'other', label = a.action, status = 'success';
  if (actionLower.includes('login'))           { type = 'login';    label = 'User Login'; }
  else if (actionLower.includes('logout'))     { type = 'login';    label = 'User Logout'; status = 'warning'; }
  else if (actionLower.includes('settings'))   { type = 'settings'; label = 'Settings Updated'; }
  else if (actionLower.includes('approved'))   { type = 'user';     label = 'Leave Approved'; }
  else if (actionLower.includes('rejected'))   { type = 'user';     label = 'Leave Rejected'; status = 'error'; }
  else if (actionLower.includes('created') || actionLower.includes('added'))
    { type = 'user'; label = a.action; }
  else if (actionLower.includes('deleted') || actionLower.includes('removed'))
    { type = 'security'; label = a.action; status = 'error'; }
  return { type, label, status, userName };
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatRole(role: string): string {
  return role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function growthPercent(current: number, previous: number): { value: number; isUp: boolean } {
  if (previous === 0) return { value: current > 0 ? 100 : 0, isUp: current > 0 };
  const pct = Math.round(((current - previous) / previous) * 100);
  return { value: Math.abs(pct), isUp: pct >= 0 };
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function shortDay(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short' });
}

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

/** Clickable stat card */
const StatCard: React.FC<{
  to: string; title: string; value: number | string; subtitle: string;
  icon: React.ReactNode; iconBg: string; iconColor: string;
  trend?: { value: number; isUp: boolean };
  badge?: { label: string; color: string };
}> = ({ to, title, value, subtitle, icon, iconBg, iconColor, trend, badge }) => (
  <Link to={to} className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-lg hover:border-gray-200 transition-all duration-300 cursor-pointer block">
    <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-gray-50 group-hover:scale-125 transition-transform duration-500" />
    <div className="relative flex items-start justify-between">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-500 truncate">{title}</p>
        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {trend && trend.value > 0 && (
            <span className={`inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${trend.isUp ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}`}>
              {trend.isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {trend.value}%
            </span>
          )}
        </div>
        <p className="mt-1.5 text-sm text-gray-500 flex items-center gap-1 flex-wrap">
          {subtitle}
          {badge && (
            <span className={`ml-1 text-xs font-medium px-1.5 py-0.5 rounded-full ${badge.color}`}>
              {badge.label}
            </span>
          )}
        </p>
      </div>
      <div className={`p-3 ${iconBg} rounded-xl group-hover:scale-110 transition-transform`}>
        <div className={iconColor}>{icon}</div>
      </div>
    </div>
    <div className="absolute bottom-3 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
      <ChevronRight className="w-4 h-4 text-gray-400" />
    </div>
  </Link>
);

/** Mini bar chart for attendance trend */
const TrendBar: React.FC<{ data: AdminStats['attendance_trend'] }> = ({ data }) => {
  if (!data.length) return <p className="text-xs text-gray-400 text-center py-4">No attendance data</p>;
  const maxVal = Math.max(...data.map(d => d.present + d.absent + d.on_leave), 1);
  return (
    <div className="flex items-end gap-1.5 h-20 px-1">
      {data.map((d, i) => {
        const total = d.present + d.absent + d.on_leave;
        const pct = (total / maxVal) * 100;
        const presentPct = total > 0 ? (d.present / total) * 100 : 0;
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full rounded-t-sm overflow-hidden relative" style={{ height: `${Math.max(pct, 8)}%` }} title={`${shortDay(d.date)}: ${d.present}P / ${d.absent}A / ${d.on_leave}L`}>
              <div className="absolute bottom-0 w-full bg-green-400 rounded-t-sm" style={{ height: `${presentPct}%` }} />
              <div className="absolute top-0 w-full bg-red-200 rounded-t-sm" style={{ height: `${100 - presentPct}%` }} />
            </div>
            <span className="text-[10px] text-gray-400 leading-none">{shortDay(d.date).slice(0, 2)}</span>
          </div>
        );
      })}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────
export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get('/admin/stats');
      if (res.data?.success && res.data?.data) {
        setData(res.data.data as AdminStats);
        setLastRefresh(new Date());
      } else {
        setError('Failed to load dashboard data.');
      }
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  // ── Loading ────────────────────────────────────────────────
  if (isLoading) {
    return (
      <DashboardLayout role="super_admin" title="Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <p className="text-gray-500">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Error ──────────────────────────────────────────────────
  if (error || !data) {
    return (
      <DashboardLayout role="super_admin" title="Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <AlertCircle className="w-10 h-10 text-red-400" />
            <p className="text-gray-600">{error ?? 'Something went wrong.'}</p>
            <button onClick={() => { setIsLoading(true); fetchStats(); }} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors">Retry</button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const totalPending = data.pending.leaves + data.pending.tickets;
  const totalTasks = data.tasks.pending + data.tasks.in_progress + data.tasks.completed;
  const taskCompletionRate = totalTasks > 0 ? Math.round((data.tasks.completed / totalTasks) * 100) : 0;
  const hiringGrowth = growthPercent(data.employees.new_this_month, data.employees.new_last_month);
  const totalAttToday = data.attendance_today.present + data.attendance_today.absent + data.attendance_today.on_leave;
  const attendanceRate = totalAttToday > 0 ? Math.round((data.attendance_today.present / totalAttToday) * 100) : 0;

  const quickActions = [
    { name: 'Add User', desc: 'Create employee', icon: <UserPlus className="w-5 h-5" />, path: '/admin/users', color: 'bg-blue-500' },
    { name: 'Leave Requests', desc: `${data.pending.leaves} pending`, icon: <CalendarCheck className="w-5 h-5" />, path: '/admin/leave-management', color: 'bg-amber-500' },
    { name: 'View Reports', desc: 'Analytics', icon: <BarChart3 className="w-5 h-5" />, path: '/admin/reports', color: 'bg-green-500' },
    { name: 'Audit Logs', desc: 'Security trail', icon: <Shield className="w-5 h-5" />, path: '/admin/audit', color: 'bg-purple-500' },
    { name: 'Settings', desc: 'System config', icon: <Settings className="w-5 h-5" />, path: '/admin/settings', color: 'bg-gray-600' },
    { name: 'Devices', desc: `${data.device_stats.locked} locked`, icon: <Smartphone className="w-5 h-5" />, path: '/admin/devices', color: 'bg-orange-500' },
  ];

  const getActivityIcon = (type: string, status: string) => {
    const cls = status === 'success' ? 'text-green-500' : status === 'warning' ? 'text-amber-500' : 'text-red-500';
    switch (type) {
      case 'login':    return <LogIn className={`w-4 h-4 ${cls}`} />;
      case 'settings': return <Settings className={`w-4 h-4 ${cls}`} />;
      case 'user':     return <UserPlus className={`w-4 h-4 ${cls}`} />;
      case 'security': return <Shield className={`w-4 h-4 ${cls}`} />;
      default:         return <Activity className={`w-4 h-4 ${cls}`} />;
    }
  };

  return (
    <DashboardLayout role="super_admin" title="Dashboard">
      <div className="flex flex-col gap-6">

        {/* ── Welcome Banner ──────────────────────────────── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 p-5 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Welcome back, Super Admin!</h1>
              <p className="mt-1 text-blue-100 text-sm sm:text-base">
                {lastRefresh ? `Last updated: ${lastRefresh.toLocaleTimeString()}` : "Here's what's happening across your organization today."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                <span className="bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full">{data.employees.active} Active Employees</span>
                <span className="bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full">{data.active_sessions} Online Now</span>
                <span className="bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full">{data.monthly_attendance_rate}% Monthly Attendance</span>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <button onClick={() => { setIsLoading(true); fetchStats(); }} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2 text-sm font-medium transition-colors">
                <RefreshCw className="w-4 h-4" /> Refresh
              </button>
              <div className="hidden md:flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2">
                <div className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-sm font-medium">System Healthy</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Primary Stats Grid (clickable) ──────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            to="/admin/employees"
            title="Total Employees"
            value={data.employees.total}
            subtitle={`${data.employees.active} active · ${data.employees.inactive} inactive`}
            icon={<Users className="w-6 h-6" />}
            iconBg="bg-blue-50" iconColor="text-blue-600"
            trend={hiringGrowth}
            badge={{ label: `+${data.employees.new_this_month} this month`, color: 'text-blue-700 bg-blue-50' }}
          />
          <StatCard
            to="/admin/attendance"
            title="Today's Attendance"
            value={`${attendanceRate}%`}
            subtitle={`${data.attendance_today.present} present · ${data.attendance_today.absent} absent`}
            icon={<ClipboardList className="w-6 h-6" />}
            iconBg="bg-green-50" iconColor="text-green-600"
            badge={data.attendance_today.late > 0 ? { label: `${data.attendance_today.late} late`, color: 'text-amber-700 bg-amber-50' } : undefined}
          />
          <StatCard
            to="/admin/leave-management"
            title="Pending Approvals"
            value={totalPending}
            subtitle={`${data.pending.leaves} leaves · ${data.pending.tickets} tickets`}
            icon={<Zap className="w-6 h-6" />}
            iconBg="bg-amber-50" iconColor="text-amber-600"
          />
          <StatCard
            to="/admin/devices"
            title="Active Sessions"
            value={data.active_sessions}
            subtitle={`${data.device_stats.locked} devices locked`}
            icon={<Globe className="w-6 h-6" />}
            iconBg="bg-purple-50" iconColor="text-purple-600"
          />
        </div>

        {/* ── Quick Actions ───────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((a, i) => (
            <Link key={i} to={a.path} className="group flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-300 text-center">
              <div className={`p-3 ${a.color} rounded-xl text-white group-hover:scale-110 transition-transform`}>{a.icon}</div>
              <div>
                <p className="font-semibold text-sm text-gray-900 group-hover:text-blue-600 transition-colors">{a.name}</p>
                <p className="text-[11px] text-gray-500">{a.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* ── Secondary Stats Row ─────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {([
            { label: 'Departments', value: data.departments, icon: Building2, color: 'text-purple-600', bg: 'bg-purple-50', to: '/admin/employees' },
            { label: 'On Leave Today', value: data.attendance_today.on_leave, icon: CalendarDays, color: 'text-amber-600', bg: 'bg-amber-50', to: '/admin/leave-management' },
            { label: 'Tasks Completed', value: `${taskCompletionRate}%`, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', to: '/admin/employee-progress' },
            { label: 'Open Tickets', value: data.pending.tickets, icon: HelpCircle, color: 'text-red-600', bg: 'bg-red-50', to: '/admin/help' },
            { label: 'Announcements', value: data.announcements_active, icon: Megaphone, color: 'text-indigo-600', bg: 'bg-indigo-50', to: '/admin/announcements' },
            { label: 'Documents', value: data.employees.active, icon: FileText, color: 'text-sky-600', bg: 'bg-sky-50', to: '/admin/documents' },
          ] as const).map((s, i) => (
            <Link key={i} to={s.to} className="group bg-white rounded-xl border border-gray-100 p-3.5 shadow-sm hover:shadow-md hover:border-gray-200 transition-all flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.bg} group-hover:scale-110 transition-transform`}>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <div className="min-w-0">
                <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[11px] text-gray-500 truncate">{s.label}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* ── Main Content Grid ───────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left Column: Attendance Trend + Task Overview + System Health */}
          <div className="lg:col-span-1 flex flex-col gap-6">

            {/* Attendance Trend (7 days) */}
            <Link to="/admin/attendance" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 text-sm">Attendance Trend (7 Days)</h2>
                <span className="text-xs text-gray-400 group-hover:text-blue-500 transition-colors flex items-center gap-1">View <ArrowUpRight className="w-3 h-3" /></span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{data.monthly_attendance_rate}%</p>
                    <p className="text-xs text-gray-500">Monthly attendance rate</p>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-gray-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400" />Present</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-200" />Absent/Leave</span>
                  </div>
                </div>
                <TrendBar data={data.attendance_trend} />
              </div>
            </Link>

            {/* Task Overview */}
            <Link to="/admin/employee-progress" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 text-sm">Task Overview</h2>
                <span className="text-xs text-gray-400 group-hover:text-blue-500 transition-colors flex items-center gap-1">View <ArrowUpRight className="w-3 h-3" /></span>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-2xl font-bold text-gray-900">{totalTasks}</p>
                  <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">{taskCompletionRate}% done</span>
                </div>
                {/* Stacked progress bar */}
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden flex">
                  {totalTasks > 0 && (
                    <>
                      <div className="bg-green-500 transition-all duration-700" style={{ width: `${(data.tasks.completed / totalTasks) * 100}%` }} />
                      <div className="bg-blue-500 transition-all duration-700" style={{ width: `${(data.tasks.in_progress / totalTasks) * 100}%` }} />
                      <div className="bg-amber-400 transition-all duration-700" style={{ width: `${(data.tasks.pending / totalTasks) * 100}%` }} />
                    </>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-green-50 rounded-lg p-2">
                    <p className="text-lg font-bold text-green-600">{data.tasks.completed}</p>
                    <p className="text-[10px] text-green-600/70">Completed</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-2">
                    <p className="text-lg font-bold text-blue-600">{data.tasks.in_progress}</p>
                    <p className="text-[10px] text-blue-600/70">In Progress</p>
                  </div>
                  <div className="bg-amber-50 rounded-lg p-2">
                    <p className="text-lg font-bold text-amber-600">{data.tasks.pending}</p>
                    <p className="text-[10px] text-amber-600/70">Pending</p>
                  </div>
                </div>
              </div>
            </Link>

            {/* System Health */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900 text-sm">System Health</h2>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                    <Server className="w-4 h-4 text-green-600" />
                    <span className="text-xs font-medium text-green-700">Server Online</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                    <Database className="w-4 h-4 text-green-600" />
                    <span className="text-xs font-medium text-green-700">DB Connected</span>
                  </div>
                  <Link to="/admin/devices" className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg col-span-2 hover:bg-blue-100 transition-colors">
                    <Monitor className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-medium text-blue-700">{data.device_stats.locked} devices locked · {data.device_stats.unlocked} unlocked</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Activity + Breakdowns + Recent Hires */}
          <div className="lg:col-span-2 flex flex-col gap-6">

            {/* Recent Activity */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 text-sm">Recent Activity</h2>
                <Link to="/admin/audit" className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1">
                  View All <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              {data.recent_activity.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-gray-400 gap-2">
                  <Activity className="w-6 h-6" />
                  <p className="text-xs">No recent activity</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50 max-h-[360px] overflow-y-auto">
                  {data.recent_activity.map((raw) => {
                    const { type, label, status, userName } = activityMeta(raw);
                    return (
                      <div key={raw.id} className="px-5 py-3.5 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg flex-shrink-0 ${status === 'success' ? 'bg-green-50' : status === 'warning' ? 'bg-amber-50' : 'bg-red-50'}`}>
                            {getActivityIcon(type, status)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{label}</p>
                            <p className="text-xs text-gray-500">
                              {userName}
                              {raw.user_role && <span className="ml-1 text-gray-400">· {formatRole(raw.user_role)}</span>}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                            <span className="text-[11px] text-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />{timeAgo(raw.created_at)}
                            </span>
                            {raw.ip_address && <span className="text-[10px] text-gray-300">{raw.ip_address}</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Two-column sub grid: Department + Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

              {/* Department Breakdown */}
              <Link to="/admin/employees" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="font-semibold text-gray-900 text-sm">Department Breakdown</h2>
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                </div>
                <div className="p-5 space-y-3">
                  {data.department_breakdown.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-4">No departments found</p>
                  ) : (
                    data.department_breakdown.map((dept, i) => {
                      const maxCount = Math.max(...data.department_breakdown.map(d => d.count), 1);
                      return (
                        <div key={i}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-600 truncate flex-1 mr-2">{dept.department}</span>
                            <span className="text-xs font-semibold text-gray-900">{dept.count}</span>
                          </div>
                          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-full transition-all duration-700" style={{ width: `${(dept.count / maxCount) * 100}%` }} />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </Link>

              {/* Role Distribution */}
              <Link to="/admin/users" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
                <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="font-semibold text-gray-900 text-sm">Role Distribution</h2>
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                </div>
                <div className="p-5 space-y-2.5">
                  {data.role_distribution.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-4">No roles found</p>
                  ) : (
                    data.role_distribution.map((r, i) => {
                      const colors = ['bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-green-100 text-green-700', 'bg-amber-100 text-amber-700', 'bg-red-100 text-red-700', 'bg-sky-100 text-sky-700'];
                      return (
                        <div key={i} className="flex items-center justify-between py-1.5">
                          <div className="flex items-center gap-2">
                            <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-xs text-gray-700">{formatRole(r.role)}</span>
                          </div>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colors[i % colors.length]}`}>{r.count}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </Link>
            </div>

            {/* Recent Hires */}
            <Link to="/admin/employees" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 text-sm">Recent Hires</h2>
                <span className="text-xs text-gray-400 group-hover:text-blue-500 transition-colors flex items-center gap-1">View All <ArrowUpRight className="w-3 h-3" /></span>
              </div>
              {data.recent_hires.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-24 text-gray-400 gap-1">
                  <UserPlus className="w-5 h-5" />
                  <p className="text-xs">No recent hires</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {data.recent_hires.map((hire) => (
                    <div key={hire.id} className="px-5 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0 overflow-hidden">
                        {hire.profile_photo ? (
                          <img
                            src={getProfilePhotoUrl(hire.profile_photo)!}
                            alt={`${hire.first_name} ${hire.last_name}`}
                            className="w-full h-full object-cover"
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                        ) : (
                          `${(hire.first_name?.[0] || '').toUpperCase()}${(hire.last_name?.[0] || '').toUpperCase()}`
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{hire.first_name} {hire.last_name}</p>
                        <p className="text-xs text-gray-500 truncate">{hire.department} · {formatRole(hire.role)}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-gray-500">{formatDate(hire.joining_date)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Link>
          </div>
        </div>

        {/* ── Leave Distribution & Attendance Detail ──────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {/* Leave by Type */}
          <Link to="/admin/leave-management" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 text-sm">Leave Distribution (This Year)</h2>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-500 transition-colors" />
            </div>
            <div className="p-5 space-y-3">
              {data.leave_by_type.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No leave data</p>
              ) : (
                data.leave_by_type.map((lt, i) => {
                  const colors = ['bg-blue-500', 'bg-amber-500', 'bg-green-500', 'bg-red-500', 'bg-purple-500', 'bg-sky-500'];
                  const total = data.leave_by_type.reduce((s, t) => s + t.count, 0);
                  const pct = total > 0 ? Math.round((lt.count / total) * 100) : 0;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${colors[i % colors.length]} flex-shrink-0`} />
                      <span className="text-xs text-gray-600 flex-1 truncate capitalize">{lt.leave_type.replace(/_/g, ' ')}</span>
                      <span className="text-xs text-gray-400">{pct}%</span>
                      <span className="text-xs font-semibold text-gray-900 w-8 text-right">{lt.count}</span>
                    </div>
                  );
                })
              )}
            </div>
          </Link>

          {/* Today's Attendance Detail */}
          <Link to="/admin/attendance" className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all block">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 text-sm">Today's Attendance Detail</h2>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-blue-500 transition-colors" />
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <UserCheck className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-green-700">{data.attendance_today.present}</p>
                  <p className="text-[10px] text-green-600">Present</p>
                </div>
                <div className="bg-red-50 rounded-lg p-3 text-center">
                  <UserX className="w-5 h-5 text-red-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-red-700">{data.attendance_today.absent}</p>
                  <p className="text-[10px] text-red-600">Absent</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <CalendarDays className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-amber-700">{data.attendance_today.on_leave}</p>
                  <p className="text-[10px] text-amber-600">On Leave</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3 text-center">
                  <Clock className="w-5 h-5 text-orange-600 mx-auto mb-1" />
                  <p className="text-xl font-bold text-orange-700">{data.attendance_today.late}</p>
                  <p className="text-[10px] text-orange-600">Late Arrivals</p>
                </div>
              </div>
              {data.attendance_today.half_day > 0 && (
                <div className="mt-3 bg-sky-50 rounded-lg p-2.5 text-center">
                  <p className="text-xs text-sky-700 font-medium">{data.attendance_today.half_day} employees on half day</p>
                </div>
              )}
            </div>
          </Link>

          {/* Workforce Overview */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 text-sm">Workforce Overview</h2>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">Active vs Total</span>
                <span className="text-xs font-semibold text-gray-900">{data.employees.total > 0 ? Math.round((data.employees.active / data.employees.total) * 100) : 0}% active</span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden flex">
                <div className="bg-gradient-to-r from-green-400 to-green-500 rounded-l-full transition-all duration-700" style={{ width: `${data.employees.total > 0 ? (data.employees.active / data.employees.total) * 100 : 0}%` }} />
                <div className="bg-gray-300 transition-all duration-700" style={{ width: `${data.employees.total > 0 ? (data.employees.inactive / data.employees.total) * 100 : 0}%` }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 p-2.5 bg-green-50 rounded-lg">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  <div>
                    <p className="text-sm font-bold text-green-700">{data.employees.active}</p>
                    <p className="text-[10px] text-green-600">Active</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-2.5 bg-gray-50 rounded-lg">
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                  <div>
                    <p className="text-sm font-bold text-gray-700">{data.employees.inactive}</p>
                    <p className="text-[10px] text-gray-500">Inactive</p>
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs">
                <span className="text-gray-500">New hires this month</span>
                <span className="font-semibold text-blue-600">+{data.employees.new_this_month}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">New hires last month</span>
                <span className="font-semibold text-gray-600">+{data.employees.new_last_month}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;