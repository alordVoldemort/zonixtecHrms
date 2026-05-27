import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Modal, Button } from '../../components/ui';
import { projectService } from '../../services';
import { getProfilePhotoUrl } from '../../services/profileService';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  Users, Clock, CheckCircle2, Search, RefreshCw, Target,
  ChevronDown, ChevronUp, Eye,
  Award, AlertTriangle, Building2, BarChart3, Activity,
  Briefcase, ListChecks, Timer, ArrowUpRight, ArrowDownRight,
  FileText, CalendarDays, Calendar, Filter, X, SlidersHorizontal
} from 'lucide-react';

// ── Types ────────────────────────────────────────
interface EmployeeProgress {
  userId: number;
  employeeId: string;
  name: string;
  department: string;
  designation: string;
  profilePhoto?: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionRate: number;
  onTimeRate: number;
  totalTimeMinutes: number;
  avgTimePerTask: number;
  attendanceRate: number;
  projectsCount: number;
}

interface EmployeeDetail {
  id: number;
  name: string;
  employee_id: string;
  designation: string;
  department_name: string;
  profile_photo?: string;
  task_stats: {
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    total_time_minutes: number;
    total_estimated_hours: number;
  };
  projects: {
    id: number;
    name: string;
    code: string;
    status: string;
    member_role: string;
    my_tasks: number;
    my_completed: number;
  }[];
  recent_tasks: {
    id: number;
    title: string;
    status: string;
    priority: string;
    due_date: string;
    completed_at: string | null;
    time_spent: number;
    project_name?: string;
  }[];
  daily_time_logs: {
    log_date: string;
    total_minutes: number;
    log_count: number;
  }[];
  performance_score: number;
}

// ── Constants ────────────────────────────────────


