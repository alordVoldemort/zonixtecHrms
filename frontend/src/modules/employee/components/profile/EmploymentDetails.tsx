import { Briefcase } from 'lucide-react';
import { useAuthStore } from '../../../../store';
import { formatJoiningDate, type UserBackendFields } from '../../../../utils/profileUtils';

const EmploymentDetails = () => {
  const { user } = useAuthStore();
  const backendUser = user as unknown as UserBackendFields;

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Briefcase className="w-5 h-5 text-blue-600" />
        Employment Details
      </h3>

      <div className="space-y-3">
        <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
          <p className="text-xs font-medium text-gray-500 uppercase">Employee ID</p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {user?.employeeId || backendUser?.employee_id || user?.id || '-'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
            <p className="text-xs font-medium text-gray-500 uppercase">Role</p>
            <p className="font-semibold text-gray-900 mt-1 capitalize">
              {user?.role?.replace('_', ' ')}
            </p>
          </div>
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
            <p className="text-xs font-medium text-gray-500 uppercase">Department</p>
            <p className="font-semibold text-gray-900 mt-1">
              {backendUser?.department_name || user?.department || '-'}
            </p>
          </div>
        </div>

        <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
          <p className="text-xs font-medium text-gray-500 uppercase">Designation</p>
          <p className="font-semibold text-gray-900 mt-1">{user?.designation}</p>
        </div>

        <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
          <p className="text-xs font-medium text-gray-500 uppercase">Joining Date</p>
          <p className="font-semibold text-gray-900 mt-1">
            {formatJoiningDate(backendUser?.joining_date, user?.createdAt)}
          </p>
        </div>

        <p className="text-xs text-gray-500 mt-3 p-2 bg-blue-50 rounded text-center">
          Employment details are managed by HR and cannot be edited.
        </p>
      </div>
    </div>
  );
};

export default EmploymentDetails;
