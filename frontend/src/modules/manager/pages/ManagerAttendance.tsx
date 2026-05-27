import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { attendanceService } from '../../../services';
import { ChevronLeft, ChevronRight, Clock, AlertCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import type { Attendance, AttendanceStatus } from '../../../types';
import { ATTENDANCE_COLORS, LEAVE_TYPE_LABELS } from '../../../config/constants';

type ViewType = 'today' | 'monthly' | 'history';

type PopupState = {
  open: boolean;
  date: string | null;
};

export const ManagerAttendancePage: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewType>('today');
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [monthlyAttendance, setMonthlyAttendance] = useState<Attendance[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isLoading, setIsLoading] = useState(true);
  const [lateSummary, setLateSummary] = useState<{
    lateMarks: number;
    latePenalty: 'none' | 'half_day' | 'full_day';
    latePenaltyDesc: string;
  }>({ lateMarks: 0, latePenalty: 'none', latePenaltyDesc: '' });

  const [popup, setPopup] = useState<PopupState>({ open: false, date: null });

  useEffect(() => {
    if (activeView === 'today') {
      fetchTodayAttendance();
    }
  }, [activeView]);

  useEffect(() => {
    if (activeView === 'monthly' || activeView === 'history') {
      fetchMonthlyAttendance();
    }
  }, [activeView, selectedMonth, selectedYear]);

  useEffect(() => {
    fetchTodayAttendance();
    fetchMonthlyAttendance();
  }, []);

  const fetchTodayAttendance = async () => {
    setIsLoading(true);
    try {
      const response = await attendanceService.getTodayAttendance();
      if (response.success && response.data) {
        const data = response.data as any;
        const att = data.attendance || data;
        if (att) {
          setTodayAttendance({
            id: att.id,
            date: data.date || att.date,
            punchIn: att.punch_in || att.punchIn,
            punchOut: att.punch_out || att.punchOut,
            status: att.status || 'present',
            workingHours: att.working_hours || att.workingHours,
            remarks: att.remarks,
          } as Attendance);
        } else {
          setTodayAttendance(null);
        }
      }
    } catch (error) {
      // Failed to fetch today attendance
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMonthlyAttendance = async () => {
    setIsLoading(true);
    try {
      const response = await attendanceService.getMonthlyAttendance(selectedMonth, selectedYear);
      if (response && response.success && response.data) {
        const data = response.data as any;

        if (data.summary) {
          setLateSummary({
            lateMarks: data.summary.late_marks ?? 0,
            latePenalty: data.summary.late_penalty ?? 'none',
            latePenaltyDesc: data.summary.late_penalty_desc ?? '',
          });
        }

        let records: any[] = [];
        if (Array.isArray(data)) {
          records = data;
        } else if (data.records && Array.isArray(data.records)) {
          records = data.records;
        } else if (data.attendance && Array.isArray(data.attendance)) {
          records = data.attendance;
        }

        if (records.length > 0) {
          const formattedRecords = records.map((att: any) => ({
            id: att.id || 0,
            date: att.date || '',
            punchIn: att.punchIn || att.punch_in || null,
            punchOut: att.punchOut || att.punch_out || null,
            status: att.status || 'present',
            workingHours: att.workingHours || att.working_hours || null,
            remarks: att.remarks || null,
            isLate: att.isLate || att.is_late || false,
            leaveType: att.leaveType || att.leave_type || null,
            synthetic: att.synthetic || false,
          }));
          setMonthlyAttendance(formattedRecords as Attendance[]);
        } else {
          setMonthlyAttendance([]);
        }
      } else {
        setMonthlyAttendance([]);
      }
    } catch (error) {
      setMonthlyAttendance([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: AttendanceStatus, leaveType?: string | null) => {
    if (status === 'leave' && leaveType === 'earned') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-300">
          💼 Paid Leave
        </span>
      );
    }
    const variants: Record<AttendanceStatus, { variant: 'success' | 'warning' | 'info' | 'purple' | 'danger'; label: string; icon: string }> = {
      present:  { variant: 'success', label: 'Present',  icon: '🟢' },
      half_day: { variant: 'warning', label: 'Half Day', icon: '🟡' },
      wfh:      { variant: 'info',    label: 'WFH',      icon: '🔵' },
      holiday:  { variant: 'purple',  label: 'Holiday',  icon: '🟣' },
      absent:   { variant: 'danger',  label: 'Absent',   icon: '🔴' },
      leave:    { variant: 'warning', label: leaveType ? LEAVE_TYPE_LABELS[leaveType] || 'Leave' : 'Leave', icon: '🟠' },
    };
    const config = variants[status] || { variant: 'info', label: status, icon: '' };
    return (
      <Badge variant={config.variant}>
        <span className="mr-1">{config.icon}</span>{config.label}
      </Badge>
    );
  };

  const getAttendanceColor = (att: { status: AttendanceStatus; leaveType?: string | null }): string => {
    if (att.status === 'leave' && att.leaveType === 'earned') {
      return (ATTENDANCE_COLORS as Record<string, string>).paid_leave;
    }
    return (ATTENDANCE_COLORS as Record<string, string>)[att.status] ?? '#9ca3af';
  };

  const getDaysInMonth = (month: number, year: number) => new Date(year, month, 0).getDate();

  const getFirstDayOfMonth = (month: number, year: number) => new Date(year, month - 1, 1).getDay();

  const formatTimeDisplay = (timeStr?: string): string => {
    if (!timeStr) return '-';
    if (timeStr.match(/^\d{2}:\d{2}(:\d{2})?$/)) {
      const [hours, minutes] = timeStr.split(':');
      const hour = parseInt(hours);
      const period = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      return `${hour12.toString().padStart(2, '0')}:${minutes} ${period}`;
    }
    return new Date(timeStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const calculateWorkingHours = (punchIn?: string, punchOut?: string) => {
    if (!punchIn || !punchOut) return '-';
    const parseTime = (timeStr: string): Date => {
      if (timeStr && timeStr.match(/^\d{2}:\d{2}(:\d{2})?$/)) {
        const today = new Date();
        const [hours, minutes, seconds = '0'] = timeStr.split(':');
        today.setHours(parseInt(hours), parseInt(minutes), parseInt(seconds), 0);
        return today;
      }
      return new Date(timeStr);
    };
    const start = parseTime(punchIn);
    const end = parseTime(punchOut);
    const diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    return `${diff.toFixed(2)} hrs`;
  };

  const getMonthlySummary = () => {
    const summary = { workingDays: 0, present: 0, halfDay: 0, leave: 0, wfh: 0, absent: 0, lateMarks: 0 };
    monthlyAttendance.forEach((att) => {
      if (att.status !== 'holiday') summary.workingDays++;
      if (att.status === 'present') summary.present++;
      if (att.status === 'half_day') summary.halfDay++;
      if (att.status === 'leave') summary.leave++;
      if (att.status === 'wfh') summary.wfh++;
      if (att.status === 'absent') summary.absent++;
      if (att.isLate) summary.lateMarks++;
    });
    return summary;
  };

  const summary = getMonthlySummary();

  return (
    <DashboardLayout role="manager" title="">
      <div className="flex flex-col gap-6">
        {/* Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Attendance Tracking</h1>
            <p className="mt-1 text-green-100">Monitor your daily attendance, punch records, and monthly summary</p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm w-fit">
          {(['today', 'monthly', 'history'] as ViewType[]).map((view) => (
            <button
              key={view}
              onClick={() => setActiveView(view)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeView === view
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {view === 'today' ? 'Today' : view === 'monthly' ? 'Monthly' : 'History'}
            </button>
          ))}
        </div>

        {/* Today's Attendance */}
        {activeView === 'today' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Today's Attendance</h2>
            {todayAttendance ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-5">
                  <p className="text-xs text-gray-500 font-medium uppercase">Date</p>
                  <p className="text-lg font-bold text-gray-900 mt-2">
                    {new Date(todayAttendance.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <div className="bg-blue-50 rounded-lg p-5">
                  <p className="text-xs text-gray-500 font-medium uppercase">Punch In</p>
                  <p className="text-lg font-bold text-blue-600 mt-2">{formatTimeDisplay(todayAttendance.punchIn)}</p>
                </div>
                <div className="bg-emerald-50 rounded-lg p-5">
                  <p className="text-xs text-gray-500 font-medium uppercase">Punch Out</p>
                  <p className="text-lg font-bold text-emerald-600 mt-2">
                    {todayAttendance.punchOut ? formatTimeDisplay(todayAttendance.punchOut) : 'In Progress'}
                  </p>
                </div>
                <div className="bg-purple-50 rounded-lg p-5">
                  <p className="text-xs text-gray-500 font-medium uppercase">Working Hours</p>
                  <p className="text-lg font-bold text-purple-600 mt-2">
                    {calculateWorkingHours(todayAttendance.punchIn, todayAttendance.punchOut)}
                  </p>
                </div>
                <div className="md:col-span-2 lg:col-span-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-5 flex items-center justify-between">
                  <p className="text-sm text-gray-600">Status</p>
                  {getStatusBadge(todayAttendance.status, todayAttendance.leaveType)}
                </div>
              </div>
            ) : (() => {
              const nowHr = new Date().getHours();
              const isAfter6PM = nowHr >= 18;
              return isAfter6PM ? (
                <div className="flex flex-col items-center gap-3 py-10">
                  <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-base font-bold bg-red-100 text-red-700 border border-red-300">
                    🔴 Absent
                  </span>
                  <p className="text-sm text-red-500">No punch-in recorded today. You have been marked <strong>Absent</strong>.</p>
                </div>
              ) : (
                <div className="py-12 text-center">
                  <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No attendance record for today</p>
                  <p className="text-xs text-gray-400 mt-1">If you do not punch in by 6:00 PM you will be marked Absent.</p>
                </div>
              );
            })()}
          </div>
        )}

        {/* Monthly View */}
        {activeView === 'monthly' && (
          <div className="flex flex-col gap-6">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="flex flex-col sm:flex-row items-center justify-center w-full gap-1 sm:gap-2">
                    <div className="flex flex-row items-center justify-center gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => {
                          if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear(selectedYear - 1); }
                          else setSelectedMonth(selectedMonth - 1);
                        }}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <span className="text-xl font-bold text-center whitespace-nowrap">
                        {new Date(selectedYear, selectedMonth - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                      </span>
                      <button
                        onClick={() => {
                          if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear(selectedYear + 1); }
                          else setSelectedMonth(selectedMonth + 1);
                        }}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                    <span className="text-sm text-gray-500 text-center w-full sm:w-auto">({monthlyAttendance.length} records)</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 w-full md:w-auto">
                  <div className="flex flex-col items-center justify-center text-center px-3 py-4 bg-green-50 rounded-lg h-full min-h-[100px] shadow border border-green-200">
                    <p className="text-xs text-gray-600 mb-1">Present</p>
                    <p className="text-lg font-bold text-green-600">{summary.present}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center text-center px-3 py-4 bg-yellow-50 rounded-lg h-full min-h-[100px] shadow border border-yellow-200">
                    <p className="text-xs text-gray-600 mb-1">Half Day</p>
                    <p className="text-lg font-bold text-yellow-600">{summary.halfDay}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center text-center px-3 py-4 bg-blue-50 rounded-lg h-full min-h-[100px] shadow border border-blue-200">
                    <p className="text-xs text-gray-600 mb-1">WFH</p>
                    <p className="text-lg font-bold text-blue-600">{summary.wfh}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center text-center px-3 py-4 bg-orange-50 rounded-lg h-full min-h-[100px] shadow border border-orange-200">
                    <p className="text-xs text-gray-600 mb-1">Leave</p>
                    <p className="text-lg font-bold text-orange-600">{summary.leave}</p>
                  </div>
                  <div className="flex flex-col items-center justify-center text-center px-3 py-4 bg-red-50 rounded-lg h-full min-h-[100px] shadow border border-red-200">
                    <p className="text-xs text-gray-600 mb-1">Absent</p>
                    <p className="text-lg font-bold text-red-600">{summary.absent}</p>
                  </div>
                  <div className={`flex flex-col items-center justify-center text-center px-3 py-4 rounded-lg h-full min-h-[100px] shadow border ${
                    lateSummary.latePenalty === 'full_day' ? 'bg-red-100 border-red-400'
                      : lateSummary.latePenalty === 'half_day' ? 'bg-orange-100 border-orange-400'
                      : summary.lateMarks > 0 ? 'bg-amber-50 border-amber-300'
                      : 'bg-gray-50 border-gray-200'
                  }`}>
                    <p className="text-xs text-gray-600 mb-1">Late Marks</p>
                    <p className={`text-lg font-bold ${
                      lateSummary.latePenalty === 'full_day' ? 'text-red-600'
                        : lateSummary.latePenalty === 'half_day' ? 'text-orange-600'
                        : 'text-amber-600'
                    }`}>{summary.lateMarks}</p>
                    {lateSummary.latePenalty !== 'none' && (
                      <span className="text-[10px] text-red-600 font-semibold mt-0.5">Penalty!</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {lateSummary.latePenalty !== 'none' && (
              <div className={`rounded-xl border p-4 flex items-start gap-3 ${
                lateSummary.latePenalty === 'full_day' ? 'bg-red-50 border-red-300' : 'bg-orange-50 border-orange-300'
              }`}>
                <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${lateSummary.latePenalty === 'full_day' ? 'text-red-500' : 'text-orange-500'}`} />
                <div>
                  <p className={`font-semibold text-sm ${lateSummary.latePenalty === 'full_day' ? 'text-red-700' : 'text-orange-700'}`}>
                    {lateSummary.latePenalty === 'full_day' ? 'Leave Deduction: 1 Full Day' : 'Leave Deduction: 1 Half Day'}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">{lateSummary.latePenaltyDesc}</p>
                </div>
              </div>
            )}
            {lateSummary.latePenalty === 'none' && summary.lateMarks > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-amber-700">
                    Late Mark Warning — {summary.lateMarks} late punch{summary.lateMarks > 1 ? 'es' : ''} this month
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">{lateSummary.latePenaltyDesc}</p>
                </div>
              </div>
            )}

            {/* Calendar View */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              {isLoading ? (
                <div className="py-12 text-center">
                  <RefreshCw className="w-8 h-8 text-green-500 mx-auto mb-3 animate-spin" />
                  <p className="text-gray-500">Loading attendance data...</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-3 mb-6 pb-4 border-b border-gray-100">
                    {[
                      { color: 'bg-green-500',  label: 'Present' },
                      { color: 'bg-yellow-500', label: 'Half Day' },
                      { color: 'bg-blue-500',   label: 'WFH' },
                      { color: 'bg-orange-500', label: 'Leave' },
                      { color: 'bg-teal-600',   label: 'Paid Leave' },
                      { color: 'bg-red-500',    label: 'Absent' },
                      { color: 'bg-purple-500', label: 'Holiday' },
                      { color: 'bg-amber-400 ring-1 ring-amber-500', label: 'Late (L)' },
                    ].map(({ color, label }) => (
                      <div key={label} className="flex items-center gap-1.5">
                        <span className={`w-3 h-3 rounded-full flex-shrink-0 ${color}`} />
                        <span className="text-xs text-gray-600 whitespace-nowrap">{label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                      <div key={day} className="p-1 sm:p-2 text-center text-[11px] sm:text-sm font-bold text-gray-600 bg-gray-50 rounded-lg">
                        {day}
                      </div>
                    ))}

                    {Array.from({ length: getFirstDayOfMonth(selectedMonth, selectedYear) }).map((_, i) => (
                      <div key={`empty-${i}`} className="p-1 sm:p-2" />
                    ))}

                    {Array.from({ length: getDaysInMonth(selectedMonth, selectedYear) }).map((_, i) => {
                      const day = i + 1;
                      const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const attendance = monthlyAttendance.find((a) => a.date && a.date.startsWith(dateStr));
                      const isToday = new Date().toISOString().split('T')[0] === dateStr;
                      return (
                        <div key={day} className="relative">
                          <div
                            className={`aspect-square w-full max-w-[38px] sm:max-w-[48px] mx-auto text-center rounded-xl flex flex-col items-center justify-center border shadow-sm transition-all bg-white relative cursor-pointer ${
                              isToday ? 'ring-2 ring-green-500 ring-offset-1' : ''
                            } ${attendance ? 'border-gray-100' : 'bg-gray-50 border-gray-200'}`}
                            style={{
                              backgroundColor: attendance ? `${getAttendanceColor(attendance)}55` : undefined,
                              borderColor: attendance ? getAttendanceColor(attendance) : undefined,
                            }}
                            onClick={() => window.innerWidth < 640 && attendance ? setPopup({ open: true, date: dateStr }) : null}
                          >
                            <span className={`text-[13px] sm:text-sm font-bold leading-none ${isToday ? 'text-green-600' : 'text-gray-800'}`}>{day}</span>
                            {attendance && (
                              <span className="w-2 h-2 rounded-full mt-1 mb-0.5 sm:hidden" style={{ backgroundColor: getAttendanceColor(attendance) }} />
                            )}
                            {attendance && attendance.punchIn && (
                              <span className="hidden sm:block text-[10px] text-gray-500 mt-0.5 leading-tight break-all text-center w-full">{formatTimeDisplay(attendance.punchIn)}</span>
                            )}
                            {attendance && !attendance.punchIn && attendance.status === 'absent' && (
                              <span className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-[9px] font-extrabold mt-0.5">A</span>
                            )}
                            {attendance && !attendance.punchIn && attendance.status === 'leave' && (
                              <span className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full text-white text-[9px] font-extrabold mt-0.5"
                                style={{ backgroundColor: getAttendanceColor(attendance) }}>L</span>
                            )}
                            {attendance?.isLate && (
                              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-400 text-white rounded-full text-[9px] font-bold flex items-center justify-center leading-none border border-white">
                                L
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {popup.open && popup.date && (
                      (() => {
                        const dateStr = popup.date as string;
                        const attendance = monthlyAttendance.find((a) => a.date && a.date.startsWith(dateStr));
                        return (
                          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setPopup({ open: false, date: null })}>
                            <div className="bg-white rounded-xl shadow-lg p-5 w-72 max-w-full mx-2 relative" onClick={e => e.stopPropagation()}>
                              <button className="absolute top-2 right-2 text-gray-400 hover:text-gray-700" onClick={() => setPopup({ open: false, date: null })}>&times;</button>
                              <div className="flex flex-col items-center gap-2">
                                <span className="text-lg font-bold text-gray-900">{new Date(dateStr).toLocaleDateString('en-IN')}</span>
                                <span className="text-xs text-gray-500">{new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'long' })}</span>
                                {attendance && (
                                  <>
                                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: getAttendanceColor(attendance) }}></span>
                                    <div className="mt-1">{getStatusBadge(attendance.status, attendance.leaveType)}</div>
                                    {attendance.leaveType && (
                                      <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                                        {LEAVE_TYPE_LABELS[attendance.leaveType] || attendance.leaveType} — HR Approved
                                      </span>
                                    )}
                                    {attendance.punchIn && <span className="text-xs text-gray-700">Punch In: {formatTimeDisplay(attendance.punchIn)}</span>}
                                    {attendance.punchOut && <span className="text-xs text-gray-700">Punch Out: {formatTimeDisplay(attendance.punchOut)}</span>}
                                    {attendance.punchIn && <span className="text-xs text-gray-700">Hours: {calculateWorkingHours(attendance.punchIn, attendance.punchOut)}</span>}
                                    {attendance.synthetic && <span className="text-xs text-gray-400 italic">Auto-computed record</span>}
                                    {attendance.remarks && <span className="text-xs text-gray-500">Remarks: {attendance.remarks}</span>}
                                  </>
                                )}
                                {!attendance && <span className="text-xs text-gray-400">No record</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })()
                    )}
                  </div>

                  {monthlyAttendance.length === 0 && (
                    <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
                      <AlertCircle className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                      <p className="text-sm text-yellow-700">No attendance records found for this month. Start by punching in from the Dashboard.</p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* History View */}
        {activeView === 'history' && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
              <h2 className="text-lg font-bold text-gray-900">Attendance History</h2>
              <span className="text-sm text-gray-500">
                {monthlyAttendance.length} records for {new Date(selectedYear, selectedMonth - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </span>
            </div>
            {isLoading ? (
              <div className="py-12 text-center">
                <RefreshCw className="w-8 h-8 text-green-500 mx-auto mb-3 animate-spin" />
                <p className="text-gray-500">Loading attendance history...</p>
              </div>
            ) : monthlyAttendance.length > 0 ? (
              <div className="w-full overflow-x-auto">
                <table className="min-w-[600px] w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Date</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Day</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Punch In</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Punch Out</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Hours</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Status</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Late</th>
                      <th className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {monthlyAttendance.map((att) => (
                      <tr key={att.date || att.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm font-medium text-gray-900 whitespace-nowrap">{new Date(att.date).toLocaleDateString('en-IN')}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">{new Date(att.date).toLocaleDateString('en-IN', { weekday: 'short' })}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm text-gray-700 whitespace-nowrap">{formatTimeDisplay(att.punchIn)}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm text-gray-700 whitespace-nowrap">{formatTimeDisplay(att.punchOut)}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm text-gray-700 whitespace-nowrap">{calculateWorkingHours(att.punchIn, att.punchOut)}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap">{getStatusBadge(att.status, att.leaveType)}</td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap">
                          {att.isLate ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold">
                              L Late
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-2 px-2 sm:py-3 sm:px-4 text-xs sm:text-sm text-gray-700 break-words max-w-[100px] sm:max-w-[120px]">{att.remarks || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 text-center">
                <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No attendance records found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ManagerAttendancePage;
