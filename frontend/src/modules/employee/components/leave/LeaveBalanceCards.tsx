import { Clock, Calendar } from 'lucide-react';
import type { LeaveBalance } from '../../../../types';

interface LeaveBalanceCardsProps {
  balance: LeaveBalance | null;
}

const LeaveBalanceCards = ({ balance }: LeaveBalanceCardsProps) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
    {/* Casual Leave */}
    <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-300">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-indigo-50 group-hover:bg-indigo-100 transition-colors"></div>
      <div className="relative flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-600 mb-2">Casual Leave</p>
          <p className="text-4xl font-bold text-slate-800 mb-2">
            {balance?.balance?.casual?.available ?? 0}
          </p>
          <div className="space-y-1">
            <p className="text-xs text-gray-600">
              Used: {balance?.balance?.casual?.used ?? 0} / {balance?.balance?.casual?.total ?? 0}
            </p>
            <p className="text-xs text-indigo-700 font-medium">1 per Month • No carry forward</p>
            {(balance?.balance?.casual?.pending ?? 0) > 0 && (
              <p className="text-xs text-amber-700 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Pending: {balance?.balance?.casual?.pending}
              </p>
            )}
          </div>
        </div>
        <div className="p-3 bg-indigo-100 rounded-lg group-hover:bg-indigo-200 transition-colors flex-shrink-0">
          <Calendar className="w-6 h-6 text-indigo-700" />
        </div>
      </div>
    </div>

    {/* Sick Leave */}
    <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-300">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-teal-50 group-hover:bg-teal-100 transition-colors"></div>
      <div className="relative flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-600 mb-2">Sick Leave</p>
          <p className="text-4xl font-bold text-slate-800 mb-2">
            {balance?.balance?.sick?.available ?? 0}
          </p>
          <div className="space-y-1">
            <p className="text-xs text-gray-600">
              Used: {balance?.balance?.sick?.used ?? 0} / {balance?.balance?.sick?.total ?? 0}
            </p>
            <p className="text-xs text-teal-700 font-medium">12 per year • Fixed allocation</p>
            {(balance?.balance?.sick?.pending ?? 0) > 0 && (
              <p className="text-xs text-amber-700 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Pending: {balance?.balance?.sick?.pending}
              </p>
            )}
          </div>
        </div>
        <div className="p-3 bg-teal-100 rounded-lg group-hover:bg-teal-200 transition-colors flex-shrink-0">
          <Calendar className="w-6 h-6 text-teal-700" />
        </div>
      </div>
    </div>
  </div>
);

export default LeaveBalanceCards;
