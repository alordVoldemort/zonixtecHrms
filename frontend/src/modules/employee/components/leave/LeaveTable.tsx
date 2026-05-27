import { Calendar } from 'lucide-react';
import { Badge } from '../../../../components/ui';
import { getStatusBadgeConfig, calculateLeaveDays, formatLeaveDate } from '../../../../utils/leaveUtils';
import type { LeaveRequest } from '../../../../types';

interface LeaveTableProps {
  leaves: LeaveRequest[];
  onCancel: (id: number) => void;
}

const LeaveTable = ({ leaves, onCancel }: LeaveTableProps) => {
  if (leaves.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">My Leave Requests</h2>
        <div className="py-12 text-center">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No leave requests found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">My Leave Requests</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Leave Type</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date Range</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Days</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Remarks</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {leaves.map((leave) => {
              const { variant, label } = getStatusBadgeConfig(leave.status);
              const days = calculateLeaveDays(leave.fromDate, leave.toDate, leave.isHalfDay);
              return (
                <tr key={leave.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">
                    {leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1)} Leave
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-700">
                    {formatLeaveDate(leave.fromDate)}
                    {leave.fromDate !== leave.toDate && (
                      <> - {formatLeaveDate(leave.toDate)}</>
                    )}
                    {leave.isHalfDay && (
                      <span className="text-gray-500 ml-2">(Half Day)</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-700">{days}</td>
                  <td className="py-3 px-4">
                    <Badge variant={variant}>{label}</Badge>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-500">
                    {leave.rejectionReason ?? '-'}
                  </td>
                  <td className="py-3 px-4">
                    {leave.status === 'pending' && (
                      <button
                        onClick={() => onCancel(leave.id)}
                        className="px-3 py-1 text-sm text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors font-medium"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LeaveTable;
