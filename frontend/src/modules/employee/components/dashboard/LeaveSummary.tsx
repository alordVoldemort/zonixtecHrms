import { Card, Badge } from '../../../../components/ui';
import { Calendar } from 'lucide-react';
import type { LeaveBalance, LeaveRequest } from '../../../../types';

interface LeaveSummaryProps {
  balance: LeaveBalance;
  upcomingLeaves?: LeaveRequest[];
  onViewAll?: () => void;
}

const LeaveSummary = ({ balance, upcomingLeaves = [], onViewAll }: LeaveSummaryProps) => {
  const leaveTypes = [
    { label: 'Casual Leave', total: balance.balance?.casual?.total || 1, used: balance.balance?.casual?.used || 0, remaining: balance.balance?.casual?.available || 0, info: '1/year' },
    { label: 'Sick Leave', total: balance.balance?.sick?.total || 12, used: balance.balance?.sick?.used || 0, remaining: balance.balance?.sick?.available || 0, info: '12/year' },
  ];

  return (
    <Card
      title="Leave Summary"
      action={
        onViewAll && (
          <button onClick={onViewAll} className="text-sm text-blue-600 hover:underline">
            View All
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Leave Balance */}
        <div className="grid grid-cols-2 gap-4">
          {leaveTypes.map((leave) => (
            <div key={leave.label} className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-600">{leave.remaining}</p>
              <p className="text-xs text-gray-500 mt-1">{leave.label}</p>
              <p className="text-xs text-gray-400">Used: {leave.used} | {leave.info}</p>
            </div>
          ))}
        </div>

        {/* Upcoming Leaves */}
        {upcomingLeaves.length > 0 && (
          <div className="pt-4 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-700 mb-3">Upcoming Leaves</p>
            <div className="space-y-2">
              {upcomingLeaves.slice(0, 2).map((leave) => (
                <div key={leave.id} className="flex items-center gap-3 p-2 bg-green-50 rounded-lg">
                  <Calendar className="h-4 w-4 text-green-600" />
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">
                      {new Date(leave.fromDate).toLocaleDateString('en-IN')}
                      {leave.fromDate !== leave.toDate && (
                        <> - {new Date(leave.toDate).toLocaleDateString('en-IN')}</>
                      )}
                    </p>
                    <p className="text-xs text-gray-500">{leave.leaveType.toUpperCase()}</p>
                  </div>
                  <Badge variant="success">Approved</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export default LeaveSummary;
