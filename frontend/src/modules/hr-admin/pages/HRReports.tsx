import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
// UI components imported as needed
import api from '../../../services/api';
import { 
  BarChart3,
  Download,
  Calendar,
  Users,
  Clock,
  IndianRupee,
  TrendingUp,
  FileText,
  RefreshCw,
  XCircle,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  UserPlus,
  UserMinus
} from 'lucide-react';
import { format, subMonths } from 'date-fns';

interface AttendanceReport {
  total_working_days: number;
  avg_attendance_rate: number;
  total_present: number;
  total_absent: number;
  total_half_days: number;
  total_leaves: number;
}

interface PayrollReport {
  total_payout: number;
  total_deductions: number;
  avg_salary: number;
  highest_salary: number;
  lowest_salary: number;
}

interface EmployeeReport {
  total: number;
  new_joiners: number;
  exits: number;
  on_leave: number;
  active: number;
}

interface LeaveReport {
  total_approved: number;
  total_rejected: number;
  total_pending: number;
  total_approved_days: number;
  avg_leaves_per_employee: number;
  type_breakdown: { leave_type: string; total_requests: number; approved_count: number; pending_count: number; rejected_count: number; approved_days: number }[];
}

interface ReportData {
  attendance: AttendanceReport;
  payroll: PayrollReport;
  employees: EmployeeReport;
  leaves: LeaveReport;
}

