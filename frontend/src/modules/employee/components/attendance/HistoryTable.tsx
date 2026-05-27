import { RefreshCw, AlertCircle } from 'lucide-react';
import type { Attendance } from '../../../../types';
import { formatTimeDisplay, calculateWorkingHours } from '../../../../utils/attendanceUtils';
import { AttendanceBadge } from './AttendanceBadge';

interface HistoryTableProps {
  records: Attendance[];
  selectedMonth: number;
  selectedYear: number;
  isLoading: boolean;
  error: string | null;
}

const COLUMNS = [
  'Date', 'Day', 'Punch In', 'Punch Out', 'Hours', 'Status', 'Late', 'Remarks',
] as const;

export function HistoryTable({
  records,
  selectedMonth,
  selectedYear,
  isLoading,
  error,
}: HistoryTableProps) {
  const periodLabel = new Date(selectedYear, selectedMonth - 1).toLocaleDateString(
    'en-IN',
    { month: 'long', year: 'numeric' },
  );

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
        <h2 className="text-lg font-bold text-gray-900">Attendance History</h2>
        <span className="text-sm text-gray-500">
          {records.length} records for {periodLabel}
        </span>
      </div>

      {isLoading ? (
        <div className="py-12 text-center">
          <RefreshCw className="w-8 h-8 text-green-500 mx-auto mb-3 animate-spin" />
          <p className="text-gray-500">Loading attendance history...</p>
        </div>
      ) : error ? (
        <div className="py-8 text-center">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-600 font-medium">{error}</p>
        </div>
      ) : records.length > 0 ? (
        <div className="w-full overflow-x-auto">
          <table className="min-w-[600px] w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {COLUMNS.map((col) => (
                  <th
                    key={col}
                    className="text-left py-2 px-2 sm:py-3 sm:px-4 font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.map((att) => (
                <tr
                  key={att.date || att.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="py-2 px-2 sm:py-3 sm:px-4 font-medium text-gray-900 whitespace-nowrap">
                    {new Date(att.date).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-600 whitespace-nowrap">
                    {new Date(att.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-700 whitespace-nowrap">
                    {formatTimeDisplay(att.punchIn)}
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-700 whitespace-nowrap">
                    {formatTimeDisplay(att.punchOut)}
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-700 whitespace-nowrap">
                    {calculateWorkingHours(att.punchIn, att.punchOut)}
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap">
                    <AttendanceBadge status={att.status} leaveType={att.leaveType} />
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 whitespace-nowrap">
                    {att.isLate ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold">
                        L Late
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="py-2 px-2 sm:py-3 sm:px-4 text-gray-700 break-words max-w-[100px] sm:max-w-[120px]">
                    {att.remarks || '-'}
                  </td>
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
  );
}
