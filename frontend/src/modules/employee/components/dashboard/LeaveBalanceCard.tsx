import type { LeaveBalance } from '../../../../types';

interface LeaveBalanceCardProps {
  leaveBalance: LeaveBalance;
  onViewAll: () => void;
}

export function LeaveBalanceCard({ leaveBalance, onViewAll }: LeaveBalanceCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Leave Balance</h2>
          <p className="text-sm text-gray-500 mt-1">Current year</p>
        </div>
        <button
          onClick={onViewAll}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          View →
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
          <div>
            <span className="text-sm font-medium text-gray-700">Casual Leave</span>
            <p className="text-xs text-gray-500 mt-0.5">Per month, carries forward</p>
          </div>
          <span className="text-lg font-bold text-amber-600">
            {leaveBalance.balance?.casual?.available ?? 0}
          </span>
        </div>

        <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
          <div>
            <span className="text-sm font-medium text-gray-700">Sick Leave</span>
            <p className="text-xs text-gray-500 mt-0.5">12 per year (fixed)</p>
          </div>
          <span className="text-lg font-bold text-red-600">
            {leaveBalance.balance?.sick?.available ?? 0}
          </span>
        </div>
      </div>
    </div>
  );
}
