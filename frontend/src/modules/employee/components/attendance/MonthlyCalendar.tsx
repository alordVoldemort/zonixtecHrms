import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import type { Attendance } from '../../../../types';
import type { LateSummary, MonthlySummary } from '../../../../utils/attendanceUtils';
import {
  formatTimeDisplay,
  calculateWorkingHours,
  getDaysInMonth,
  getFirstDayOfMonth,
  getAttendanceColor,
} from '../../../../utils/attendanceUtils';
import { LEAVE_TYPE_LABELS } from '../../../../config/constants';
import { AttendanceBadge } from './AttendanceBadge';

interface MonthlyCalendarProps {
  records: Attendance[];
  /** Pre-built O(1) date-keyed map — avoids array.find() in the render loop */
  attendanceMap: Record<string, Attendance>;
  monthlySummary: MonthlySummary;
  lateSummary: LateSummary;
  selectedMonth: number;
  selectedYear: number;
  isLoading: boolean;
  error: string | null;
  onMonthChange: (month: number, year: number) => void;
}

const CALENDAR_LEGEND = [
  { color: 'bg-green-500',                           label: 'Present'    },
  { color: 'bg-yellow-500',                          label: 'Half Day'   },
  { color: 'bg-blue-500',                            label: 'WFH'        },
  { color: 'bg-orange-500',                          label: 'Leave'      },
  { color: 'bg-teal-600',                            label: 'Paid Leave' },
  { color: 'bg-red-500',                             label: 'Absent'     },
  { color: 'bg-purple-500',                          label: 'Holiday'    },
  { color: 'bg-amber-400 ring-1 ring-amber-500',     label: 'Late (L)'   },
] as const;

