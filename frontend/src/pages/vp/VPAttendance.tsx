import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { DashboardLayout } from '../../components/layout';
import api from '../../services/api';
import { getProfilePhotoUrl } from '../../services/profileService';
import { attendanceSocketService } from '../../services/attendanceSocketService';
import type { AttendanceUpdatePayload } from '../../services/attendanceSocketService';
import { EmployeeAttendanceCalendarModal } from '../../components/shared/EmployeeAttendanceCalendarModal';
import { 
  Clock,
  Search,
  RefreshCw,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Users,
  Building2,
  Sun,
  Coffee,
  Home,
  AlertCircle,
  Filter,
  Activity,
  Target,
  Timer,
  LayoutGrid,
  LayoutList,
  Briefcase
} from 'lucide-react';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department_name: string | null;
  designation: string | null;
  role: string;
  punch_in: string | null;
  punch_out: string | null;
  status: string | null;
  working_hours: number | null;
  joined_date: string;
  is_online: number | null;
  last_seen: string | null;
  notes?: string | null;
}

interface AttendanceSummary {
  total: number;
  present: number;
  half_day: number;
  absent: number;
  wfh: number;
  leave: number;
  late: number;
  not_punched: number;
}

export const VPAttendance: React.FC<{ role?: string }> = ({ role = 'vp' }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [wsFailed, setWsFailed] = useState(false);
  const [calendarEmployee, setCalendarEmployee] = useState<Employee | null>(null);

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  // Tracks which dates have already had auto punch-out triggered this session
  const autoRunDatesRef = useRef<Set<string>>(new Set());

  // Initial fetch whenever date changes
  useEffect(() => {
    fetchAttendanceData();
  }, [selectedDate]);

  // Trigger auto punch-out for any selected date where 18:30 has already passed
  useEffect(() => {
    if (autoRunDatesRef.current.has(selectedDate)) return;
    const now = new Date();
    const istMs = now.getTime() + (now.getTimezoneOffset() + 330) * 60000;
    const ist = new Date(istMs);
    const todayIST = ist.toISOString().split('T')[0];
    const isPastDate = selectedDate < todayIST;
    const isTodayAfterCutoff =
      selectedDate === todayIST &&
      (ist.getHours() > 18 || (ist.getHours() === 18 && ist.getMinutes() >= 30));
    if (isPastDate || isTodayAfterCutoff) {
      autoRunDatesRef.current.add(selectedDate);
      api.post('/attendance/trigger-auto-punch-out', { date: selectedDate })
        .then(() => fetchAttendanceData())
        .catch(() => {});
    }
  }, [selectedDate]);

  // WebSocket for real-time updates (today only)
  useEffect(() => {
    if (!isToday) {
      attendanceSocketService.disconnect();
      setWsConnected(false);
      setWsFailed(false);
      return;
    }

    const token = localStorage.getItem('auth_token');
    if (!token) return;

    setWsFailed(false);
    attendanceSocketService.connect(token);

    // Listen to connection status via event callbacks — no polling
    const unsubStatus = attendanceSocketService.onStatusChange((connected) => {
      setWsConnected(connected);
      if (!connected && attendanceSocketService.hasFailed) {
        setWsFailed(true);
      }
    });

    // Sync initial state — connect() may have resolved synchronously (e.g., dev mode)
    if (attendanceSocketService.hasFailed) {
      setWsFailed(true);
    } else if (attendanceSocketService.isConnected) {
      setWsConnected(true);
    }

    const unsubData = attendanceSocketService.onUpdate((update: AttendanceUpdatePayload) => {
      setLastUpdated(new Date());
      setEmployees(prev => {
        const idx = prev.findIndex(e => e.id === update.user_id);
        if (idx === -1) return prev;
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          punch_in: update.punch_in,
          punch_out: update.punch_out,
          status: update.status,
          working_hours: update.working_hours,
        };
        return next;
      });
    });

    return () => {
      unsubStatus();
      unsubData();
      attendanceSocketService.disconnect();
      setWsConnected(false);
    };
  }, [selectedDate]);

  const fetchAttendanceData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [attendanceRes, deptRes] = await Promise.all([
        api.get('/attendance/all-employees', { 
          params: { date: selectedDate } 
        }),
        api.get('/departments')
      ]);

      const attData = attendanceRes.data?.data;
      if (attData) {
        setEmployees(attData.employees || []);
        setSummary(attData.summary || null);
      } else {
        setEmployees([]);
        setSummary(null);
      }

      const deptData = deptRes.data?.data || deptRes.data || [];
      setDepartments(Array.isArray(deptData) ? deptData : []);
      setLastUpdated(new Date());

    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to fetch attendance data';
      setError(msg);
      setEmployees([]);
      setSummary(null);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  const navigateDate = (direction: 'prev' | 'next') => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + (direction === 'next' ? 1 : -1));
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const fullName = `${emp.first_name} ${emp.last_name}`.toLowerCase();
      const matchesSearch = 
        fullName.includes(searchQuery.toLowerCase()) ||
        emp.employee_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesDepartment = selectedDepartment === 'all' || 
        emp.department_name === selectedDepartment;
      
      let matchesStatus = selectedStatus === 'all';
      if (selectedStatus === 'present') matchesStatus = !!(emp.punch_in && (emp.status === 'present' || emp.status === 'half_day'));
      if (selectedStatus === 'absent') matchesStatus = !emp.punch_in || emp.status === 'absent';
      if (selectedStatus === 'leave') matchesStatus = emp.status === 'leave';
      if (selectedStatus === 'half_day') matchesStatus = emp.status === 'half_day';
      if (selectedStatus === 'not_punched') matchesStatus = !emp.punch_in;
      
      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }, [employees, searchQuery, selectedDepartment, selectedStatus]);

  const getStatusInfo = (emp: Employee) => {
    if (!emp.punch_in) {
      return { 
        color: 'bg-slate-100 text-slate-600 border-slate-200', 
        bgGradient: 'from-slate-50 to-slate-100',
        label: 'Not Punched', 
        icon: <Clock className="w-3.5 h-3.5" />
      };
    }
    
    const statusConfig: Record<string, any> = {
      present: { 
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200', 
        bgGradient: 'from-emerald-50 to-emerald-100',
        label: 'Present', 
        icon: <UserCheck className="w-3.5 h-3.5" />
      },
      half_day: { 
        color: 'bg-amber-50 text-amber-700 border-amber-200', 
        bgGradient: 'from-amber-50 to-amber-100',
        label: 'Half Day', 
        icon: <Sun className="w-3.5 h-3.5" />
      },
      absent: { 
        color: 'bg-red-50 text-red-700 border-red-200', 
        bgGradient: 'from-red-50 to-red-100',
        label: 'Absent', 
        icon: <UserX className="w-3.5 h-3.5" />
      },
      leave: { 
        color: 'bg-orange-50 text-orange-700 border-orange-200', 
        bgGradient: 'from-orange-50 to-orange-100',
        label: 'On Leave', 
        icon: <Coffee className="w-3.5 h-3.5" />
      },
      wfh: { 
        color: 'bg-blue-50 text-blue-700 border-blue-200', 
        bgGradient: 'from-blue-50 to-blue-100',
        label: 'WFH', 
        icon: <Home className="w-3.5 h-3.5" />
      }
    };

    return statusConfig[emp.status || 'absent'] || statusConfig.absent;
  };

  const formatTime = (time: string | null) => {
    if (!time) return '--:--';
    try {
      // Handle both TIME (HH:MM:SS) and DATETIME (YYYY-MM-DD HH:MM:SS) formats
      let timeStr: string;
      if (time.includes('T')) {
        timeStr = time.split('T')[1];
      } else if (time.includes(' ') && time.length > 8) {
        // MySQL DATETIME: '2025-04-13 18:30:00' → take after the space
        timeStr = time.split(' ')[1];
      } else {
        timeStr = time;
      }
      return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
    } catch {
      return time;
    }
  };

  const getPunchOutDisplay = (emp: Employee): { time: string; isAuto: boolean } => {
    if (!emp.punch_out) return { time: '--:--', isAuto: false };
    const isAuto = typeof emp.notes === 'string' && emp.notes.includes('[Auto punch-out at 6:30 PM]');
    return { time: formatTime(emp.punch_out), isAuto };
  };

  const formatWorkingHours = (hours: number | null) => {
    if (!hours) return '--';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) return 'Today';
    if (dateStr === yesterday.toISOString().split('T')[0]) return 'Yesterday';
    
    return date.toLocaleDateString('en-IN', { 
      weekday: 'short',
      day: 'numeric', 
      month: 'short'
    });
  };

  const attendanceRate = summary ? Math.round(((summary.present + summary.half_day) / Math.max(summary.total, 1)) * 100) : 0;

  // Static Tailwind class map — dynamic interpolation is purged at build time
  const statColors: Record<string, { label: string; value: string; bg: string; icon: string }> = {
    slate:   { label: 'text-slate-600',   value: 'text-slate-800',   bg: 'bg-slate-100',   icon: 'text-slate-500'   },
    emerald: { label: 'text-emerald-600', value: 'text-emerald-700', bg: 'bg-emerald-100', icon: 'text-emerald-600' },
    amber:   { label: 'text-amber-600',   value: 'text-amber-700',   bg: 'bg-amber-100',   icon: 'text-amber-600'   },
    red:     { label: 'text-red-600',     value: 'text-red-700',     bg: 'bg-red-100',     icon: 'text-red-600'     },
    orange:  { label: 'text-orange-600',  value: 'text-orange-700',  bg: 'bg-orange-100',  icon: 'text-orange-600'  },
    blue:    { label: 'text-blue-600',    value: 'text-blue-700',    bg: 'bg-blue-100',    icon: 'text-blue-600'    },
  };

  // Stats data for rendering
  const statsData = [
    { key: 'total', label: 'Total', value: summary?.total || 0, color: 'slate', icon: Users, subLabel: 'Employees' },
    { key: 'present', label: 'Present', value: summary?.present || 0, color: 'emerald', icon: UserCheck, subLabel: 'On time', trend: 'up' },
    { key: 'half_day', label: 'Half Day', value: summary?.half_day || 0, color: 'amber', icon: Sun, subLabel: 'Partial' },
    { key: 'not_punched', label: 'Not Punched', value: summary?.not_punched || 0, color: 'red', icon: UserX, subLabel: 'Missing' },
    { key: 'leave', label: 'On Leave', value: summary?.leave || 0, color: 'orange', icon: Coffee, subLabel: 'Approved' },
    { key: 'wfh', label: 'WFH', value: summary?.wfh || 0, color: 'blue', icon: Home, subLabel: 'Remote' },
  ];

  return (
    <DashboardLayout role={role as any} title="Attendance Overview">
      <div className="flex flex-col gap-4 md:gap-6 lg:gap-8">
        
        {/* Header with Date Navigation */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-6 lg:p-8 shadow-2xl border border-slate-700/50">
          {/* Decorative blobs */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-56 h-56 bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-start gap-5 lg:gap-6">

            {/* Left: Title + Subtitle + Pills */}
            <div className="flex-1 min-w-0">

              {/* Row: Icon + Title block */}
              <div className="flex items-start gap-3 mb-4">
                <div className="shrink-0 p-2.5 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl shadow-lg shadow-indigo-500/30 mt-0.5">
                  <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>
                <div className="min-w-0">
                  {/* Title + optional LIVE badge on same line */}
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight leading-tight">
                      Attendance Dashboard
                    </h1>
                    {isToday && !wsFailed && (
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                        wsConnected
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          wsConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'
                        }`} />
                        {wsConnected ? 'LIVE' : 'Connecting...'}
                      </span>
                    )}
                  </div>
                  {/* Subtitle directly below title — no hardcoded indent */}
                  <p className="text-slate-400 text-xs sm:text-sm mt-1">
                    {isToday
                      ? (wsConnected ? 'Real-time updates via WebSocket' : 'Live attendance tracking')
                      : 'Historical attendance data'}
                  </p>
                </div>
              </div>

              {/* Quick Stats Pills */}
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                  <span className="w-2 h-2 bg-emerald-400 rounded-full shrink-0 animate-pulse" />
                  <span className="text-white text-xs font-semibold whitespace-nowrap">{summary?.present || 0} Present</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                  <span className="w-2 h-2 bg-red-400 rounded-full shrink-0" />
                  <span className="text-white text-xs font-semibold whitespace-nowrap">{summary?.not_punched || 0} Not Punched</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                  <Target className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="text-white text-xs font-semibold whitespace-nowrap">{attendanceRate}% Rate</span>
                </div>
                {lastUpdated && (
                  <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                    <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="text-slate-300 text-xs whitespace-nowrap">
                      {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Date Navigator */}
            <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-xl rounded-xl p-1.5 border border-white/10 shadow-xl self-start shrink-0">
              <button
                onClick={() => navigateDate('prev')}
                className="p-2 hover:bg-white/10 rounded-lg transition-all duration-200 active:scale-95 group"
              >
                <ChevronLeft className="w-5 h-5 text-slate-300 group-hover:text-white transition-colors" />
              </button>

              <div className="flex items-center gap-2.5 px-2">
                <div className="shrink-0 p-2 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-500/30">
                  <Calendar className="w-4 h-4 text-white" />
                </div>
                <div className="text-center min-w-[88px]">
                  <p className="text-sm font-bold text-white whitespace-nowrap">{formatDate(selectedDate)}</p>
                  <input
                    type="date"
                    value={selectedDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="text-[11px] text-slate-400 bg-transparent border-0 focus:ring-0 cursor-pointer p-0 w-full text-center hover:text-slate-300 transition-colors"
                  />
                </div>
              </div>

              <button
                onClick={() => navigateDate('next')}
                disabled={selectedDate >= new Date().toISOString().split('T')[0]}
                className="p-2 hover:bg-white/10 rounded-lg transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 group"
              >
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-white transition-colors" />
              </button>
            </div>
          </div>
        </div>

        {/* Detailed Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {statsData.map((stat) => {
            const Icon = stat.icon;
            const cls = statColors[stat.color] ?? statColors.slate;
            return (
              <div
                key={stat.key}
                className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-200 p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wider truncate ${cls.label}`}>{stat.label}</p>
                    <p className={`text-2xl sm:text-3xl font-bold mt-1 sm:mt-2 ${cls.value}`}>{stat.value}</p>
                    <p className="text-xs text-gray-500 mt-1 hidden sm:block">{stat.subLabel}</p>
                  </div>
                  <div className={`p-2.5 sm:p-3 rounded-xl shrink-0 ${cls.bg}`}>
                    <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${cls.icon}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, ID, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 sm:pl-12 pr-4 py-2.5 sm:py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-gray-50/50 hover:bg-white focus:bg-white"
              />
            </div>
            
            {/* Filter Row */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="relative flex-1 min-w-[120px] sm:min-w-[160px] sm:flex-none">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full appearance-none pl-9 sm:pl-10 pr-8 sm:pr-10 py-2.5 sm:py-3 border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 hover:bg-white focus:bg-white transition-all cursor-pointer"
                >
                  <option value="all">All Depts</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.name}>{dept.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              
              <div className="relative flex-1 min-w-[100px] sm:min-w-[140px] sm:flex-none">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full appearance-none pl-9 sm:pl-10 pr-8 sm:pr-10 py-2.5 sm:py-3 border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 hover:bg-white focus:bg-white transition-all cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="present">Present</option>
                  <option value="half_day">Half Day</option>
                  <option value="not_punched">Not Punched</option>
                  <option value="leave">On Leave</option>
                </select>
                <ChevronDown className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>

              {/* View Mode Toggle - Desktop Only */}
              <div className="hidden md:flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-2 rounded-md transition-all ${viewMode === 'table' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <LayoutList className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('cards')}
                  className={`p-2 rounded-md transition-all ${viewMode === 'cards' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={fetchAttendanceData}
                disabled={isLoading}
                className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:from-indigo-400 disabled:to-purple-400 text-white rounded-xl text-xs sm:text-sm font-medium transition-all hover:shadow-lg hover:shadow-indigo-200 active:scale-[0.98] disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{isLoading ? 'Refreshing…' : 'Refresh'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 rounded-xl border border-red-200 shadow-sm p-4 sm:p-6">
            <div className="flex items-center gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="font-medium text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Attendance Data */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
          {/* Header */}
          <div className="px-4 sm:px-5 lg:px-6 py-3 sm:py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg">
                  <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Employee Attendance</h3>
                  <p className="text-xs text-gray-500">
                    {filteredEmployees.length} of {employees.length} employees
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20">
              <div className="relative">
                <div className="w-14 h-14 sm:w-16 sm:h-16 border-4 border-indigo-100 rounded-full"></div>
                <div className="w-14 h-14 sm:w-16 sm:h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0 left-0"></div>
              </div>
              <p className="text-sm text-gray-500 mt-4">Loading attendance data...</p>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20 text-center px-4">
              <div className="p-4 bg-gray-100 rounded-2xl mb-4">
                <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-gray-700">No Records Found</h3>
              <p className="text-sm text-gray-500 mt-1 max-w-sm">
                {searchQuery || selectedDepartment !== 'all' || selectedStatus !== 'all' 
                  ? 'Try adjusting your filters'
                  : 'No attendance data for this date'}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden p-3 sm:p-4 space-y-3">
                {filteredEmployees.map((emp) => {
                  const statusInfo = getStatusInfo(emp);
                  return (
                    <div 
                      key={emp.id} 
                      onClick={() => setCalendarEmployee(emp)}
                      className={`p-4 rounded-xl border border-gray-100 bg-gradient-to-br ${statusInfo.bgGradient} hover:shadow-md transition-all cursor-pointer active:scale-[0.99]`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0 overflow-hidden">
                            {(emp as any).profile_photo ? (
                              <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                            ) : (
                              <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 truncate text-sm">{emp.first_name} {emp.last_name}</p>
                            <p className="text-xs text-gray-500">{emp.employee_id}</p>
                          </div>
                        </div>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${statusInfo.color}`}>
                          {statusInfo.icon}
                          {statusInfo.label}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                        <Building2 className="w-3.5 h-3.5" />
                        <span className="truncate">{emp.department_name || 'Unassigned'}</span>
                        {emp.designation && (
                          <>
                            <span className="text-gray-300">•</span>
                            <Briefcase className="w-3.5 h-3.5" />
                            <span className="truncate">{emp.designation}</span>
                          </>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-200/50">
                        <div className="text-center">
                          <p className="text-[10px] text-gray-400 uppercase mb-0.5">In</p>
                          <p className={`text-sm font-semibold ${emp.punch_in ? 'text-emerald-600' : 'text-gray-400'}`}>
                            {formatTime(emp.punch_in)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] text-gray-400 uppercase mb-0.5">Out</p>
                          {(() => {
                            const { time, isAuto } = getPunchOutDisplay(emp);
                            return (
                              <div>
                                <p className={`text-sm font-semibold ${
                                  emp.punch_out ? 'text-red-500' :
                                  isAuto ? 'text-orange-400' : 'text-gray-400'
                                }`}>{time}</p>
                                {isAuto && <p className="text-[9px] text-orange-400 leading-tight">Auto</p>}
                              </div>
                            );
                          })()}
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] text-gray-400 uppercase mb-0.5">Hours</p>
                          <p className={`text-sm font-semibold ${
                            emp.working_hours && emp.working_hours >= 8 ? 'text-emerald-600' : 
                            emp.working_hours && emp.working_hours >= 4 ? 'text-amber-600' : 'text-gray-400'
                          }`}>
                            {formatWorkingHours(emp.working_hours)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table/Card View */}
              <div className="hidden md:block">
                {viewMode === 'table' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50/80">
                        <tr>
                          <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">Employee</th>
                          <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">Department</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">Punch In</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">Punch Out</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">Hours</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">Status</th>
                          <th className="text-center text-xs font-semibold text-gray-500 uppercase tracking-wider py-4 px-5">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" /> Calendar
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {filteredEmployees.map((emp) => {
                          const statusInfo = getStatusInfo(emp);
                          return (
                            <tr 
                              key={emp.id} 
                              onClick={() => setCalendarEmployee(emp)}
                              className="hover:bg-gradient-to-r hover:from-indigo-50/40 hover:to-transparent transition-colors cursor-pointer"
                            >
                              <td className="py-4 px-5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0 overflow-hidden">
                                    {(emp as any).profile_photo ? (
                                      <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                                    ) : (
                                      <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-gray-900 truncate">{emp.first_name} {emp.last_name}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-xs text-gray-500">{emp.employee_id}</span>
                                      {emp.designation && (
                                        <>
                                          <span className="text-gray-300">•</span>
                                          <span className="text-xs text-gray-400 truncate max-w-[100px]">{emp.designation}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-5">
                                <div className="flex items-center gap-2">
                                  <Building2 className="w-4 h-4 text-gray-400 shrink-0" />
                                  <span className="text-sm text-gray-700 truncate max-w-[150px]">{emp.department_name || 'Unassigned'}</span>
                                </div>
                              </td>
                              <td className="py-4 px-5 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <Timer className="w-4 h-4 text-emerald-500" />
                                  <span className={`text-sm font-medium ${emp.punch_in ? 'text-gray-800' : 'text-gray-400'}`}>
                                    {formatTime(emp.punch_in)}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-5 text-center">
                                <div className="flex flex-col items-center justify-center gap-0.5">
                                  <div className="flex items-center gap-2">
                                    <Timer className="w-4 h-4 text-red-400" />
                                    {(() => {
                                      const { time, isAuto } = getPunchOutDisplay(emp);
                                      return (
                                        <span className={`text-sm font-medium ${
                                          emp.punch_out ? 'text-gray-800' :
                                          isAuto ? 'text-orange-500' : 'text-gray-400'
                                        }`}>{time}</span>
                                      );
                                    })()}
                                  </div>
                                  {getPunchOutDisplay(emp).isAuto && (
                                    <span className="text-[10px] text-orange-400 font-medium">Auto</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-4 px-5 text-center">
                                <span className={`text-sm font-semibold ${
                                  emp.working_hours && emp.working_hours >= 8 ? 'text-emerald-600' : 
                                  emp.working_hours && emp.working_hours >= 4 ? 'text-amber-600' : 'text-gray-400'
                                }`}>
                                  {formatWorkingHours(emp.working_hours)}
                                </span>
                              </td>
                              <td className="py-4 px-5 text-center">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${statusInfo.color}`}>
                                  {statusInfo.icon}
                                  {statusInfo.label}
                                </span>
                              </td>
                              <td className="py-4 px-5 text-center">
                                <button
                                  onClick={e => { e.stopPropagation(); setCalendarEmployee(emp); }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-100 transition-colors"
                                >
                                  <Calendar className="w-3.5 h-3.5" />
                                  View
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredEmployees.map((emp) => {
                      const statusInfo = getStatusInfo(emp);
                      return (
                        <div 
                          key={emp.id} 
                          onClick={() => setCalendarEmployee(emp)}
                          className={`p-4 rounded-xl border border-gray-100 bg-gradient-to-br ${statusInfo.bgGradient} hover:shadow-lg transition-all duration-200 cursor-pointer active:scale-[0.99]`}
                        >
                          <div className="flex items-start gap-3 mb-3">
                            <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0 overflow-hidden">
                              {(emp as any).profile_photo ? (
                                <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                              ) : (
                                <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-gray-900 truncate">{emp.first_name} {emp.last_name}</p>
                              <p className="text-xs text-gray-500">{emp.employee_id}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
                            <Building2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{emp.department_name || 'Unassigned'}</span>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-200/50 mb-3">
                            <div className="text-center">
                              <p className="text-[10px] text-gray-400 uppercase">In</p>
                              <p className={`text-xs font-semibold ${emp.punch_in ? 'text-emerald-600' : 'text-gray-400'}`}>
                                {formatTime(emp.punch_in)}
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-[10px] text-gray-400 uppercase">Out</p>
                              {(() => {
                                const { time, isAuto } = getPunchOutDisplay(emp);
                                return (
                                  <div>
                                    <p className={`text-xs font-semibold ${
                                      emp.punch_out ? 'text-red-500' :
                                      isAuto ? 'text-orange-400' : 'text-gray-400'
                                    }`}>{time}</p>
                                    {isAuto && <p className="text-[9px] text-orange-400 leading-tight">Auto</p>}
                                  </div>
                                );
                              })()}
                            </div>
                            <div className="text-center">
                              <p className="text-[10px] text-gray-400 uppercase">Hours</p>
                              <p className={`text-xs font-semibold ${
                                emp.working_hours && emp.working_hours >= 8 ? 'text-emerald-600' : 
                                emp.working_hours && emp.working_hours >= 4 ? 'text-amber-600' : 'text-gray-400'
                              }`}>
                                {formatWorkingHours(emp.working_hours)}
                              </p>
                            </div>
                          </div>

                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border w-full justify-center ${statusInfo.color}`}>
                            {statusInfo.icon}
                            {statusInfo.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!isLoading && filteredEmployees.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-gray-500 bg-gradient-to-r from-gray-50 to-white rounded-xl px-4 sm:px-5 py-3 border border-gray-100">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              <span>Updated: {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                Present: {summary?.present || 0}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
                Half: {summary?.half_day || 0}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                Not Punched: {summary?.not_punched || 0}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Employee Attendance Calendar Modal */}
      {calendarEmployee && (
        <EmployeeAttendanceCalendarModal
          employee={calendarEmployee}
          onClose={() => setCalendarEmployee(null)}
        />
      )}
    </DashboardLayout>
  );
};
