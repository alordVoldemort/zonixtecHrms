import { useState, useEffect, useRef } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { attendanceService, type AttendanceOverview, type EmployeeAttendance } from '../services';
import api from '../../../services/api';
import { getProfilePhotoUrl } from '../services/profileService';
import { EmployeeAttendanceCalendarModal } from "../../../components/shared/EmployeeAttendanceCalendarModal";
import { 
  Clock, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Calendar,
  RefreshCw,
  Search,
  Download,
  TrendingUp,
  UserCheck,
  UserX,
  Coffee,
  AlertCircle
} from 'lucide-react';
import type { AttendanceStatus } from '../../../types';

type ViewType = 'overview' | 'all-employees';

export const HRAttendance: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewType>('overview');
  const [overview, setOverview] = useState<AttendanceOverview | null>(null);
  const [allEmployees, setAllEmployees] = useState<EmployeeAttendance[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('');
  const [calendarEmployee, setCalendarEmployee] = useState<EmployeeAttendance | null>(null);
  // Tracks which dates have already had auto punch-out triggered this session
  const autoRunDatesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (activeView === 'overview') {
      fetchOverview();
    } else {
      fetchAllEmployees();
    }
  }, [activeView, selectedDate, statusFilter]);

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
        .then(() => {
          fetchOverview();
          fetchAllEmployees();
        })
        .catch(() => {});
    }
  }, [selectedDate]);

  const fetchOverview = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [overviewRes, employeesRes] = await Promise.all([
        attendanceService.getOverview(selectedDate),
        attendanceService.getAllEmployeesAttendance({ date: selectedDate })
      ]);

      if (overviewRes.success && overviewRes.data) {
        setOverview(overviewRes.data);
      }

      if (employeesRes.success && employeesRes.data?.employees) {
        setAllEmployees(employeesRes.data.employees);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to fetch attendance data');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllEmployees = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await attendanceService.getAllEmployeesAttendance({
        date: selectedDate,
        status: statusFilter || undefined,
        search: searchQuery || undefined
      });

      if (response.success && response.data?.employees) {
        setAllEmployees(response.data.employees);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to fetch employees attendance');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: AttendanceStatus | null) => {
    if (!status) {
      return <Badge variant="danger">Not Punched</Badge>;
    }
    const variants: Record<AttendanceStatus, { variant: 'success' | 'warning' | 'info' | 'purple' | 'danger'; label: string }> = {
      present: { variant: 'success', label: 'Present' },
      half_day: { variant: 'warning', label: 'Half Day' },
      wfh: { variant: 'info', label: 'WFH' },
      holiday: { variant: 'purple', label: 'Holiday' },
      absent: { variant: 'danger', label: 'Absent' },
      leave: { variant: 'info', label: 'Leave' },
    };
    const config = variants[status] || { variant: 'info', label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const filteredEmployees = allEmployees.filter(emp => 
    `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.employee_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Convert "HH:MM" or "HH:MM:SS" or "YYYY-MM-DD HH:MM:SS" → "h:MM AM/PM"
  const formatTime12 = (val: string | null | undefined): string => {
    if (!val) return '-';
    // Extract the time portion (supports both "HH:MM:SS" and "YYYY-MM-DD HH:MM:SS")
    const timePart = val.includes(' ') ? val.split(' ')[1] : val;
    const [hStr, mStr] = timePart.split(':');
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (isNaN(h) || isNaN(m)) return val;
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
  };

  const getPunchOutDisplay = (emp: EmployeeAttendance): { time: string; isAuto: boolean } => {
    if (!emp.punch_out) return { time: '-', isAuto: false };
    const isAuto = typeof emp.notes === 'string' && emp.notes.includes('[Auto punch-out at 6:30 PM]');
    return { time: formatTime12(emp.punch_out), isAuto };
  };

  if (isLoading && !overview && allEmployees.length === 0) {
    return (
      <DashboardLayout role="hr_admin" title="Attendance Management">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading attendance data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="Attendance Management">
      <div className="flex flex-col gap-4 sm:gap-5 lg:gap-6">
        {/* Error Message */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-red-700 font-medium">Error</p>
              <p className="text-sm text-red-600">{error}</p>
            </div>
            <button
              onClick={() => activeView === 'overview' ? fetchOverview() : fetchAllEmployees()}
              className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >
              Retry
            </button>
          </div>
        )}

        {/* Page Header */}
        <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-4 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">Attendance Management</h1>
                <p className="mt-1 text-sm sm:text-base text-emerald-100">Track employee attendance across the organization</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/30"
                />
              </div>
            </div>
          </div>
        </div>

        {/* View Tabs */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-2">
          <div className="flex gap-2 flex-wrap">
            {([
              { id: 'overview', label: 'Overview', icon: TrendingUp },
              { id: 'all-employees', label: 'All Employees', icon: Users },
            ] as const).map((view) => (
              <button
                key={view.id}
                onClick={() => setActiveView(view.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeView === view.id
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <view.icon className="w-4 h-4" />
                {view.label}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Tab */}
        {activeView === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Total Employees</p>
                    <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{overview?.total_employees || 0}</p>
                    <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-blue-600">
                      <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Active</span>
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                    <Users className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Present Today</p>
                    <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{overview?.present_today || 0}</p>
                    <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-green-600">
                      <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Checked in</span>
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                    <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">On Leave</p>
                    <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{overview?.on_leave_today || 0}</p>
                    <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-amber-600">
                      <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Approved</span>
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                    <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600" />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">Absent / Not Marked</p>
                    <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{overview?.absent_today || 0}</p>
                    <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-red-600">
                      <UserX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Missing</span>
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 bg-red-50 rounded-xl group-hover:bg-red-100 transition-colors">
                    <XCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-50 rounded-lg">
                    <Coffee className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-purple-600">{overview?.wfh_today || 0}</p>
                    <p className="text-xs text-gray-500">Work From Home</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-50 rounded-lg">
                    <Clock className="w-4 h-4 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-orange-600">{overview?.late_today || 0}</p>
                    <p className="text-xs text-gray-500">Late Arrivals</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-50 rounded-lg">
                    <Clock className="w-4 h-4 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-yellow-600">{overview?.half_day_today || 0}</p>
                    <p className="text-xs text-gray-500">Half Day</p>
                  </div>
                </div>
              </div>
              <div className="group relative overflow-hidden bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-16 w-16 rounded-full bg-emerald-50 group-hover:bg-emerald-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">Today's Attendance Rate</p>
                    <p className="mt-1.5 text-2xl font-bold text-emerald-600">
                      {overview?.attendance_rate?.toFixed(1) ?? '0.0'}%
                    </p>
                    <p className="mt-1 text-[10px] text-gray-400">(Present + Half‑Day×0.5) ÷ Total Marked</p>
                  </div>
                  <div className="p-2 bg-emerald-50 rounded-xl group-hover:bg-emerald-100 transition-colors">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Today's Employee List */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <h2 className="font-semibold text-gray-900">Today's Attendance ({selectedDate})</h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search employees..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-full sm:w-auto"
                    />
                  </div>
                </div>
              </div>
              {filteredEmployees.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Employees Found</h3>
                  <p className="text-gray-500">No attendance records found for the selected date</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                        <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                        <th className="px-3 sm:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Punch In</th>
                        <th className="hidden sm:table-cell px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Punch Out</th>
                        <th className="hidden md:table-cell px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
                        <th className="px-3 sm:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filteredEmployees.slice(0, 15).map((emp) => (
                        <tr key={emp.id} onClick={() => setCalendarEmployee(emp)} className="hover:bg-gray-50 transition-colors cursor-pointer">
                          <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                                {(emp as any).profile_photo ? (
                                  <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                                ) : (
                                  <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                                )}
                              </div>
                              <div className="ml-3 min-w-0">
                                <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{emp.first_name} {emp.last_name}</p>
                                <p className="text-[10px] sm:text-xs text-gray-500 truncate">{emp.employee_id}</p>
                                <p className="text-[10px] text-gray-500 sm:hidden mt-0.5 truncate">{emp.department_name || 'N/A'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap">
                            <p className="text-sm text-gray-900">{emp.department_name || 'N/A'}</p>
                            <p className="text-xs text-gray-500">{emp.designation || ''}</p>
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-center text-xs sm:text-sm text-gray-900">
                            {formatTime12(emp.punch_in)}
                          </td>
                          <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {(() => { const po = getPunchOutDisplay(emp); return po.time === '-' ? <span className="text-gray-400">-</span> : <span className={po.isAuto ? 'text-orange-500 font-medium' : ''}>{po.time}{po.isAuto && <span className="ml-1 text-[10px] bg-orange-100 text-orange-600 px-1 py-0.5 rounded font-medium">Auto</span>}</span>; })()}
                          </td>
                          <td className="hidden md:table-cell px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {emp.working_hours ? `${Number(emp.working_hours).toFixed(2)} hrs` : '-'}
                          </td>
                          <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-center">
                            {getStatusBadge(emp.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredEmployees.length > 15 && (
                    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
                      <button 
                        onClick={() => setActiveView('all-employees')}
                        className="text-emerald-600 hover:text-emerald-700 font-medium text-sm"
                      >
                        View all {filteredEmployees.length} employees →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* All Employees Tab */}
        {activeView === 'all-employees' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <h2 className="font-semibold text-gray-900">All Employees Attendance</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Total: {filteredEmployees.length} employees for {new Date(selectedDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="">All Status</option>
                    <option value="present">Present</option>
                    <option value="half_day">Half Day</option>
                    <option value="wfh">WFH</option>
                    <option value="leave">On Leave</option>
                    <option value="absent">Absent</option>
                    <option value="not_punched">Not Punched</option>
                  </select>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search name, ID, email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-full sm:w-64"
                    />
                  </div>
                  <button className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium">
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="p-12 text-center">
                <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin mx-auto mb-4" />
                <p className="text-gray-500">Loading employees...</p>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="p-12 text-center">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Employees Found</h3>
                <p className="text-gray-500">No employees match your search criteria</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px]">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Emp ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Designation</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Punch In</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Punch Out</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredEmployees.map((emp) => (
                      <tr key={emp.id} onClick={() => setCalendarEmployee(emp)} className="hover:bg-gray-50 transition-colors cursor-pointer">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold text-sm overflow-hidden">
                              {(emp as any).profile_photo ? (
                                <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                              ) : (
                                <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                              )}
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium text-gray-900">{emp.first_name} {emp.last_name}</p>
                              <p className="text-xs text-gray-500">{emp.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className="text-sm font-medium text-gray-900">{emp.employee_id || 'N/A'}</span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900">{emp.department_name || 'N/A'}</p>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900">{emp.designation || 'N/A'}</p>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            emp.role === 'super_admin' ? 'bg-red-100 text-red-800' :
                            emp.role === 'hr_admin' ? 'bg-purple-100 text-purple-800' :
                            emp.role === 'manager' ? 'bg-blue-100 text-blue-800' :
                            emp.role === 'team_lead' ? 'bg-cyan-100 text-cyan-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {emp.role?.replace('_', ' ').toUpperCase() || 'EMPLOYEE'}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                          {emp.punch_in ? (
                            <span className="text-green-600 font-medium">{formatTime12(emp.punch_in)}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                          {(() => {
                            const po = getPunchOutDisplay(emp);
                            if (po.time === '-') return <span className="text-gray-400">-</span>;
                            return (
                              <div className="flex flex-col items-center gap-0.5">
                                <span className={po.isAuto ? 'text-orange-500 font-medium' : 'text-blue-600 font-medium'}>{po.time}</span>
                                {po.isAuto && (
                                  <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded font-medium leading-none">
                                    Auto
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                          {emp.working_hours ? (
                            <span className="font-medium">{Number(emp.working_hours).toFixed(2)} hrs</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                          {getStatusBadge(emp.status)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {/* Summary Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-gray-500">
                  Showing <span className="font-medium text-gray-900">{filteredEmployees.length}</span> employees
                </p>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span className="text-gray-600">Present: {filteredEmployees.filter(e => e.status === 'present').length}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                    <span className="text-gray-600">Half Day: {filteredEmployees.filter(e => e.status === 'half_day').length}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-purple-500 rounded-full"></span>
                    <span className="text-gray-600">WFH: {filteredEmployees.filter(e => e.status === 'wfh').length}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                    <span className="text-gray-600">Not Punched: {filteredEmployees.filter(e => !e.punch_in).length}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {calendarEmployee && (
        <EmployeeAttendanceCalendarModal
          employee={calendarEmployee as any}
          onClose={() => setCalendarEmployee(null)}
        />
      )}
    </DashboardLayout>
  );
};

export default HRAttendance;