export const HRReports: React.FC = () => {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setError] = useState<string | null>(null);
  
  const [reportType, setReportType] = useState<'attendance' | 'payroll' | 'employees' | 'leaves'>('attendance');
  const [dateRange, setDateRange] = useState({
    start: format(subMonths(new Date(), 1), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  useEffect(() => {
    fetchReportData();
  }, [reportType, dateRange]);

  const fetchReportData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [employeesRes, attendanceRes, payrollRes, leavesRes] = await Promise.all([
        api.get('/reports/employees', { params: dateRange }).catch(() => ({ data: { data: {} } })),
        api.get('/reports/attendance', { params: dateRange }).catch(() => ({ data: { data: {} } })),
        api.get('/reports/payroll', { params: dateRange }).catch(() => ({ data: { data: {} } })),
        api.get('/reports/leaves', { params: dateRange }).catch(() => ({ data: { data: {} } }))
      ]);

      const empData = employeesRes.data?.data?.overview || employeesRes.data?.data || {};
      const attData = attendanceRes.data?.data || {};
      const payData = payrollRes.data?.data || {};
      const leaveData = leavesRes.data?.data || {};

      setReportData({
        employees: {
          total: empData.total || 0,
          new_joiners: empData.new_joiners || 0,
          exits: empData.exits || 0,
          on_leave: empData.on_leave || 0,
          active: empData.active || 0
        },
        attendance: {
          total_working_days: attData.total_working_days || 0,
          avg_attendance_rate: attData.avg_attendance_rate || 0,
          total_present: attData.total_present || 0,
          total_absent: attData.total_absent || 0,
          total_half_days: attData.total_half_days || 0,
          total_leaves: attData.total_leaves || 0
        },
        payroll: {
          total_payout: payData.total_payout || 0,
          total_deductions: payData.total_deductions || 0,
          avg_salary: payData.avg_salary || 0,
          highest_salary: payData.highest_salary || 0,
          lowest_salary: payData.lowest_salary || 0
        },
        leaves: {
          total_approved: leaveData.total_approved || 0,
          total_rejected: leaveData.total_rejected || 0,
          total_pending: leaveData.total_pending || 0,
          total_approved_days: leaveData.total_approved_days || 0,
          avg_leaves_per_employee: leaveData.avg_leaves_per_employee || 0,
          type_breakdown: leaveData.type_breakdown || []
        }
      });

    } catch (err) {
      setError('Failed to load report data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (exportFormat: 'pdf' | 'excel') => {
    try {
      const response = await api.get(`/reports/export/${reportType}`, {
        params: { ...dateRange, format: exportFormat },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${reportType}_report_${format(new Date(), 'yyyy-MM-dd')}.${exportFormat === 'excel' ? 'xlsx' : 'pdf'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      // Export failed
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  if (isLoading) {
    return (
      <DashboardLayout role="hr_admin" title="HR Reports">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                <BarChart3 className="w-7 h-7 text-emerald-600" />
              </div>
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
            </div>
            <div className="text-center">
              <p className="text-gray-700 font-medium">Generating Report</p>
              <p className="text-sm text-gray-400 mt-1">Fetching analytics data…</p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const reportTabConfig = [
    { value: 'attendance' as const, label: 'Attendance', icon: Clock },
    { value: 'payroll'    as const, label: 'Payroll',    icon: IndianRupee },
    { value: 'employees' as const, label: 'Employees',  icon: Users },
    { value: 'leaves'    as const, label: 'Leaves',     icon: Calendar },
  ];

  return (
    <DashboardLayout role="hr_admin" title="HR Reports">
      <div className="flex flex-col gap-5">

        {/* ── Page Header ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white shadow-lg">
          <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="pointer-events-none absolute top-1/2 left-1/3 h-32 w-32 -translate-y-1/2 rounded-full bg-white/5 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 shrink-0">
                <BarChart3 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">HR Reports</h1>
                <p className="mt-0.5 text-emerald-100 text-sm">
                  Generate and export comprehensive HR analytics ·{' '}
                  <span className="font-semibold capitalize">{reportType}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                onClick={() => handleExport('excel')}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all text-sm font-medium border border-white/20 hover:border-white/30"
              >
                <Download className="w-4 h-4" />
                <span className="hidden xs:inline">Export </span>Excel
              </button>
              <button
                onClick={() => handleExport('pdf')}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl transition-all text-sm font-medium border border-white/20 hover:border-white/30"
              >
                <FileText className="w-4 h-4" />
                <span className="hidden xs:inline">Export </span>PDF
              </button>
            </div>
          </div>
        </div>

        {/* ── Filters & Tab Switcher ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Tab row */}
          <div className="border-b border-gray-100 px-4 pt-3">
            <div className="flex flex-wrap gap-0.5">
              {reportTabConfig.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setReportType(value)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-medium transition-all border-b-2 -mb-px ${
                    reportType === value
                      ? 'text-emerald-700 border-emerald-600 bg-emerald-50'
                      : 'text-gray-500 border-transparent hover:text-gray-800 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{label.slice(0, 3)}</span>
                </button>
              ))}
            </div>
          </div>
          {/* Date range row */}
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <Calendar className="w-4 h-4 text-gray-400 hidden sm:block shrink-0" />
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 font-medium whitespace-nowrap">From</span>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              />
            </div>
            <span className="text-gray-300 hidden sm:block">—</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500 font-medium whitespace-nowrap">To</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
              />
            </div>
            <button
              onClick={fetchReportData}
              className="flex items-center gap-2 px-5 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 active:bg-emerald-800 transition-colors ml-auto"
            >
              <RefreshCw className="w-4 h-4" />
              Generate
            </button>
          </div>
        </div>

        {/* ── Report Content ── */}
        {reportData && (
          <>
            {/* ════ ATTENDANCE REPORT ════ */}
            {reportType === 'attendance' && (() => {
              const wd = reportData.attendance.total_working_days || 1;
              const totalRecords = reportData.attendance.total_present + reportData.attendance.total_absent + reportData.attendance.total_half_days;
              const avgPresent  = (reportData.attendance.total_present   / wd).toFixed(1);
              const avgAbsent   = (reportData.attendance.total_absent    / wd).toFixed(1);
              const avgHalfDay  = (reportData.attendance.total_half_days / wd).toFixed(1);
              return (
                <div className="flex flex-col gap-5">
                  {/* KPI cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 p-5 hover:shadow-md transition-all">
                      <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors" />
                      <div className="relative flex items-start justify-between">
                        <div>
                          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Attendance Rate</p>
                          <p className="mt-2 text-4xl font-bold text-emerald-700 leading-none">
                            {reportData.attendance.avg_attendance_rate.toFixed(1)}<span className="text-xl">%</span>
                          </p>
                          <p className="mt-1.5 text-xs text-emerald-600/70">(Present + ½ Half‑day) ÷ Marked</p>
                        </div>
                        <div className="p-3 bg-emerald-600/10 rounded-2xl shrink-0">
                          <TrendingUp className="w-6 h-6 text-emerald-700" />
                        </div>
                      </div>
                      <div className="mt-4 h-1.5 bg-emerald-200 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full transition-all duration-700" style={{ width: `${Math.min(100, reportData.attendance.avg_attendance_rate)}%` }} />
                      </div>
                    </div>

                    <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-5 hover:shadow-md transition-all">
                      <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors" />
                      <div className="relative flex items-start justify-between">
                        <div>
                          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Working Days</p>
                          <p className="mt-2 text-4xl font-bold text-blue-700 leading-none">{reportData.attendance.total_working_days}</p>
                          <p className="mt-1.5 text-xs text-blue-600/70">Business days in period</p>
                        </div>
                        <div className="p-3 bg-blue-600/10 rounded-2xl shrink-0">
                          <Calendar className="w-6 h-6 text-blue-700" />
                        </div>
                      </div>
                    </div>

                    <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-50 to-rose-50 border border-red-100 p-5 hover:shadow-md transition-all">
                      <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-red-500/10 group-hover:bg-red-500/20 transition-colors" />
                      <div className="relative flex items-start justify-between">
                        <div>
                          <p className="text-xs font-semibold text-red-700 uppercase tracking-wider">Avg. Absent / Day</p>
                          <p className="mt-2 text-4xl font-bold text-red-700 leading-none">{avgAbsent}</p>
                          <p className="mt-1.5 text-xs text-red-600/70">{reportData.attendance.total_absent} total absence records</p>
                        </div>
                        <div className="p-3 bg-red-600/10 rounded-2xl shrink-0">
                          <XCircle className="w-6 h-6 text-red-700" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Detail breakdown card */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                      <div>
                        <h3 className="text-base font-semibold text-gray-900">Daily Averages</h3>
                        <p className="text-xs text-gray-400 mt-0.5">Across all employees · {totalRecords} employee-day records</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                      {[
                        { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', label: 'Avg. Present / Day',   value: avgPresent,  sub: `${reportData.attendance.total_present} records` },
                        { icon: Clock,        color: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-100',   label: 'Avg. Half-Day / Day', value: avgHalfDay,  sub: `${reportData.attendance.total_half_days} records` },
                        { icon: Calendar,     color: 'text-blue-600',    bg: 'bg-blue-50',    border: 'border-blue-100',    label: 'Leave Days Taken',    value: String(reportData.attendance.total_leaves), sub: 'Approved leaves' },
                        { icon: XCircle,      color: 'text-red-600',     bg: 'bg-red-50',     border: 'border-red-100',     label: 'Avg. Absent / Day',   value: avgAbsent,   sub: `${reportData.attendance.total_absent} records` },
                      ].map(({ icon: Icon, color, bg, border, label, value, sub }) => (
                        <div key={label} className={`rounded-xl ${bg} border ${border} p-4 text-center`}>
                          <Icon className={`w-7 h-7 ${color} mx-auto mb-2`} />
                          <p className={`text-2xl font-bold ${color}`}>{value}</p>
                          <p className="text-xs font-medium text-gray-700 mt-1 leading-tight">{label}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
                        </div>
                      ))}
                    </div>

                    {totalRecords > 0 && (
                      <>
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="font-medium text-gray-700">Attendance Breakdown</span>
                          <span className="text-xs text-gray-400">{totalRecords} records</span>
                        </div>
                        <div className="h-4 rounded-full overflow-hidden flex bg-gray-100">
                          <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-700" style={{ width: `${(reportData.attendance.total_present / totalRecords) * 100}%` }} title={`Present: ${reportData.attendance.total_present}`} />
                          <div className="bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-700" style={{ width: `${(reportData.attendance.total_half_days / totalRecords) * 100}%` }} title={`Half-day: ${reportData.attendance.total_half_days}`} />
                          <div className="bg-gradient-to-r from-red-400 to-red-300 transition-all duration-700" style={{ width: `${(reportData.attendance.total_absent / totalRecords) * 100}%` }} title={`Absent: ${reportData.attendance.total_absent}`} />
                        </div>
                        <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />Present ({reportData.attendance.total_present})</span>
                          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />Half-Day ({reportData.attendance.total_half_days})</span>
                          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-400 inline-block" />Absent ({reportData.attendance.total_absent})</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ════ PAYROLL REPORT ════ */}
            {reportType === 'payroll' && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 p-5 hover:shadow-md transition-all">
                    <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors" />
                    <div className="relative flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Total Payout</p>
                        <p className="mt-2 text-2xl font-bold text-emerald-700 break-all">{formatCurrency(reportData.payroll.total_payout)}</p>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700/70">
                          <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                          <span>Net disbursed to employees</span>
                        </div>
                      </div>
                      <div className="p-3 bg-emerald-600/10 rounded-2xl shrink-0 ml-3">
                        <IndianRupee className="w-6 h-6 text-emerald-700" />
                      </div>
                    </div>
                  </div>

                  <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-50 to-rose-50 border border-red-100 p-5 hover:shadow-md transition-all">
                    <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-red-500/10 group-hover:bg-red-500/20 transition-colors" />
                    <div className="relative flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-red-700 uppercase tracking-wider">Total Deductions</p>
                        <p className="mt-2 text-2xl font-bold text-red-700 break-all">{formatCurrency(reportData.payroll.total_deductions)}</p>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-700/70">
                          <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                          <span>PF, tax &amp; other deductions</span>
                        </div>
                      </div>
                      <div className="p-3 bg-red-600/10 rounded-2xl shrink-0 ml-3">
                        <ArrowDownRight className="w-6 h-6 text-red-700" />
                      </div>
                    </div>
                  </div>

                  <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-5 hover:shadow-md transition-all">
                    <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors" />
                    <div className="relative flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Average Salary</p>
                        <p className="mt-2 text-2xl font-bold text-blue-700 break-all">{formatCurrency(reportData.payroll.avg_salary)}</p>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-blue-700/70">
                          <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                          <span>Mean per employee</span>
                        </div>
                      </div>
                      <div className="p-3 bg-blue-600/10 rounded-2xl shrink-0 ml-3">
                        <BarChart3 className="w-6 h-6 text-blue-700" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                  <h3 className="text-base font-semibold text-gray-900 mb-5">Salary Distribution</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div className="flex items-center gap-4 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                      <div className="p-3 bg-emerald-100 rounded-xl shrink-0">
                        <ArrowUpRight className="w-6 h-6 text-emerald-700" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-emerald-700/70 font-medium uppercase tracking-wide">Highest Salary</p>
                        <p className="text-xl font-bold text-emerald-700 mt-0.5 truncate">{formatCurrency(reportData.payroll.highest_salary)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-100 rounded-2xl">
                      <div className="p-3 bg-gray-200 rounded-xl shrink-0">
                        <ArrowDownRight className="w-6 h-6 text-gray-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Lowest Salary</p>
                        <p className="text-xl font-bold text-gray-700 mt-0.5 truncate">{formatCurrency(reportData.payroll.lowest_salary)}</p>
                      </div>
                    </div>
                  </div>

                  {reportData.payroll.highest_salary > 0 && (
                    <>
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                        <span className="font-medium">Salary range spread</span>
                        <span>Avg: <span className="font-semibold text-blue-600">{formatCurrency(reportData.payroll.avg_salary)}</span></span>
                      </div>
                      <div className="relative h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="absolute left-0 top-0 h-full bg-gradient-to-r from-gray-300 to-gray-200 rounded-full transition-all duration-700"
                          style={{ width: `${(reportData.payroll.lowest_salary / reportData.payroll.highest_salary) * 100}%` }}
                        />
                        <div
                          className="absolute top-0 h-full w-1.5 bg-blue-500 rounded-full transition-all duration-700 -translate-x-1/2"
                          style={{ left: `${(reportData.payroll.avg_salary / reportData.payroll.highest_salary) * 100}%` }}
                        />
                        <div className="absolute right-0 top-0 h-full w-3 bg-emerald-500 rounded-r-full" />
                      </div>
                      <div className="flex justify-between text-xs text-gray-400 mt-1.5">
                        <span>Min</span>
                        <span className="text-blue-500">▲ Avg</span>
                        <span>Max</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ════ EMPLOYEE REPORT ════ */}
            {reportType === 'employees' && (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { icon: Users,        color: 'text-blue-700',    bg: 'from-blue-50 to-indigo-50',     border: 'border-blue-100',    label: 'Total Employees', value: reportData.employees.total,          iconBg: 'bg-blue-600/10' },
                    { icon: CheckCircle2, color: 'text-emerald-700', bg: 'from-emerald-50 to-teal-50',   border: 'border-emerald-100', label: 'Active',          value: reportData.employees.active,         iconBg: 'bg-emerald-600/10' },
                    { icon: UserPlus,     color: 'text-green-700',   bg: 'from-green-50 to-emerald-50',  border: 'border-green-100',   label: 'New Joiners',     value: reportData.employees.new_joiners,    iconBg: 'bg-green-600/10' },
                    { icon: UserMinus,    color: 'text-red-700',     bg: 'from-red-50 to-rose-50',       border: 'border-red-100',     label: 'Exits',           value: reportData.employees.exits,          iconBg: 'bg-red-600/10' },
                  ].map(({ icon: Icon, color, bg, border, label, value, iconBg }) => (
                    <div key={label} className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${bg} border ${border} p-5 hover:shadow-md transition-all`}>
                      <div className="pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full bg-current/5 group-hover:bg-current/10 transition-colors" />
                      <div className="relative flex items-start justify-between">
                        <div>
                          <p className={`text-xs font-semibold ${color} uppercase tracking-wider`}>{label}</p>
                          <p className={`mt-2 text-3xl font-bold ${color} leading-none`}>{value}</p>
                        </div>
                        <div className={`p-3 ${iconBg} rounded-2xl shrink-0`}>
                          <Icon className={`w-6 h-6 ${color}`} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                    <h3 className="text-base font-semibold text-gray-900">Workforce Distribution</h3>
                    <span className="text-xs text-gray-400">{reportData.employees.total} total employees</span>
                  </div>

                  <div className="space-y-4">
                    {[
                      { label: 'Active',       value: reportData.employees.active,      colorBar: 'from-emerald-500 to-teal-500',  colorText: 'text-emerald-700' },
                      { label: 'On Leave',     value: reportData.employees.on_leave,    colorBar: 'from-amber-400 to-orange-400', colorText: 'text-amber-700'   },
                      { label: 'New Joiners',  value: reportData.employees.new_joiners, colorBar: 'from-blue-500 to-indigo-500',  colorText: 'text-blue-700'    },
                      { label: 'Exits',        value: reportData.employees.exits,       colorBar: 'from-red-400 to-rose-400',     colorText: 'text-red-700'     },
                    ].map(({ label, value, colorBar, colorText }) => (
                      <div key={label}>
                        <div className="flex items-center justify-between text-sm mb-1.5">
                          <span className="text-gray-600 font-medium">{label}</span>
                          <div className="flex items-center gap-2">
                            <span className={`font-bold ${colorText}`}>{value}</span>
                            <span className="text-xs text-gray-400 w-10 text-right">
                              {reportData.employees.total > 0 ? ((value / reportData.employees.total) * 100).toFixed(0) : 0}%
                            </span>
                          </div>
                        </div>
                        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${colorBar} rounded-full transition-all duration-700`}
                            style={{ width: `${reportData.employees.total > 0 ? (value / reportData.employees.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-gray-800">
                        {reportData.employees.total > 0 ? ((reportData.employees.active / reportData.employees.total) * 100).toFixed(0) : 0}%
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">Active Rate</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-gray-800">{reportData.employees.on_leave}</p>
                      <p className="text-xs text-gray-500 mt-0.5">On Leave</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-gray-800">{reportData.employees.new_joiners}</p>
                      <p className="text-xs text-gray-500 mt-0.5">New Joiners</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-gray-800">{reportData.employees.exits}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Exits</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ════ LEAVE REPORT ════ */}
            {reportType === 'leaves' && (() => {
              const totalRequests = reportData.leaves.total_approved + reportData.leaves.total_rejected + reportData.leaves.total_pending;
              const approvalRate  = totalRequests > 0 ? ((reportData.leaves.total_approved / totalRequests) * 100).toFixed(1) : '0.0';
              const maxTypeReqs   = Math.max(1, ...reportData.leaves.type_breakdown.map(t => t.total_requests));
              const formatLeaveType = (t: string) =>
                t.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
              return (
                <div className="flex flex-col gap-5">
                  {/* KPI cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { icon: CheckCircle2, label: 'Approved',     value: reportData.leaves.total_approved, sub: `${reportData.leaves.total_approved_days} days granted`, color: 'text-emerald-700', bg: 'from-emerald-50 to-teal-50',   border: 'border-emerald-100', iconBg: 'bg-emerald-600/10' },
                      { icon: XCircle,      label: 'Rejected',     value: reportData.leaves.total_rejected, sub: 'Requests not granted',                                  color: 'text-red-700',     bg: 'from-red-50 to-rose-50',        border: 'border-red-100',     iconBg: 'bg-red-600/10'     },
                      { icon: Clock,        label: 'Pending',      value: reportData.leaves.total_pending,  sub: 'Awaiting HR review',                                    color: 'text-amber-700',   bg: 'from-amber-50 to-orange-50',    border: 'border-amber-100',   iconBg: 'bg-amber-600/10'   },
                      { icon: TrendingUp,   label: 'Approval Rate', value: `${approvalRate}%`,              sub: `${reportData.leaves.total_approved} of ${totalRequests} reqs`, color: 'text-blue-700', bg: 'from-blue-50 to-indigo-50', border: 'border-blue-100',    iconBg: 'bg-blue-600/10'    },
                    ].map(({ icon: Icon, label, value, sub, color, bg, border, iconBg }) => (
                      <div key={label} className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${bg} border ${border} p-5 hover:shadow-md transition-all`}>
                        <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 rounded-full bg-current/5 group-hover:bg-current/10 transition-colors" />
                        <div className="relative flex items-start justify-between">
                          <div>
                            <p className={`text-xs font-semibold ${color} uppercase tracking-wider`}>{label}</p>
                            <p className={`mt-2 text-3xl font-bold ${color} leading-none`}>{value}</p>
                            <p className={`mt-1.5 text-xs ${color}/60`}>{sub}</p>
                          </div>
                          <div className={`p-2.5 ${iconBg} rounded-2xl shrink-0`}>
                            <Icon className={`w-5 h-5 ${color}`} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Status breakdown */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                      <h3 className="text-base font-semibold text-gray-900 mb-4">Request Status Breakdown</h3>
                      {totalRequests === 0 ? (
                        <div className="py-12 flex flex-col items-center gap-3">
                          <div className="p-4 bg-gray-100 rounded-2xl">
                            <FileText className="w-8 h-8 text-gray-400" />
                          </div>
                          <p className="text-sm text-gray-400">No leave requests found for the selected period</p>
                        </div>
                      ) : (
                        <>
                          <div className="h-4 rounded-full overflow-hidden flex bg-gray-100 mb-3">
                            <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-700" style={{ width: `${(reportData.leaves.total_approved / totalRequests) * 100}%` }} title={`Approved: ${reportData.leaves.total_approved}`} />
                            <div className="bg-gradient-to-r from-amber-400 to-amber-300 transition-all duration-700" style={{ width: `${(reportData.leaves.total_pending / totalRequests) * 100}%` }} title={`Pending: ${reportData.leaves.total_pending}`} />
                            <div className="bg-gradient-to-r from-red-400 to-red-300 transition-all duration-700" style={{ width: `${(reportData.leaves.total_rejected / totalRequests) * 100}%` }} title={`Rejected: ${reportData.leaves.total_rejected}`} />
                          </div>
                          <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-5">
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />Approved ({reportData.leaves.total_approved})</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />Pending ({reportData.leaves.total_pending})</span>
                            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-400 inline-block" />Rejected ({reportData.leaves.total_rejected})</span>
                          </div>
                          <div className="space-y-3">
                            {[
                              { label: 'Approved', count: reportData.leaves.total_approved, colorBar: 'from-emerald-500 to-emerald-400', colorText: 'text-emerald-700', extra: `${reportData.leaves.total_approved_days} days` },
                              { label: 'Pending',  count: reportData.leaves.total_pending,  colorBar: 'from-amber-400 to-amber-300',    colorText: 'text-amber-700',   extra: 'Awaiting review' },
                              { label: 'Rejected', count: reportData.leaves.total_rejected, colorBar: 'from-red-400 to-red-300',        colorText: 'text-red-700',     extra: 'Not granted' },
                            ].map(row => (
                              <div key={row.label}>
                                <div className="flex items-center justify-between text-sm mb-1.5">
                                  <span className="font-medium text-gray-700">{row.label}</span>
                                  <div className="flex items-center gap-3">
                                    <span className="text-xs text-gray-400">{row.extra}</span>
                                    <span className={`font-bold ${row.colorText} w-6 text-right`}>{row.count}</span>
                                    <span className="text-xs text-gray-400 w-10 text-right">{((row.count / totalRequests) * 100).toFixed(0)}%</span>
                                  </div>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                  <div className={`h-full bg-gradient-to-r ${row.colorBar} rounded-full transition-all duration-700`} style={{ width: `${(row.count / totalRequests) * 100}%` }} />
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-5 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4 text-center">
                            <div>
                              <p className="text-2xl font-bold text-gray-800">{reportData.leaves.total_approved_days}</p>
                              <p className="text-xs text-gray-500 mt-0.5">Total Days Approved</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-gray-800">{reportData.leaves.avg_leaves_per_employee.toFixed(1)}</p>
                              <p className="text-xs text-gray-500 mt-0.5">Avg Days / Employee</p>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* By Leave Type */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                      <h3 className="text-base font-semibold text-gray-900 mb-4">By Leave Type</h3>
                      {reportData.leaves.type_breakdown.length === 0 ? (
                        <div className="py-12 flex flex-col items-center gap-3">
                          <div className="p-4 bg-gray-100 rounded-2xl">
                            <Calendar className="w-8 h-8 text-gray-400" />
                          </div>
                          <p className="text-sm text-gray-400">No leave type data for the selected period</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {reportData.leaves.type_breakdown.map(t => (
                            <div key={t.leave_type} className="rounded-xl bg-gray-50 border border-gray-100 p-4">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-gray-800">{formatLeaveType(t.leave_type)}</span>
                                <span className="text-xs font-medium px-2 py-0.5 bg-gray-200 text-gray-600 rounded-full">{t.total_requests} req{t.total_requests !== 1 ? 's' : ''}</span>
                              </div>
                              <div className="h-2 bg-white border border-gray-200 rounded-full overflow-hidden mb-3">
                                <div
                                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-700"
                                  style={{ width: `${(t.total_requests / maxTypeReqs) * 100}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap gap-1.5 text-xs">
                                <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">
                                  <CheckCircle2 className="w-3 h-3" />{t.approved_count} approved · {t.approved_days}d
                                </span>
                                {t.pending_count > 0 && (
                                  <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full border border-amber-100">
                                    <Clock className="w-3 h-3" />{t.pending_count} pending
                                  </span>
                                )}
                                {t.rejected_count > 0 && (
                                  <span className="flex items-center gap-1 px-2 py-0.5 bg-red-50 text-red-700 rounded-full border border-red-100">
                                    <XCircle className="w-3 h-3" />{t.rejected_count} rejected
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                          <p className="text-xs text-gray-400 pt-1">Bar width is relative to the leave type with the most requests</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HRReports;
