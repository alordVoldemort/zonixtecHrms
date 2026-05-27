import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { X, ChevronLeft, ChevronRight, RefreshCw, AlertCircle } from 'lucide-react';
import { ATTENDANCE_COLORS, LEAVE_TYPE_LABELS } from '../../config/constants';

interface Holiday {
  id: number;
  name: string;
  date: string;          // 'YYYY-MM-DD'
  type: string;
  description?: string;
}

interface AttendanceRecord {
  id: number;
  date: string;
  punchIn: string | null;
  punchOut: string | null;
  status: string | null;
  workingHours: number | null;
  remarks: string | null;
  isLate: boolean;
  leaveType?: string | null;  // 'casual' | 'sick' | 'earned' | 'unpaid'
  synthetic?: boolean;         // true = auto-computed absent/leave
}

interface Props {
  employee: {
    id: number;
    employee_id: string;
    first_name: string;
    last_name: string;
    department_name?: string | null;
    designation?: string | null;
  };
  onClose: () => void;
}

export const EmployeeAttendanceCalendarModal: React.FC<Props> = ({ employee, onClose }) => {
  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ open: boolean; date: string | null }>({ open: false, date: null });
  const [holidays, setHolidays] = useState<Holiday[]>([]);

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await api.get('/attendance/employee-monthly', {
        params: { user_id: employee.id, month: selectedMonth, year: selectedYear },
      });
      const body = res.data;
      let recs: AttendanceRecord[] = [];
      if (body?.data?.records && Array.isArray(body.data.records)) {
        recs = body.data.records;
      } else if (body?.records && Array.isArray(body.records)) {
        recs = body.records;
      } else if (Array.isArray(body?.data)) {
        recs = body.data;
      }
      setRecords(recs);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message || (err as { message?: string })?.message || 'Failed to load attendance';
      setFetchError(msg);
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, [employee.id, selectedMonth, selectedYear]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  // Fetch company holidays for the displayed year
  useEffect(() => {
    api.get('/holidays', { params: { year: selectedYear } })
      .then(res => {
        const data = res.data?.data || res.data || [];
        setHolidays(Array.isArray(data) ? data : []);
      })
      .catch(() => setHolidays([]));
  }, [selectedYear]);

  const canGoNext = !(selectedMonth === today.getMonth() + 1 && selectedYear === today.getFullYear());

  const getDaysInMonth = (m: number, y: number) => new Date(y, m, 0).getDate();
  const getFirstDayOfMonth = (m: number, y: number) => new Date(y, m - 1, 1).getDay();

  const HOLIDAY_COLOR = '#a855f7';

  const getCompanyHoliday = (dateStr: string): Holiday | undefined =>
    holidays.find(h => h.date === dateStr || h.date?.startsWith(dateStr));

  const isSundayDate = (dateStr: string): boolean =>
    new Date(dateStr + 'T00:00:00').getDay() === 0;

  const formatTimeDisplay = (timeStr?: string | null): string => {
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

  // Returns the display colour for a record, using teal for paid (earned) leave
  const getAttendanceColor = (rec: AttendanceRecord): string => {
    if (rec.status === 'leave' && rec.leaveType === 'earned') {
      return (ATTENDANCE_COLORS as Record<string, string>).paid_leave;
    }
    return (ATTENDANCE_COLORS as Record<string, string>)[rec.status ?? ''] ?? '#9ca3af';
  };

  const calculateWorkingHours = (punchIn?: string | null, punchOut?: string | null) => {
    if (!punchIn || !punchOut) return '-';
    const parseTime = (t: string): Date => {
      if (t.match(/^\d{2}:\d{2}(:\d{2})?$/)) {
        const d = new Date(); const [h, m, s = '0'] = t.split(':');
        d.setHours(parseInt(h), parseInt(m), parseInt(s), 0); return d;
      }
      return new Date(t);
    };
    const diff = (parseTime(punchOut).getTime() - parseTime(punchIn).getTime()) / (1000 * 60 * 60);
    return `${diff.toFixed(2)} hrs`;
  };

  // Summary
  const summary = { present: 0, halfDay: 0, wfh: 0, leave: 0, absent: 0, lateMarks: 0 };
  records.forEach(r => {
    if (r.status === 'present') summary.present++;
    else if (r.status === 'half_day') summary.halfDay++;
    else if (r.status === 'wfh') summary.wfh++;
    else if (r.status === 'leave') summary.leave++;
    else if (r.status === 'absent') summary.absent++;
    if (r.isLate) summary.lateMarks++;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
              {employee.first_name[0]}{employee.last_name[0]}
            </div>
            <div>
              <h2 className="text-white font-bold text-base leading-tight">{employee.first_name} {employee.last_name}</h2>
              <p className="text-green-100 text-xs mt-0.5">
                {employee.employee_id}{employee.department_name ? ` · ${employee.department_name}` : ''}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/20 transition-colors text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 flex flex-col gap-5">
          {/* Month Selector + Summary */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => {
                  if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear(y => y - 1); }
                  else setSelectedMonth(m => m - 1);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-lg font-bold text-center whitespace-nowrap min-w-[180px]">
                {new Date(selectedYear, selectedMonth - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </span>
              <button
                onClick={() => {
                  if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear(y => y + 1); }
                  else setSelectedMonth(m => m + 1);
                }}
                disabled={!canGoNext}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="text-sm text-gray-500">({records.length} records)</span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              <div className="flex flex-col items-center text-center px-2 py-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-xs text-gray-600 mb-1">Present</p>
                <p className="text-lg font-bold text-green-600">{summary.present}</p>
              </div>
              <div className="flex flex-col items-center text-center px-2 py-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-xs text-gray-600 mb-1">Half Day</p>
                <p className="text-lg font-bold text-yellow-600">{summary.halfDay}</p>
              </div>
              <div className="flex flex-col items-center text-center px-2 py-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs text-gray-600 mb-1">WFH</p>
                <p className="text-lg font-bold text-blue-600">{summary.wfh}</p>
              </div>
              <div className="flex flex-col items-center text-center px-2 py-3 bg-orange-50 rounded-lg border border-orange-200">
                <p className="text-xs text-gray-600 mb-1">Leave</p>
                <p className="text-lg font-bold text-orange-600">{summary.leave}</p>
              </div>
              <div className="flex flex-col items-center text-center px-2 py-3 bg-red-50 rounded-lg border border-red-200">
                <p className="text-xs text-gray-600 mb-1">Absent</p>
                <p className="text-lg font-bold text-red-600">{summary.absent}</p>
              </div>
              <div className="flex flex-col items-center text-center px-2 py-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-xs text-gray-600 mb-1">Late</p>
                <p className="text-lg font-bold text-amber-600">{summary.lateMarks}</p>
              </div>
            </div>
          </div>

          {/* Calendar */}
          {isLoading ? (
            <div className="py-12 text-center">
              <RefreshCw className="w-8 h-8 text-green-500 mx-auto mb-3 animate-spin" />
              <p className="text-gray-500">Loading attendance data...</p>
            </div>
          ) : (
            <>
              {/* Legend */}
              <div className="flex flex-wrap gap-3 pb-3 border-b border-gray-100">
                {[
                  { color: 'bg-green-500',  label: 'Present'    },
                  { color: 'bg-yellow-500', label: 'Half Day'   },
                  { color: 'bg-blue-500',   label: 'WFH'        },
                  { color: 'bg-orange-500', label: 'Leave'      },
                  { color: 'bg-teal-600',   label: 'Paid Leave' },
                  { color: 'bg-red-500',    label: 'Absent'     },
                  { color: 'bg-purple-500', label: 'Holiday / Sunday' },
                  { color: 'bg-amber-400 ring-1 ring-amber-500', label: 'Late (L)' },
                ].map(l => (
                  <div key={l.label} className="flex items-center gap-1.5">
                    <span className={`w-3 h-3 rounded-full flex-shrink-0 ${l.color}`} />
                    <span className="text-xs text-gray-600 whitespace-nowrap">{l.label}</span>
                  </div>
                ))}
              </div>

              {/* Calendar Grid — same as employee panel */}
              <div className="grid grid-cols-7 gap-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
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
                  const attendance = records.find(a => a.date && a.date.startsWith(dateStr));
                  const isToday = new Date().toISOString().split('T')[0] === dateStr;
                  const companyHoliday = getCompanyHoliday(dateStr);
                  const isSunday = isSundayDate(dateStr);

                  // Effective colour: attendance takes priority, then company holiday / Sunday
                  const effectiveColor = attendance
                    ? getAttendanceColor(attendance)
                    : (companyHoliday || isSunday) ? HOLIDAY_COLOR : null;

                  const isHolidayCell = !attendance && (companyHoliday || isSunday);
                  const isClickable = !!attendance || isHolidayCell;

                  return (
                    <div key={day} className="relative">
                      <div
                        className={`aspect-square w-full max-w-[38px] sm:max-w-[48px] mx-auto text-center rounded-xl flex flex-col items-center justify-center border shadow-sm transition-all bg-white relative ${
                          isClickable ? 'cursor-pointer hover:opacity-90' : ''
                        } ${isToday ? 'ring-2 ring-green-500 ring-offset-1' : ''} ${
                          effectiveColor ? 'border-gray-100' : 'bg-gray-50 border-gray-200'
                        }`}
                        style={{
                          backgroundColor: effectiveColor ? `${effectiveColor}44` : undefined,
                          borderColor: effectiveColor ?? undefined,
                        }}
                        onClick={() => isClickable ? setPopup({ open: true, date: dateStr }) : undefined}
                      >
                        <span className={`text-[13px] sm:text-sm font-bold leading-none ${
                          isToday ? 'text-green-600' : isSunday || companyHoliday ? 'text-purple-700' : 'text-gray-800'
                        }`}>{day}</span>

                        {/* Status dot on mobile */}
                        {effectiveColor && (
                          <span className="w-2 h-2 rounded-full mt-1 mb-0.5 sm:hidden" style={{ backgroundColor: effectiveColor }} />
                        )}

                        {/* Desktop: punch time or labels */}
                        {attendance?.punchIn && (
                          <span className="hidden sm:block text-[10px] text-gray-500 mt-0.5 leading-tight break-all text-center w-full">
                            {formatTimeDisplay(attendance.punchIn)}
                          </span>
                        )}
                        {attendance && !attendance.punchIn && attendance.status === 'absent' && (
                          <span className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-[9px] font-extrabold mt-0.5">A</span>
                        )}
                        {attendance && !attendance.punchIn && attendance.status === 'leave' && (
                          <span className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full text-white text-[9px] font-extrabold mt-0.5"
                            style={{ backgroundColor: getAttendanceColor(attendance) }}>L</span>
                        )}
                        {/* Holiday label on desktop when no attendance */}
                        {isHolidayCell && (
                          <span className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full bg-purple-500 text-white text-[9px] font-extrabold mt-0.5">H</span>
                        )}

                        {/* Late mark badge */}
                        {attendance?.isLate && (
                          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-400 text-white rounded-full text-[9px] font-bold flex items-center justify-center leading-none border border-white">
                            L
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {records.length === 0 && (
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
                  <AlertCircle className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                  <p className="text-sm text-yellow-700">
                    {fetchError ? `Error: ${fetchError}` : 'No attendance records found for this month.'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Day detail popup */}
        {popup.open && popup.date && (() => {
          const att = records.find(a => a.date && a.date.startsWith(popup.date!));
          const popupHoliday = getCompanyHoliday(popup.date);
          const popupIsSunday = isSundayDate(popup.date);
          const showHolidayInfo = !att && (popupHoliday || popupIsSunday);
          return (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40" onClick={() => setPopup({ open: false, date: null })}>
              <div className="bg-white rounded-xl shadow-lg p-5 w-72 max-w-full mx-2 relative" onClick={e => e.stopPropagation()}>
                <button className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-lg" onClick={() => setPopup({ open: false, date: null })}>&times;</button>
                <div className="flex flex-col items-center gap-2">
                  <span className="text-lg font-bold text-gray-900">{new Date(popup.date + 'T00:00:00').toLocaleDateString('en-IN')}</span>
                  <span className="text-xs text-gray-500">{new Date(popup.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' })}</span>
                  {showHolidayInfo ? (
                    <>
                      <span className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: HOLIDAY_COLOR }}>H</span>
                      <span className="text-sm font-bold text-purple-700">
                        {popupHoliday ? popupHoliday.name : 'Sunday Holiday'}
                      </span>
                      {popupHoliday && (
                        <span className="text-xs text-purple-500 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 capitalize">
                          {popupHoliday.type} Holiday
                        </span>
                      )}
                      {popupIsSunday && !popupHoliday && (
                        <span className="text-xs text-purple-500 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                          Weekly Off
                        </span>
                      )}
                      {popupHoliday?.description && (
                        <span className="text-xs text-gray-500 text-center">{popupHoliday.description}</span>
                      )}
                    </>
                  ) : att ? (
                    <>
                      {att.status && (
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: getAttendanceColor(att) }} />
                      )}
                      <span className="text-xs text-gray-700 font-semibold capitalize">
                        {att.status === 'leave' && att.leaveType
                          ? LEAVE_TYPE_LABELS[att.leaveType] || 'Leave'
                          : att.status === 'holiday'
                            ? (popupHoliday ? popupHoliday.name : 'Holiday')
                            : att.status || 'N/A'}
                      </span>
                      {att.status === 'holiday' && popupHoliday && (
                        <span className="text-xs text-purple-500 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 capitalize">
                          {popupHoliday.type} Holiday
                        </span>
                      )}
                      {att.leaveType && att.status !== 'holiday' && (
                        <span className="text-xs text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                          HR Approved
                        </span>
                      )}
                      {att.punchIn && <span className="text-xs text-gray-700">Punch In: {formatTimeDisplay(att.punchIn)}</span>}
                      {att.punchOut && <span className="text-xs text-gray-700">Punch Out: {formatTimeDisplay(att.punchOut)}</span>}
                      <span className="text-xs text-gray-700">Hours: {calculateWorkingHours(att.punchIn, att.punchOut)}</span>
                      {att.isLate && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold">L Late</span>
                      )}
                      {att.synthetic && (
                        <span className="text-xs text-gray-400 italic">Auto-computed record</span>
                      )}
                      {att.remarks && <span className="text-xs text-gray-500">Remarks: {att.remarks}</span>}
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">No record</span>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
