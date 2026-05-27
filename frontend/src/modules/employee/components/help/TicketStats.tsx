import { Inbox, AlertCircle, Clock, CheckCircle2, XCircle } from 'lucide-react';
import type { TicketStatsData } from '../../../../utils/helpUtils';

interface TicketStatsProps {
  stats: TicketStatsData;
}

const TicketStats = ({ stats }: TicketStatsProps) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs sm:text-sm text-gray-500">Total</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="p-2 bg-blue-100 rounded-lg">
          <Inbox className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs sm:text-sm text-gray-500">Open</p>
          <p className="text-xl sm:text-2xl font-bold text-red-600">{stats.open}</p>
        </div>
        <div className="p-2 bg-red-100 rounded-lg">
          <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs sm:text-sm text-gray-500">In Progress</p>
          <p className="text-xl sm:text-2xl font-bold text-amber-600">{stats.in_progress}</p>
        </div>
        <div className="p-2 bg-amber-100 rounded-lg">
          <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs sm:text-sm text-gray-500">Resolved</p>
          <p className="text-xl sm:text-2xl font-bold text-green-600">{stats.resolved}</p>
        </div>
        <div className="p-2 bg-green-100 rounded-lg">
          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
        </div>
      </div>
    </div>

    <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs sm:text-sm text-gray-500">Closed</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-600">{stats.closed}</p>
        </div>
        <div className="p-2 bg-gray-100 rounded-lg">
          <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
        </div>
      </div>
    </div>
  </div>
);

export default TicketStats;