const SUMMARY_CARDS = [
  { key: 'present',  label: 'Present',  bg: 'bg-green-50  border-green-200',  text: 'text-green-600'  },
  { key: 'halfDay',  label: 'Half Day', bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-600' },
  { key: 'wfh',      label: 'WFH',      bg: 'bg-blue-50   border-blue-200',   text: 'text-blue-600'   },
  { key: 'leave',    label: 'Leave',    bg: 'bg-orange-50 border-orange-200', text: 'text-orange-600' },
  { key: 'absent',   label: 'Absent',   bg: 'bg-red-50    border-red-200',    text: 'text-red-600'    },
] as const satisfies ReadonlyArray<{ key: keyof MonthlySummary; label: string; bg: string; text: string }>;

export function MonthlyCalendar({
  records,
  attendanceMap,
  monthlySummary,
  lateSummary,
  selectedMonth,
  selectedYear,
  isLoading,
  error,
  onMonthChange,
}: MonthlyCalendarProps) {
  const [popupDate, setPopupDate] = useState<string | null>(null);

  const handlePrevMonth = () => {
    selectedMonth === 1
      ? onMonthChange(12, selectedYear - 1)
      : onMonthChange(selectedMonth - 1, selectedYear);
  };

  const handleNextMonth = () => {
    selectedMonth === 12
      ? onMonthChange(1, selectedYear + 1)
      : onMonthChange(selectedMonth + 1, selectedYear);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
  const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);

  const monthLabel = new Date(selectedYear, selectedMonth - 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-6">
      {/* ------------------------------------------------------------------ */}
      {/* Month Selector + Summary Cards                                       */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
          {/* Navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-center w-full sm:w-auto gap-1 sm:gap-2">
            <div className="flex items-center justify-center gap-2 w-full sm:w-auto">
              <button
                onClick={handlePrevMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-xl font-bold text-center whitespace-nowrap">
                {monthLabel}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <span className="text-sm text-gray-500 text-center w-full sm:w-auto">
              ({records.length} records)
            </span>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 w-full md:w-auto">
            {SUMMARY_CARDS.map(({ key, label, bg, text }) => (
              <div
                key={key}
                className={`flex flex-col items-center justify-center text-center px-3 py-4 rounded-lg h-full min-h-[100px] shadow border ${bg}`}
              >
                <p className="text-xs text-gray-600 mb-1">{label}</p>
                <p className={`text-lg font-bold ${text}`}>{monthlySummary[key]}</p>
              </div>
            ))}

            {/* Late marks card — colour shifts based on penalty severity */}
            <div
              className={`flex flex-col items-center justify-center text-center px-3 py-4 rounded-lg h-full min-h-[100px] shadow border ${
                lateSummary.latePenalty === 'full_day'
                  ? 'bg-red-100 border-red-400'
                  : lateSummary.latePenalty === 'half_day'
                  ? 'bg-orange-100 border-orange-400'
                  : monthlySummary.lateMarks > 0
                  ? 'bg-amber-50 border-amber-300'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <p className="text-xs text-gray-600 mb-1">Late Marks</p>
              <p
                className={`text-lg font-bold ${
                  lateSummary.latePenalty === 'full_day'
                    ? 'text-red-600'
                    : lateSummary.latePenalty === 'half_day'
                    ? 'text-orange-600'
                    : 'text-amber-600'
                }`}
              >
                {monthlySummary.lateMarks}
              </p>
              {lateSummary.latePenalty !== 'none' && (
                <span className="text-[10px] text-red-600 font-semibold mt-0.5">
                  Penalty!
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Late Penalty / Warning Banners                                       */}
      {/* ------------------------------------------------------------------ */}
      {lateSummary.latePenalty !== 'none' && (
        <div
          className={`rounded-xl border p-4 flex items-start gap-3 ${
            lateSummary.latePenalty === 'full_day'
              ? 'bg-red-50 border-red-300'
              : 'bg-orange-50 border-orange-300'
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
              lateSummary.latePenalty === 'full_day' ? 'text-red-500' : 'text-orange-500'
            }`}
          />
          <div>
            <p
              className={`font-semibold text-sm ${
                lateSummary.latePenalty === 'full_day' ? 'text-red-700' : 'text-orange-700'
              }`}
            >
              {lateSummary.latePenalty === 'full_day'
                ? 'Leave Deduction: 1 Full Day'
                : 'Leave Deduction: 1 Half Day'}
            </p>
            <p className="text-xs text-gray-600 mt-0.5">{lateSummary.latePenaltyDesc}</p>
          </div>
        </div>
      )}

      {lateSummary.latePenalty === 'none' && monthlySummary.lateMarks > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm text-amber-700">
              Late Mark Warning — {monthlySummary.lateMarks} late punch
              {monthlySummary.lateMarks > 1 ? 'es' : ''} this month
            </p>
            <p className="text-xs text-gray-600 mt-0.5">{lateSummary.latePenaltyDesc}</p>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Calendar Grid                                                        */}
      {/* ------------------------------------------------------------------ */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        {isLoading ? (
          <div className="py-12 text-center">
            <RefreshCw className="w-8 h-8 text-green-500 mx-auto mb-3 animate-spin" />
            <p className="text-gray-500">Loading attendance data...</p>
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <p className="text-red-600 font-medium">{error}</p>
          </div>
        ) : (
          <>
            {/* Legend */}
            <div className="flex flex-wrap gap-3 mb-6 pb-4 border-b border-gray-100">
              {CALENDAR_LEGEND.map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <span className={`w-3 h-3 rounded-full flex-shrink-0 ${color}`} />
                  <span className="text-xs text-gray-600 whitespace-nowrap">{label}</span>
                </div>
              ))}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div
                  key={day}
                  className="p-1 sm:p-2 text-center text-[11px] sm:text-sm font-bold text-gray-600 bg-gray-50 rounded-lg"
                >
                  {day}
                </div>
              ))}

              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="p-1 sm:p-2" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const att = attendanceMap[dateStr]; // O(1) lookup
                const isToday = todayStr === dateStr;
                const color = att
                  ? getAttendanceColor(att.status, att.leaveType)
                  : undefined;

                return (
                  <div key={day} className="relative">
                    <div
                      className={`aspect-square w-full max-w-[38px] sm:max-w-[48px] mx-auto text-center rounded-xl flex flex-col items-center justify-center border shadow-sm transition-all bg-white relative cursor-pointer ${
                        isToday ? 'ring-2 ring-green-500 ring-offset-1' : ''
                      } ${att ? 'border-gray-100' : 'bg-gray-50 border-gray-200'}`}
                      style={{
                        backgroundColor: color ? `${color}55` : undefined,
                        borderColor: color,
                      }}
                      onClick={() =>
                        window.innerWidth < 640 && att
                          ? setPopupDate(dateStr)
                          : undefined
                      }
                    >
                      <span
                        className={`text-[13px] sm:text-sm font-bold leading-none ${
                          isToday ? 'text-green-600' : 'text-gray-800'
                        }`}
                      >
                        {day}
                      </span>

                      {/* Mobile: coloured dot */}
                      {att && (
                        <span
                          className="w-2 h-2 rounded-full mt-1 mb-0.5 sm:hidden"
                          style={{ backgroundColor: color }}
                        />
                      )}

                      {/* Desktop: punch-in time or status label */}
                      {att?.punchIn && (
                        <span className="hidden sm:block text-[10px] text-gray-500 mt-0.5 leading-tight break-all text-center w-full">
                          {formatTimeDisplay(att.punchIn)}
                        </span>
                      )}
                      {att && !att.punchIn && att.status === 'absent' && (
                        <span className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-[9px] font-extrabold mt-0.5">
                          A
                        </span>
                      )}
                      {att && !att.punchIn && att.status === 'leave' && (
                        <span
                          className="hidden sm:flex items-center justify-center w-5 h-5 rounded-full text-white text-[9px] font-extrabold mt-0.5"
                          style={{ backgroundColor: color }}
                        >
                          L
                        </span>
                      )}

                      {/* Late badge */}
                      {att?.isLate && (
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
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
                <AlertCircle className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
                <p className="text-sm text-yellow-700">
                  No attendance records found for this month. Start by punching in from
                  the Dashboard.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Mobile Day Detail Popup                                             */}
      {/* ------------------------------------------------------------------ */}
      {popupDate && (
        <DayDetailPopup
          dateStr={popupDate}
          attendance={attendanceMap[popupDate]}
          onClose={() => setPopupDate(null)}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Internal popup — not exported
// ---------------------------------------------------------------------------

interface DayDetailPopupProps {
  dateStr: string;
  attendance: Attendance | undefined;
  onClose: () => void;
}

function DayDetailPopup({ dateStr, attendance, onClose }: DayDetailPopupProps) {
  const color = attendance
    ? getAttendanceColor(attendance.status, attendance.leaveType)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-lg p-5 w-72 max-w-full mx-2 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute top-2 right-2 text-gray-400 hover:text-gray-700"
          onClick={onClose}
          aria-label="Close"
        >
          &times;
        </button>

        <div className="flex flex-col items-center gap-2">
          <span className="text-lg font-bold text-gray-900">
            {new Date(dateStr).toLocaleDateString('en-IN')}
          </span>
          <span className="text-xs text-gray-500">
            {new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'long' })}
          </span>

          {attendance ? (
            <>
              {color && (
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
              )}
              <div className="mt-1">
                <AttendanceBadge
                  status={attendance.status}
                  leaveType={attendance.leaveType}
                />
              </div>
              {attendance.leaveType && (
                <span className="text-xs font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                  {LEAVE_TYPE_LABELS[attendance.leaveType] ?? attendance.leaveType} — HR
                  Approved
                </span>
              )}
              {attendance.punchIn && (
                <span className="text-xs text-gray-700">
                  Punch In: {formatTimeDisplay(attendance.punchIn)}
                </span>
              )}
              {attendance.punchOut && (
                <span className="text-xs text-gray-700">
                  Punch Out: {formatTimeDisplay(attendance.punchOut)}
                </span>
              )}
              {attendance.punchIn && (
                <span className="text-xs text-gray-700">
                  Hours:{' '}
                  {calculateWorkingHours(attendance.punchIn, attendance.punchOut)}
                </span>
              )}
              {attendance.synthetic && (
                <span className="text-xs text-gray-400 italic">
                  Auto-computed record
                </span>
              )}
              {attendance.remarks && (
                <span className="text-xs text-gray-500">
                  Remarks: {attendance.remarks}
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-gray-400">No record</span>
          )}
        </div>
      </div>
    </div>
  );
}
