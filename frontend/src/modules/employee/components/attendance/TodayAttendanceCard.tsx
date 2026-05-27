import { Clock, AlertCircle, RefreshCw } from 'lucide-react';
import type { Attendance } from '../../../../types';
import { formatTimeDisplay, calculateWorkingHours } from '../../../../utils/attendanceUtils';
import { AttendanceBadge } from './AttendanceBadge';

interface TodayAttendanceCardProps {
  attendance: Attendance | null;
  isLoading: boolean;
  error: string | null;
}

export function TodayAttendanceCard({
  attendance,
  isLoading,
  error,
}: TodayAttendanceCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Today's Attendance</h2>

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
      ) : attendance ? (
        <AttendanceDetails attendance={attendance} />
      ) : (
        <NoAttendancePlaceholder />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Internal sub-components (not exported — single-use presentational helpers)
// ---------------------------------------------------------------------------

function AttendanceDetails({ attendance }: { attendance: Attendance }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-gray-50 rounded-lg p-5">
        <p className="text-xs text-gray-500 font-medium uppercase">Date</p>
        <p className="text-lg font-bold text-gray-900 mt-2">
          {new Date(attendance.date).toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          })}
        </p>
      </div>

      <div className="bg-blue-50 rounded-lg p-5">
        <p className="text-xs text-gray-500 font-medium uppercase">Punch In</p>
        <p className="text-lg font-bold text-blue-600 mt-2">
          {formatTimeDisplay(attendance.punchIn)}
        </p>
      </div>

      <div className="bg-emerald-50 rounded-lg p-5">
        <p className="text-xs text-gray-500 font-medium uppercase">Punch Out</p>
        <p className="text-lg font-bold text-emerald-600 mt-2">
          {attendance.punchOut
            ? formatTimeDisplay(attendance.punchOut)
            : 'In Progress'}
        </p>
      </div>

      <div className="bg-purple-50 rounded-lg p-5">
        <p className="text-xs text-gray-500 font-medium uppercase">Working Hours</p>
        <p className="text-lg font-bold text-purple-600 mt-2">
          {calculateWorkingHours(attendance.punchIn, attendance.punchOut)}
        </p>
      </div>

      <div className="md:col-span-2 lg:col-span-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-5 flex items-center justify-between">
        <p className="text-sm text-gray-600">Status</p>
        <AttendanceBadge status={attendance.status} leaveType={attendance.leaveType} />
      </div>
    </div>
  );
}

function NoAttendancePlaceholder() {
  const isAfter6PM = new Date().getHours() >= 18;

  if (isAfter6PM) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-base font-bold bg-red-100 text-red-700 border border-red-300">
          🔴 Absent
        </span>
        <p className="text-sm text-red-500">
          No punch-in recorded today. You have been marked <strong>Absent</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="py-12 text-center">
      <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
      <p className="text-gray-500">No attendance record for today</p>
      <p className="text-xs text-gray-400 mt-1">
        If you do not punch in by 6:00 PM you will be marked Absent.
      </p>
    </div>
  );
}