// ── Component ────────────────────────────────────
export const VPProgress: React.FC<{ role?: string }> = ({ role = 'vp' }) => {
  const [employees, setEmployees] = useState<EmployeeProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDetail | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [sortBy, setSortBy] = useState<'completion' | 'tasks' | 'time' | 'name'>('tasks');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  
  // Date range state
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>(new Date().toISOString().split('T')[0]);
  const [datePreset, setDatePreset] = useState<'all' | 'today' | '7days' | '30days'>('all');
  
  // Advanced filter state
  const [showFilters, setShowFilters] = useState(false);
  const [performanceFilter, setPerformanceFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [taskStatusFilter, setTaskStatusFilter] = useState<'all' | 'active' | 'completed' | 'overdue'>('all');
  const [workloadFilter, setWorkloadFilter] = useState<'all' | 'heavy' | 'moderate' | 'light'>('all');
  const [projectsFilter, setProjectsFilter] = useState<'all' | 'multiple' | 'single' | 'none'>('all');

  useEffect(() => {
    fetchEmployeeProgress();
  }, [dateFrom, dateTo]);

  // ── Date Preset Handlers ──────────────────────
  const applyDatePreset = (preset: 'all' | 'today' | '7days' | '30days') => {
    setDatePreset(preset);
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    switch (preset) {
      case 'all':
        setDateFrom('');
        setDateTo(todayStr);
        break;
      case 'today':
        setDateFrom(todayStr);
        setDateTo(todayStr);
        break;
      case '7days':
        const last7 = new Date(today);
        last7.setDate(last7.getDate() - 7);
        setDateFrom(last7.toISOString().split('T')[0]);
        setDateTo(todayStr);
        break;
      case '30days':
        const last30 = new Date(today);
        last30.setDate(last30.getDate() - 30);
        setDateFrom(last30.toISOString().split('T')[0]);
        setDateTo(todayStr);
        break;
    }
  };

  // Clear Filters
  const clearAllFilters = () => {
    setSearchTerm('');
    setDepartmentFilter('all');
    setPerformanceFilter('all');
    setTaskStatusFilter('all');
    setWorkloadFilter('all');
    setProjectsFilter('all');
    setDatePreset('all');
    setDateFrom('');
    setDateTo(new Date().toISOString().split('T')[0]);
  };

  // Check if any filters are active
  const hasActiveFilters = searchTerm || departmentFilter !== 'all' || performanceFilter !== 'all' || 
    taskStatusFilter !== 'all' || workloadFilter !== 'all' || projectsFilter !== 'all' || 
    dateFrom || datePreset !== 'all';

  // ── Data Fetching ──────────────────────────────
  const fetchEmployeeProgress = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const params: any = {};
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      
      const response = await projectService.getEmployeeProgress(params);
      if (response.success) {
        const data = response.data || [];
        const mappedData: EmployeeProgress[] = data.map((e: any) => ({
          userId: parseInt(e.user_id) || 0,
          employeeId: e.employee_id || '',
          name: e.name || '',
          department: e.department_name || e.department || 'Unassigned',
          designation: e.designation || 'N/A',
          profilePhoto: e.profile_photo || null,
          totalTasks: parseInt(e.total_tasks) || 0,
          completedTasks: parseInt(e.completed_tasks) || 0,
          inProgressTasks: parseInt(e.in_progress_tasks) || 0,
          pendingTasks: parseInt(e.pending_tasks) || 0,
          overdueTasks: parseInt(e.overdue_tasks) || 0,
          completionRate: parseFloat(e.completion_rate) || 0,
          onTimeRate: parseFloat(e.on_time_rate) || 0,
          totalTimeMinutes: parseInt(e.total_time_minutes) || 0,
          avgTimePerTask: parseFloat(e.avg_time_per_task) || 0,
          attendanceRate: parseFloat(e.attendance_rate) || 0,
          projectsCount: parseInt(e.projects_count) || 0,
        }));
        setEmployees(mappedData);
        const depts = [...new Set(mappedData.map(e => e.department).filter(d => d && d !== 'Unassigned'))];
        setDepartments(depts.sort());
      } else {
        setError('Failed to load employee progress data.');
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to fetch employee progress. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = async (userId: number) => {
    try {
      setLoadingDetail(true);
      const response = await projectService.getEmployeeProgressDetail(userId);
      if (response.success && response.data) {
        setSelectedEmployee(response.data as any);
        setShowDetailModal(true);
      }
    } catch { /* failed to fetch details */ } finally {
      setLoadingDetail(false);
    }
  };

  // ── Filtering & Sorting ────────────────────────
  const filteredEmployees = useMemo(() => {
    return employees
      .filter(emp => {
        // Search filter
        const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          emp.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          emp.designation?.toLowerCase().includes(searchTerm.toLowerCase());
        
        // Department filter
        const matchesDept = departmentFilter === 'all' || emp.department === departmentFilter;
        
        // Performance filter
        let matchesPerformance = true;
        if (performanceFilter === 'high') {
          matchesPerformance = emp.completionRate >= 75;
        } else if (performanceFilter === 'medium') {
          matchesPerformance = emp.completionRate >= 40 && emp.completionRate < 75;
        } else if (performanceFilter === 'low') {
          matchesPerformance = emp.completionRate < 40;
        }
        
        // Task status filter
        let matchesTaskStatus = true;
        if (taskStatusFilter === 'active') {
          matchesTaskStatus = emp.inProgressTasks > 0 || emp.pendingTasks > 0;
        } else if (taskStatusFilter === 'completed') {
          matchesTaskStatus = emp.completedTasks > 0 && emp.inProgressTasks === 0 && emp.pendingTasks === 0;
        } else if (taskStatusFilter === 'overdue') {
          matchesTaskStatus = emp.overdueTasks > 0;
        }
        
        // Workload filter
        let matchesWorkload = true;
        if (workloadFilter === 'heavy') {
          matchesWorkload = emp.totalTasks >= 10;
        } else if (workloadFilter === 'moderate') {
          matchesWorkload = emp.totalTasks >= 3 && emp.totalTasks < 10;
        } else if (workloadFilter === 'light') {
          matchesWorkload = emp.totalTasks < 3;
        }
        
        // Projects filter
        let matchesProjects = true;
        if (projectsFilter === 'multiple') {
          matchesProjects = emp.projectsCount > 1;
        } else if (projectsFilter === 'single') {
          matchesProjects = emp.projectsCount === 1;
        } else if (projectsFilter === 'none') {
          matchesProjects = emp.projectsCount === 0;
        }
        
        return matchesSearch && matchesDept && matchesPerformance && matchesTaskStatus && matchesWorkload && matchesProjects;
      })
      .sort((a, b) => {
        let comparison = 0;
        switch (sortBy) {
          case 'completion': comparison = a.completionRate - b.completionRate; break;
          case 'tasks': comparison = a.totalTasks - b.totalTasks; break;
          case 'time': comparison = a.totalTimeMinutes - b.totalTimeMinutes; break;
          case 'name': comparison = a.name.localeCompare(b.name); break;
        }
        return sortOrder === 'asc' ? comparison : -comparison;
      });
  }, [employees, searchTerm, departmentFilter, sortBy, sortOrder, performanceFilter, taskStatusFilter, workloadFilter, projectsFilter]);

  // ── Summary Stats ──────────────────────────────
  const stats = useMemo(() => {
    const total = employees.length;
    const totalTasks = employees.reduce((s, e) => s + e.totalTasks, 0);
    const completedTasks = employees.reduce((s, e) => s + e.completedTasks, 0);
    const inProgressTasks = employees.reduce((s, e) => s + e.inProgressTasks, 0);
    const pendingTasks = employees.reduce((s, e) => s + e.pendingTasks, 0);
    const overdueTasks = employees.reduce((s, e) => s + e.overdueTasks, 0);
    const avgCompletion = total > 0 ? Math.round(employees.reduce((s, e) => s + e.completionRate, 0) / total) : 0;
    const avgOnTime = total > 0 ? Math.round(employees.reduce((s, e) => s + e.onTimeRate, 0) / total) : 0;
    const totalTime = employees.reduce((s, e) => s + e.totalTimeMinutes, 0);
    const topPerformers = employees.filter(e => e.completionRate >= 80 && e.totalTasks > 0).length;
    const lowPerformers = employees.filter(e => e.completionRate < 40 && e.totalTasks > 0).length;
    return { total, totalTasks, completedTasks, inProgressTasks, pendingTasks, overdueTasks, avgCompletion, avgOnTime, totalTime, topPerformers, lowPerformers };
  }, [employees]);

  // ── Chart Data ─────────────────────────────────
  const taskDistribution = useMemo(() => [
    { name: 'Completed', value: stats.completedTasks, color: '#10b981' },
    { name: 'In Progress', value: stats.inProgressTasks, color: '#3b82f6' },
    { name: 'Pending', value: stats.pendingTasks, color: '#f59e0b' },
    { name: 'Overdue', value: stats.overdueTasks, color: '#ef4444' },
  ].filter(d => d.value > 0), [stats]);

  const departmentChartData = useMemo(() => {
    const deptMap: Record<string, { tasks: number; completed: number; employees: number }> = {};
    employees.forEach(e => {
      const dept = e.department || 'Unassigned';
      if (!deptMap[dept]) deptMap[dept] = { tasks: 0, completed: 0, employees: 0 };
      deptMap[dept].tasks += e.totalTasks;
      deptMap[dept].completed += e.completedTasks;
      deptMap[dept].employees += 1;
    });
    return Object.entries(deptMap)
      .map(([name, d]) => ({ name: name.length > 12 ? name.slice(0, 12) + '…' : name, fullName: name, ...d, rate: d.tasks > 0 ? Math.round(d.completed * 100 / d.tasks) : 0 }))
      .sort((a, b) => b.tasks - a.tasks)
      .slice(0, 8);
  }, [employees]);

  const performanceDistribution = useMemo(() => {
    const buckets = [
      { name: 'Excellent (80-100%)', value: 0, fill: '#10b981' },
      { name: 'Good (60-79%)', value: 0, fill: '#3b82f6' },
      { name: 'Average (40-59%)', value: 0, fill: '#f59e0b' },
      { name: 'Needs Improvement (<40%)', value: 0, fill: '#ef4444' },
      { name: 'No Tasks', value: 0, fill: '#9ca3af' },
    ];
    employees.forEach(e => {
      if (e.totalTasks === 0) buckets[4].value++;
      else if (e.completionRate >= 80) buckets[0].value++;
      else if (e.completionRate >= 60) buckets[1].value++;
      else if (e.completionRate >= 40) buckets[2].value++;
      else buckets[3].value++;
    });
    return buckets.filter(b => b.value > 0);
  }, [employees]);

  // ── Helpers ────────────────────────────────────
  const formatTime = (minutes: number) => {
    if (!minutes || minutes === 0) return '0h';
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
  };

  const getPerformanceBadge = (rate: number, hasTasks: boolean) => {
    if (!hasTasks) return { label: 'No Tasks', color: 'bg-gray-100 text-gray-600' };
    if (rate >= 80) return { label: 'Excellent', color: 'bg-green-100 text-green-700' };
    if (rate >= 60) return { label: 'Good', color: 'bg-blue-100 text-blue-700' };
    if (rate >= 40) return { label: 'Average', color: 'bg-yellow-100 text-yellow-700' };
    return { label: 'Needs Improvement', color: 'bg-red-100 text-red-700' };
  };

  const getProgressColor = (rate: number) => {
    if (rate >= 80) return 'from-green-500 to-emerald-600';
    if (rate >= 60) return 'from-blue-500 to-indigo-600';
    if (rate >= 40) return 'from-yellow-500 to-orange-500';
    return 'from-red-500 to-pink-600';
  };

  const toggleSort = (field: typeof sortBy) => {
    if (sortBy === field) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortOrder('desc'); }
  };

  const SortIcon = ({ field }: { field: typeof sortBy }) => {
    if (sortBy !== field) return <ChevronDown className="w-3 h-3 text-gray-300" />;
    return sortOrder === 'desc' ? <ChevronDown className="w-3.5 h-3.5 text-indigo-600" /> : <ChevronUp className="w-3.5 h-3.5 text-indigo-600" />;
  };

  const initials = (name: string) => name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  // ── Render ─────────────────────────────────────
  return (
    <DashboardLayout role={role as any} title="Employee Progress">
      <div className="flex flex-col gap-5 md:gap-6">

        {/* ─── Header ───────────────────────────── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Employee Progress & Analytics</h1>
                <p className="text-sm text-indigo-200 mt-0.5">Real-time performance overview across the organization</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 bg-white/10 rounded-lg p-1 border border-white/10">
                <button onClick={() => setViewMode('table')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'table' ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'}`}>
                  <ListChecks className="w-3.5 h-3.5 inline mr-1" />Table
                </button>
                <button onClick={() => setViewMode('cards')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'cards' ? 'bg-white text-slate-900' : 'text-white/70 hover:text-white'}`}>
                  <BarChart3 className="w-3.5 h-3.5 inline mr-1" />Cards
                </button>
              </div>
              <button onClick={fetchEmployeeProgress} disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl text-white text-sm font-medium transition-all disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* ─── Stat Cards ───────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {[
            { label: 'Total Employees', value: stats.total, icon: Users, iconBg: 'bg-blue-100', iconColor: 'text-blue-600' },
            { label: 'Total Tasks', value: stats.totalTasks, icon: ListChecks, iconBg: 'bg-purple-100', iconColor: 'text-purple-600' },
            { label: 'Completed', value: stats.completedTasks, icon: CheckCircle2, iconBg: 'bg-green-100', iconColor: 'text-green-600' },
            { label: 'Avg Completion', value: `${stats.avgCompletion}%`, icon: Target, iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600' },
            { label: 'Top Performers', value: stats.topPerformers, icon: Award, iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600' },
            { label: 'Overdue Tasks', value: stats.overdueTasks, icon: AlertTriangle, iconBg: 'bg-red-100', iconColor: 'text-red-600' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3.5 sm:p-4">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 ${s.iconBg} rounded-lg shrink-0`}>
                  <s.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${s.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs text-gray-500 font-medium">{s.label}</p>
                  <p className="text-lg sm:text-xl font-bold text-gray-900">{s.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ─── Charts Row ───────────────────────── */}
        {!isLoading && employees.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Task Distribution Pie */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-600" /> Task Distribution
              </h3>
              {taskDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={taskDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" stroke="none">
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

            {/* Department Bar Chart */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" /> Department Workload
              </h3>
              {departmentChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={departmentChartData} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={50} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <RechartsTooltip
                      formatter={(value: any, name: any) => [value, name === 'completed' ? 'Completed' : 'Total Tasks']}
                      labelFormatter={(label) => {
                        const item = departmentChartData.find(d => d.name === String(label));
                        return item?.fullName || String(label);
                      }}
                    />
                    <Bar dataKey="tasks" fill="#c7d2fe" radius={[4, 4, 0, 0]} name="Total Tasks" />
                    <Bar dataKey="completed" fill="#6366f1" radius={[4, 4, 0, 0]} name="Completed" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No department data</div>
              )}
            </div>

            {/* Performance Distribution */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-600" /> Performance Breakdown
              </h3>
              {performanceDistribution.length > 0 ? (
                <div className="space-y-3 mt-2">
                  {performanceDistribution.map((bucket, i) => {
                    const pct = stats.total > 0 ? Math.round(bucket.value * 100 / stats.total) : 0;
                    return (
                      <div key={i}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-gray-600">{bucket.name}</span>
                          <span className="text-xs font-semibold text-gray-900">{bucket.value} <span className="text-gray-400 font-normal">({pct}%)</span></span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: bucket.fill }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm">No data</div>
              )}
            </div>
          </div>
        )}

        {/* ─── Filters ──────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Filter Header */}
          <div className="p-3 sm:p-4 border-b border-gray-100">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-gray-900">Filters & Search</h3>
                {hasActiveFilters && (
                  <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">
                    Active
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> Clear All
                  </button>
                )}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <Filter className="w-3.5 h-3.5" />
                  {showFilters ? 'Hide' : 'Show'} Filters
                  {showFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="p-3 sm:p-4">
            <div className="space-y-3">
              {/* Date Range Presets */}
              <div className="flex flex-wrap gap-2">
                <span className="text-xs font-medium text-gray-500 flex items-center gap-1.5 py-2">
                  <Calendar className="w-3.5 h-3.5" /> Date Range:
                </span>
                {[
                  { label: 'All Time', value: 'all' as const },
                  { label: 'Today', value: 'today' as const },
                  { label: 'Last 7 Days', value: '7days' as const },
                  { label: 'Last 30 Days', value: '30days' as const },
                ].map(preset => (
                  <button
                    key={preset.value}
                    onClick={() => applyDatePreset(preset.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      datePreset === preset.value
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <div className="flex gap-2 ml-auto">
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs text-gray-500">From:</label>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={e => {
                        setDateFrom(e.target.value);
                        setDatePreset('all');
                      }}
                      max={dateTo}
                      className="px-2 py-1 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs text-gray-500">To:</label>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={e => {
                        setDateTo(e.target.value);
                        setDatePreset('all');
                      }}
                      min={dateFrom}
                      max={new Date().toISOString().split('T')[0]}
                      className="px-2 py-1 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
              
              {/* Search and Department Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, ID, or designation..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 sm:py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <div className="relative flex-1 sm:flex-none sm:min-w-[160px]">
                    <select
                      value={departmentFilter}
                      onChange={e => setDepartmentFilter(e.target.value)}
                      className="w-full appearance-none pl-3 pr-9 py-2 sm:py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      <option value="all">All Departments</option>
                      {departments.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-1 px-2">
                    <Users className="w-3.5 h-3.5" />
                    {filteredEmployees.length} of {employees.length}
                  </div>
                </div>
              </div>

              {/* Advanced Filters - Accordion */}
              {showFilters && (
                <div className="pt-3 border-t border-gray-100 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                  {/* Performance Level */}
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-indigo-600" /> Performance Level
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'All', value: 'all' as const, color: 'gray' },
                        { label: 'High (≥75%)', value: 'high' as const, color: 'green' },
                        { label: 'Medium (40-74%)', value: 'medium' as const, color: 'yellow' },
                        { label: 'Low (<40%)', value: 'low' as const, color: 'red' },
                      ].map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setPerformanceFilter(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            performanceFilter === opt.value
                              ? opt.color === 'gray' ? 'bg-gray-600 text-white'
                              : opt.color === 'green' ? 'bg-green-600 text-white'
                              : opt.color === 'yellow' ? 'bg-yellow-600 text-white'
                              : 'bg-red-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Task Status */}
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                      <ListChecks className="w-3.5 h-3.5 text-indigo-600" /> Task Status
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'All', value: 'all' as const },
                        { label: 'Active (In Progress)', value: 'active' as const },
                        { label: 'Completed Only', value: 'completed' as const },
                        { label: 'Has Overdue', value: 'overdue' as const },
                      ].map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setTaskStatusFilter(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            taskStatusFilter === opt.value
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Workload */}
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                      <Timer className="w-3.5 h-3.5 text-indigo-600" /> Workload
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'All', value: 'all' as const },
                        { label: 'Heavy (≥10 tasks)', value: 'heavy' as const },
                        { label: 'Moderate (3-9 tasks)', value: 'moderate' as const },
                        { label: 'Light (<3 tasks)', value: 'light' as const },
                      ].map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setWorkloadFilter(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            workloadFilter === opt.value
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Projects */}
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-indigo-600" /> Projects
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: 'All', value: 'all' as const },
                        { label: 'Multiple Projects', value: 'multiple' as const },
                        { label: 'Single Project', value: 'single' as const },
                        { label: 'No Projects', value: 'none' as const },
                      ].map(opt => (
                        <button
                          key={opt.value}
                          onClick={() => setProjectsFilter(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            projectsFilter === opt.value
                              ? 'bg-orange-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─── Error State ──────────────────────── */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
            <button onClick={fetchEmployeeProgress} className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-medium transition-colors">
              Retry
            </button>
          </div>
        )}

        {/* ─── Loading ──────────────────────────── */}
        {isLoading && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-sm text-gray-500">Loading employee progress data...</p>
          </div>
        )}

        {/* ─── Empty State ──────────────────────── */}
        {!isLoading && !error && employees.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 flex flex-col items-center justify-center gap-3 text-center">
            <Users className="w-12 h-12 text-gray-300" />
            <h3 className="text-base font-semibold text-gray-700">No Employee Data Found</h3>
            <p className="text-sm text-gray-500 max-w-md">There are no active employees with progress data to display. This could be a permission or data issue.</p>
            <button onClick={fetchEmployeeProgress} className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition-colors">
              Refresh Data
            </button>
          </div>
        )}

        {/* ─── Table View ───────────────────────── */}
        {!isLoading && filteredEmployees.length > 0 && viewMode === 'table' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-4">Employee</th>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-4">Department</th>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-3 cursor-pointer hover:text-indigo-600 select-none" onClick={() => toggleSort('tasks')}>
                      <div className="flex items-center gap-1">Tasks <SortIcon field="tasks" /></div>
                    </th>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-3 cursor-pointer hover:text-indigo-600 select-none" onClick={() => toggleSort('completion')}>
                      <div className="flex items-center gap-1">Progress <SortIcon field="completion" /></div>
                    </th>
                    <th className="text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-3">On-Time</th>
                    <th className="text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-3 cursor-pointer hover:text-indigo-600 select-none" onClick={() => toggleSort('time')}>
                      <div className="flex items-center justify-center gap-1">Time <SortIcon field="time" /></div>
                    </th>
                    <th className="text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-3">Rating</th>
                    <th className="text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 px-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredEmployees.map(emp => {
                    const badge = getPerformanceBadge(emp.completionRate, emp.totalTasks > 0);
                    return (
                      <tr key={emp.userId} className="hover:bg-indigo-50/30 transition-colors group">
                        {/* Employee */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-[11px] shrink-0 shadow-sm overflow-hidden">
                              {emp.profilePhoto ? (
                                <img src={getProfilePhotoUrl(emp.profilePhoto)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                              ) : (
                                initials(emp.name)
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">{emp.name}</p>
                              <p className="text-[10px] text-gray-500 truncate">{emp.designation} · {emp.employeeId}</p>
                            </div>
                          </div>
                        </td>
                        {/* Department */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="text-xs text-gray-700 truncate max-w-[110px]">{emp.department}</span>
                          </div>
                        </td>
                        {/* Tasks Breakdown */}
                        <td className="py-3 px-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className="font-semibold text-gray-900">{emp.completedTasks}</span>
                              <span className="text-gray-400">/</span>
                              <span className="text-gray-600">{emp.totalTasks}</span>
                              {emp.overdueTasks > 0 && (
                                <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full font-medium">{emp.overdueTasks} overdue</span>
                              )}
                            </div>
                            {emp.totalTasks > 0 && (
                              <div className="flex gap-0.5 h-1.5 w-full max-w-[120px] rounded-full overflow-hidden bg-gray-100">
                                {emp.completedTasks > 0 && <div className="h-full bg-green-500 transition-all" style={{ width: `${(emp.completedTasks / emp.totalTasks) * 100}%` }} />}
                                {emp.inProgressTasks > 0 && <div className="h-full bg-blue-500 transition-all" style={{ width: `${(emp.inProgressTasks / emp.totalTasks) * 100}%` }} />}
                                {emp.pendingTasks > 0 && <div className="h-full bg-yellow-400 transition-all" style={{ width: `${(emp.pendingTasks / emp.totalTasks) * 100}%` }} />}
                                {emp.overdueTasks > 0 && <div className="h-full bg-red-500 transition-all" style={{ width: `${(emp.overdueTasks / emp.totalTasks) * 100}%` }} />}
                              </div>
                            )}
                          </div>
                        </td>
                        {/* Progress */}
                        <td className="py-3 px-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-gray-900">{emp.completionRate}%</span>
                              {emp.totalTasks > 0 && (emp.completionRate >= 60 ? <ArrowUpRight className="w-3.5 h-3.5 text-green-500" /> : <ArrowDownRight className="w-3.5 h-3.5 text-red-500" />)}
                            </div>
                            {emp.totalTasks > 0 && (
                              <div className="w-full max-w-[100px] bg-gray-100 rounded-full h-2 overflow-hidden">
                                <div className={`h-full rounded-full bg-gradient-to-r ${getProgressColor(emp.completionRate)} transition-all duration-700`} style={{ width: `${emp.completionRate}%` }} />
                              </div>
                            )}
                          </div>
                        </td>
                        {/* On-Time */}
                        <td className="py-3 px-3 text-center">
                          <span className={`text-xs font-semibold ${emp.onTimeRate >= 70 ? 'text-green-600' : emp.onTimeRate >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {emp.totalTasks > 0 ? `${emp.onTimeRate}%` : '—'}
                          </span>
                        </td>
                        {/* Time */}
                        <td className="py-3 px-3 text-center">
                          <span className="text-xs text-gray-700 font-medium">{formatTime(emp.totalTimeMinutes)}</span>
                        </td>
                        {/* Rating */}
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block text-[10px] sm:text-xs font-medium px-2 py-0.5 rounded-full ${badge.color}`}>{badge.label}</span>
                        </td>
                        {/* Action */}
                        <td className="py-3 px-3 text-center">
                          <button onClick={() => handleViewDetails(emp.userId)} disabled={loadingDetail} className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 group-hover:bg-indigo-100">
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── Card View ────────────────────────── */}
        {!isLoading && filteredEmployees.length > 0 && viewMode === 'cards' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredEmployees.map(emp => {
              const badge = getPerformanceBadge(emp.completionRate, emp.totalTasks > 0);
              return (
                <div key={emp.userId} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-4 group">
                  {/* Card Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm overflow-hidden">
                        {emp.profilePhoto ? (
                          <img src={getProfilePhotoUrl(emp.profilePhoto)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        ) : (
                          initials(emp.name)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{emp.name}</p>
                        <p className="text-[10px] text-gray-500 truncate">{emp.designation}</p>
                      </div>
                    </div>
                    <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full shrink-0 ${badge.color}`}>{badge.label}</span>
                  </div>

                  {/* Department */}
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                    <Building2 className="w-3 h-3" /> {emp.department}
                    {emp.projectsCount > 0 && <><span className="text-gray-300">·</span> <Briefcase className="w-3 h-3" /> {emp.projectsCount} projects</>}
                  </div>

                  {/* Progress Ring */}
                  <div className="flex items-center gap-4 mb-3">
                    <div className="relative w-16 h-16 shrink-0">
                      <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                        <path className="text-gray-100" d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
                        <path className={emp.completionRate >= 80 ? 'text-green-500' : emp.completionRate >= 60 ? 'text-blue-500' : emp.completionRate >= 40 ? 'text-yellow-500' : 'text-red-500'} d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={`${emp.completionRate}, 100`} strokeLinecap="round" />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xs font-bold text-gray-900">{emp.completionRate}%</span>
                      </div>
                    </div>
                    <div className="flex-1 space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-gray-500">Completed</span><span className="font-medium text-green-600">{emp.completedTasks}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">In Progress</span><span className="font-medium text-blue-600">{emp.inProgressTasks}</span></div>
                      <div className="flex justify-between"><span className="text-gray-500">Pending</span><span className="font-medium text-yellow-600">{emp.pendingTasks}</span></div>
                      {emp.overdueTasks > 0 && <div className="flex justify-between"><span className="text-gray-500">Overdue</span><span className="font-medium text-red-600">{emp.overdueTasks}</span></div>}
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <div className="bg-gray-50 rounded-lg px-2.5 py-2 text-center">
                      <p className="text-[10px] text-gray-500">On-Time</p>
                      <p className="text-sm font-bold text-gray-900">{emp.totalTasks > 0 ? `${emp.onTimeRate}%` : '—'}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg px-2.5 py-2 text-center">
                      <p className="text-[10px] text-gray-500">Time Logged</p>
                      <p className="text-sm font-bold text-gray-900">{formatTime(emp.totalTimeMinutes)}</p>
                    </div>
                  </div>

                  {/* View Button */}
                  <button onClick={() => handleViewDetails(emp.userId)} disabled={loadingDetail} className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-medium transition-colors disabled:opacity-50">
                    <Eye className="w-3.5 h-3.5" /> View Full Details
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ─── No filter results ────────────────── */}
        {!isLoading && employees.length > 0 && filteredEmployees.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 flex flex-col items-center justify-center gap-2 text-center">
            <Search className="w-10 h-10 text-gray-300" />
            <p className="text-sm text-gray-500">No employees match your filters</p>
            <button onClick={() => { setSearchTerm(''); setDepartmentFilter('all'); }} className="text-xs text-indigo-600 hover:underline">Clear filters</button>
          </div>
        )}
      </div>

      {/* ─── Detail Modal ───────────────────────── */}
      <Modal isOpen={showDetailModal} onClose={() => setShowDetailModal(false)} title="">
        {selectedEmployee && <EmployeeDetailView employee={selectedEmployee} formatTime={formatTime} onClose={() => setShowDetailModal(false)} />}
      </Modal>
    </DashboardLayout>
  );
};

// ── Employee Detail View Component ───────────────
const EmployeeDetailView: React.FC<{
  employee: EmployeeDetail;
  formatTime: (m: number) => string;
  onClose: () => void;
}> = ({ employee, formatTime, onClose }) => {
  const e = employee;
  const stats = e.task_stats || { total_tasks: 0, completed_tasks: 0, in_progress_tasks: 0, pending_tasks: 0, overdue_tasks: 0, total_time_minutes: 0, total_estimated_hours: 0 };
  const completionRate = parseInt(stats.total_tasks as any) > 0 ? Math.round(parseInt(stats.completed_tasks as any) * 100 / parseInt(stats.total_tasks as any)) : 0;
  const tasks = e.recent_tasks || [];
  const projects = e.projects || [];
  const timeLogs = e.daily_time_logs || [];

  const taskPieData = [
    { name: 'Completed', value: parseInt(stats.completed_tasks as any) || 0, color: '#10b981' },
    { name: 'In Progress', value: parseInt(stats.in_progress_tasks as any) || 0, color: '#3b82f6' },
    { name: 'Pending', value: parseInt(stats.pending_tasks as any) || 0, color: '#f59e0b' },
    { name: 'Overdue', value: parseInt(stats.overdue_tasks as any) || 0, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const timeLogData = timeLogs.map(l => ({
    date: new Date(l.log_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    hours: Math.round((parseInt(l.total_minutes as any) || 0) / 60 * 10) / 10,
  })).reverse();

  return (
    <div className="space-y-5 max-h-[80vh] overflow-y-auto pr-1">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-xl p-5 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shrink-0">
            {e.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-white truncate">{e.name}</h3>
            <p className="text-sm text-indigo-200">{e.designation} · {e.employee_id}</p>
            <p className="text-xs text-indigo-300 flex items-center gap-1 mt-0.5"><Building2 className="w-3 h-3" /> {e.department_name}</p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-3xl font-bold text-white">{e.performance_score ? Math.round(e.performance_score) : completionRate}<span className="text-lg text-indigo-300">%</span></div>
            <p className="text-[10px] text-indigo-300">Performance Score</p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Tasks', value: stats.total_tasks, icon: ListChecks, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Completed', value: stats.completed_tasks, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Overdue', value: stats.overdue_tasks, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Time Spent', value: formatTime(parseInt(stats.total_time_minutes as any) || 0), icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map((s, i) => (
          <div key={i} className={`${s.bg} rounded-lg p-3 text-center`}>
            <s.icon className={`w-4 h-4 ${s.color} mx-auto mb-1`} />
            <p className="text-lg font-bold text-gray-900">{s.value}</p>
            <p className="text-[10px] text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Task Breakdown */}
        {taskPieData.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5"><Target className="w-3.5 h-3.5 text-indigo-600" /> Task Breakdown</h4>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={taskPieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value" stroke="none">
                  {taskPieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <RechartsTooltip formatter={(val: any, name: any) => [`${val} tasks`, name]} />
                <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Daily Time Log */}
        {timeLogData.length > 0 && (
          <div className="bg-white border border-gray-100 rounded-lg p-4">
            <h4 className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5"><Timer className="w-3.5 h-3.5 text-indigo-600" /> Daily Work Hours (Last 7 days)</h4>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={timeLogData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 9 }} unit="h" />
                <RechartsTooltip formatter={(val: any) => [`${val} hours`, 'Work Time']} />
                <Bar dataKey="hours" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Projects */}
      {projects.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1.5"><Briefcase className="w-4 h-4 text-indigo-600" /> Projects ({projects.length})</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {projects.map(p => {
              const pctDone = parseInt(p.my_tasks as any) > 0 ? Math.round(parseInt(p.my_completed as any) * 100 / parseInt(p.my_tasks as any)) : 0;
              return (
                <div key={p.id} className="bg-gray-50 rounded-lg p-3 flex items-center gap-3">
                  <div className="w-9 h-9 bg-indigo-100 rounded-lg flex items-center justify-center shrink-0">
                    <Briefcase className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{p.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                        p.status === 'active' ? 'bg-green-100 text-green-700' :
                        p.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>{p.status}</span>
                      <span className="text-[10px] text-gray-500">{p.my_completed}/{p.my_tasks} tasks</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold text-gray-900">{pctDone}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Tasks */}
      {tasks.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1.5"><Activity className="w-4 h-4 text-indigo-600" /> Recent Tasks ({tasks.length})</h4>
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
            {tasks.map((task, idx) => (
              <div key={task.id || idx} className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      task.status === 'completed' ? 'bg-green-500' :
                      task.status === 'in_progress' ? 'bg-blue-500' :
                      task.status === 'overdue' ? 'bg-red-500' :
                      'bg-yellow-500'
                    }`} />
                    <p className="text-xs font-medium text-gray-900 truncate">{task.title}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-gray-500 pl-3.5">
                    {task.project_name && <span className="flex items-center gap-0.5"><Briefcase className="w-2.5 h-2.5" /> {task.project_name}</span>}
                    {task.due_date && <span className="flex items-center gap-0.5"><CalendarDays className="w-2.5 h-2.5" /> Due: {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
                    {parseInt(task.time_spent as any) > 0 && <span className="flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" /> {formatTime(parseInt(task.time_spent as any))}</span>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                    task.status === 'completed' ? 'bg-green-100 text-green-700' :
                    task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                    task.status === 'overdue' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>{task.status?.replace(/_/g, ' ')}</span>
                  {task.priority && (
                    <span className={`text-[9px] px-1 py-0.5 rounded ${
                      task.priority === 'urgent' ? 'bg-red-50 text-red-600' :
                      task.priority === 'high' ? 'bg-orange-50 text-orange-600' :
                      task.priority === 'medium' ? 'bg-yellow-50 text-yellow-600' :
                      'bg-gray-50 text-gray-500'
                    }`}>{task.priority}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No data at all */}
      {tasks.length === 0 && projects.length === 0 && (
        <div className="text-center py-8">
          <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-500">No task or project data available for this employee</p>
        </div>
      )}

      {/* Close */}
      <div className="flex justify-end pt-2 border-t border-gray-100">
        <Button variant="outline" onClick={onClose} className="text-sm px-4 py-2">Close</Button>
      </div>
    </div>
  );
};
