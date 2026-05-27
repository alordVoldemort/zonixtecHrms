import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Badge } from '../../components/ui';
import { attendanceService, type AttendanceOverview, type EmployeeAttendance, type EmployeeMonthlyAttendance } from '../../services';
import { getProfilePhotoUrl } from '../../services/profileService';
import { 
  ChevronLeft,
  ChevronRight,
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
import type { AttendanceStatus } from '../../types';

type ViewType = 'overview' | 'all-employees' | 'monthly-history';

export const HRExecAttendance: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewType>('overview');
  const [overview, setOverview] = useState<AttendanceOverview | null>(null);
  const [allEmployees, setAllEmployees] = useState<EmployeeAttendance[]>([]);
  const [monthlyEmployees, setMonthlyEmployees] = useState<EmployeeMonthlyAttendance[]>([]);
  const [historyMonth, setHistoryMonth] = useState(new Date().getMonth() + 1);
  const [historyYear, setHistoryYear] = useState(new Date().getFullYear());
  const [historySearch, setHistorySearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (activeView === 'overview') {
      fetchOverview();
    } else if (activeView === 'monthly-history') {
      fetchMonthlyHistory();
    } else {
      fetchAllEmployees();
    }
  }, [activeView, selectedDate, statusFilter]);

  useEffect(() => {
    if (activeView === 'monthly-history') fetchMonthlyHistory();
  }, [historyMonth, historyYear, historySearch]);

  const fetchOverview = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [overviewRes, employeesRes] = await Promise.all([
        attendanceService.getOverview(selectedDate),
        attendanceService.getAllEmployeesAttendance({ date: selectedDate })
      ]);
      if (overviewRes.success && overviewRes.data) setOverview(overviewRes.data);
      if (employeesRes.success && employeesRes.data?.employees) setAllEmployees(employeesRes.data.employees);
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
      if (response.success && response.data?.employees) setAllEmployees(response.data.employees);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to fetch employees attendance');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMonthlyHistory = async () => {
    setIsLoading(true);
    setError(null);
    setMonthlyEmployees([]);
    try {
      const response = await attendanceService.getMonthlyAllEmployees({
        month: historyMonth,
        year: historyYear,
        search: historySearch || undefined,
      });
      if (response.success && response.data?.employees) {
        setMonthlyEmployees(response.data.employees);
      } else if (!response.success) {
        setError((response as { message?: string }).message || 'Failed to fetch monthly attendance');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setError(e?.response?.data?.message || e?.message || 'Failed to fetch monthly attendance');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: AttendanceStatus | null) => {
    if (!status) return <Badge variant="danger">Not Punched</Badge>;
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

  const filteredMonthlyEmployees = monthlyEmployees.filter(emp =>
    `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(historySearch.toLowerCase()) ||
    emp.employee_id?.toLowerCase().includes(historySearch.toLowerCase()) ||
    emp.department_name?.toLowerCase().includes(historySearch.toLowerCase())
  );

  const historyMonthName = new Date(historyYear, historyMonth - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  if (isLoading && !overview && allEmployees.length === 0) {
    return (
      <DashboardLayout role="hr_executive" title="Attendance History">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-violet-500 animate-spin" />
            <p className="text-gray-500">Loading attendance data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_executive" title="Attendance History">
      <div className="flex flex-col gap-6">
        {/* Error */}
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

        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-700 to-indigo-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-2xl font-bold">Attendance History</h1>
                <p className="mt-1 text-purple-100">View employee attendance across the organization</p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-white/30"
                />
                <button
                  onClick={() => activeView === 'overview' ? fetchOverview() : activeView === 'monthly-history' ? fetchMonthlyHistory() : fetchAllEmployees()}
                  className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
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
              { id: 'monthly-history', label: 'Monthly History', icon: Calendar }
            ] as const).map((view) => (
              <button
                key={view.id}
                onClick={() => setActiveView(view.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeView === view.id
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <view.icon className="w-4 h-4" />
                {view.label}
              </button>
            ))}
          </div>
        </div>

        {/*  Overview Tab */}
        {activeView === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors" />
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Employees</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">{overview?.total_employees || 0}</p>
                    <div className="mt-2 flex items-center gap-1 text-sm text-blue-600">
                      <Users className="w-4 h-4" />
                      <span>Active</span>
                    </div>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors" />
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Present Today</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">{overview?.present_today || 0}</p>
                    <div className="mt-2 flex items-center gap-1 text-sm text-green-600">
                      <UserCheck className="w-4 h-4" />
                      <span>Checked in</span>
                    </div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors" />
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">On Leave</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">{overview?.on_leave_today || 0}</p>
                    <div className="mt-2 flex items-center gap-1 text-sm text-amber-600">
                      <Calendar className="w-4 h-4" />
                      <span>Approved</span>
                    </div>
                  </div>
                  <div className="p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                    <Calendar className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors" />
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Absent / Not Marked</p>
                    <p className="mt-2 text-3xl font-bold text-gray-900">{overview?.absent_today || 0}</p>
                    <div className="mt-2 flex items-center gap-1 text-sm text-red-600">
                      <UserX className="w-4 h-4" />
                      <span>Missing</span>
                    </div>
                  </div>
                  <div className="p-3 bg-red-50 rounded-xl group-hover:bg-red-100 transition-colors">
                    <XCircle className="w-6 h-6 text-red-600" />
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
              <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-violet-50 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-violet-600" />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-violet-600">
                      {overview?.total_employees ? Math.round(((overview.present_today + (overview.half_day_today || 0)) / overview.total_employees) * 100) : 0}%
                    </p>
                    <p className="text-xs text-gray-500">Attendance Rate</p>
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
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500"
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
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Punch In</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Punch Out</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filteredEmployees.slice(0, 15).map((emp) => (
                        <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                                {(emp as any).profile_photo ? (
                                  <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                                ) : (
                                  <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                                )}
                              </div>
                              <div className="ml-3">
                                <p className="text-sm font-medium text-gray-900">{emp.first_name} {emp.last_name}</p>
                                <p className="text-xs text-gray-500">{emp.employee_id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <p className="text-sm text-gray-900">{emp.department_name || 'N/A'}</p>
                            <p className="text-xs text-gray-500">{emp.designation || ''}</p>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">{emp.punch_in || '-'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">{emp.punch_out || '-'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {emp.working_hours ? `${Number(emp.working_hours).toFixed(2)} hrs` : '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">{getStatusBadge(emp.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredEmployees.length > 15 && (
                    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 text-center">
                      <button
                        onClick={() => setActiveView('all-employees')}
                        className="text-violet-600 hover:text-violet-700 font-medium text-sm"
                      >
                        View all {filteredEmployees.length} employees &rarr;
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/*  All Employees Tab  */}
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
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500"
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
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 w-64"
                    />
                  </div>
                  <button className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors text-sm font-medium">
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="p-12 text-center">
                <RefreshCw className="w-8 h-8 text-violet-500 animate-spin mx-auto mb-4" />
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
                      <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm overflow-hidden">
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
                        <td className="px-4 py-4 whitespace-nowrap text-center text-sm">
                          {emp.punch_in ? <span className="text-green-600 font-medium">{emp.punch_in}</span> : <span className="text-gray-400">-</span>}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center text-sm">
                          {emp.punch_out ? <span className="text-blue-600 font-medium">{emp.punch_out}</span> : <span className="text-gray-400">-</span>}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center text-sm">
                          {emp.working_hours ? <span className="font-medium">{Number(emp.working_hours).toFixed(2)} hrs</span> : <span className="text-gray-400">-</span>}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-center">{getStatusBadge(emp.status)}</td>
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
                    <span className="w-3 h-3 bg-green-500 rounded-full" />
                    <span className="text-gray-600">Present: {filteredEmployees.filter(e => e.status === 'present').length}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-yellow-500 rounded-full" />
                    <span className="text-gray-600">Half Day: {filteredEmployees.filter(e => e.status === 'half_day').length}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-purple-500 rounded-full" />
                    <span className="text-gray-600">WFH: {filteredEmployees.filter(e => e.status === 'wfh').length}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-red-500 rounded-full" />
                    <span className="text-gray-600">Not Punched: {filteredEmployees.filter(e => !e.punch_in).length}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Monthly History Tab  */}
        {activeView === 'monthly-history' && (
          <div className="space-y-5">
            {/* Controls Row */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { if (historyMonth === 1) { setHistoryMonth(12); setHistoryYear(historyYear - 1); } else setHistoryMonth(historyMonth - 1); }}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <span className="text-lg font-bold text-gray-900 min-w-[160px] text-center">{historyMonthName}</span>
                  <button
                    onClick={() => { if (historyMonth === 12) { setHistoryMonth(1); setHistoryYear(historyYear + 1); } else setHistoryMonth(historyMonth + 1); }}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                  </button>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search employee, ID, dept..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-violet-500 w-64"
                    />
                  </div>
                  <button
                    onClick={fetchMonthlyHistory}
                    className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors text-sm font-medium"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>
              </div>
            </div>

            {/* Summary Stats */}
            {!isLoading && filteredMonthlyEmployees.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Employees', value: filteredMonthlyEmployees.length, color: 'text-gray-900', bg: 'bg-gray-50', border: 'border-gray-200' },
                  { label: 'Avg Present', value: Math.round(filteredMonthlyEmployees.reduce((s, e) => s + e.present, 0) / filteredMonthlyEmployees.length), color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200' },
                  { label: 'Avg Half Day', value: Math.round(filteredMonthlyEmployees.reduce((s, e) => s + e.half_day, 0) / filteredMonthlyEmployees.length), color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-200' },
                  { label: 'Avg WFH', value: Math.round(filteredMonthlyEmployees.reduce((s, e) => s + e.wfh, 0) / filteredMonthlyEmployees.length), color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
                  { label: 'Avg Leave', value: Math.round(filteredMonthlyEmployees.reduce((s, e) => s + e.leave, 0) / filteredMonthlyEmployees.length), color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200' },
                  { label: 'Avg Absent', value: Math.round(filteredMonthlyEmployees.reduce((s, e) => s + e.absent, 0) / filteredMonthlyEmployees.length), color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
                ].map(({ label, value, color, bg, border }) => (
                  <div key={label} className={`${bg} border ${border} rounded-xl p-4 text-center`}>
                    <p className={`text-2xl font-bold ${color}`}>{value}</p>
                    <p className="text-xs text-gray-500 mt-1">{label}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">
                  Employee Attendance — {historyMonthName}
                  <span className="ml-2 text-sm font-normal text-gray-500">({filteredMonthlyEmployees.length} employees)</span>
                </h2>
              </div>

              {isLoading ? (
                <div className="p-12 text-center">
                  <RefreshCw className="w-8 h-8 text-violet-500 animate-spin mx-auto mb-4" />
                  <p className="text-gray-500">Loading monthly data...</p>
                </div>
              ) : error ? (
                <div className="p-12 text-center">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-red-500 text-lg font-bold">!</span>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to Load</h3>
                  <p className="text-red-500 text-sm">{error}</p>
                  <button onClick={fetchMonthlyHistory} className="mt-4 px-4 py-2 bg-violet-600 text-white rounded-lg text-sm">Retry</button>
                </div>
              ) : filteredMonthlyEmployees.length === 0 ? (
                <div className="p-12 text-center">
                  <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Records Found</h3>
                  <p className="text-gray-500">No attendance data for {historyMonthName}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1100px]">
                    <thead className="bg-gray-50 border-b border-gray-100">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50">Employee</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dept</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-green-600 uppercase tracking-wider">Present</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-yellow-600 uppercase tracking-wider">Half Day</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-blue-600 uppercase tracking-wider">WFH</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-orange-600 uppercase tracking-wider">Leave</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-red-600 uppercase tracking-wider">Absent</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-purple-600 uppercase tracking-wider">Late</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Total Hrs</th>
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Hrs/Day</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {filteredMonthlyEmployees.map((emp) => (
                        <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap sticky left-0 bg-white">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 overflow-hidden">
                                {(emp as any).profile_photo ? (
                                  <img src={getProfilePhotoUrl((emp as any).profile_photo)!} className="w-full h-full object-cover" />
                                ) : (
                                  <>{emp.first_name?.[0]}{emp.last_name?.[0]}</>
                                )}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{emp.first_name} {emp.last_name}</p>
                                <p className="text-xs text-gray-500">{emp.employee_id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="text-sm text-gray-700">{emp.department_name || 'N/A'}</p>
                            <p className="text-xs text-gray-400">{emp.designation || ''}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-700 text-sm font-bold">{emp.present}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-yellow-100 text-yellow-700 text-sm font-bold">{emp.half_day}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">{emp.wfh}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-700 text-sm font-bold">{emp.leave}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-red-100 text-red-700 text-sm font-bold">{emp.absent}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-purple-100 text-purple-700 text-sm font-bold">{emp.late}</span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center text-sm font-medium text-gray-900">
                            {emp.total_hours > 0 ? `${emp.total_hours} hrs` : '-'}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-center text-sm text-gray-600">
                            {emp.avg_hours > 0 ? `${emp.avg_hours} hrs` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Legend */}
              {!isLoading && filteredMonthlyEmployees.length > 0 && (
                <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500" /> Present</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-500" /> Half Day</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500" /> WFH</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-500" /> Leave</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500" /> Absent</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-purple-500" /> Late</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HRExecAttendance;
