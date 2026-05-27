import { Users, ArrowRight } from 'lucide-react';
import type { ManagerInfo } from '../../../../utils/profileUtils';

interface ReportsToCardProps {
  reportsToData: ManagerInfo | null;
}

const ReportsToCard = ({ reportsToData }: ReportsToCardProps) => {
  const managerName =
    reportsToData?.name ||
    [reportsToData?.first_name, reportsToData?.last_name].filter(Boolean).join(' ');

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Users className="w-5 h-5 text-blue-600" />
        Reports To
      </h3>

      {reportsToData ? (
        <div className="space-y-4">
          <div className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-100">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                {managerName?.charAt(0)?.toUpperCase() || 'M'}
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-600 uppercase font-medium">Manager</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{managerName || '-'}</p>
                <p className="text-sm text-gray-600 mt-0.5">
                  {reportsToData?.designation || reportsToData?.role?.replace('_', ' ') || '-'}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-blue-500 flex-shrink-0" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-medium">Email</p>
              <p className="text-sm font-semibold text-gray-900 mt-1 break-all">
                {reportsToData?.email || reportsToData?.manager_email || '-'}
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-medium">Department</p>
              <p className="text-sm font-semibold text-gray-900 mt-1">
                {reportsToData?.department_name || '-'}
              </p>
            </div>
          </div>

          {(reportsToData?.phone || reportsToData?.manager_phone) && (
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-medium">Phone</p>
              <p className="text-sm font-semibold text-gray-900 mt-1">
                {reportsToData?.phone || reportsToData?.manager_phone}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="p-6 text-center bg-gray-50 rounded-lg border border-gray-100">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">No Manager Assigned</p>
          <p className="text-sm text-gray-500 mt-1">Contact HR to assign a reporting manager</p>
        </div>
      )}
    </div>
  );
};

export default ReportsToCard;
