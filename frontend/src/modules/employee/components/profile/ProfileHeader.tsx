import { useAuthStore } from '../../../../store';
import { getUserPhoto } from '../../../../services/profileService';
import ProfileAvatar from "../../../../components/shared/ProfileAvatar";
import { Edit3, X } from 'lucide-react';
import type { UserBackendFields } from '../../../../utils/profileUtils';

interface ProfileHeaderProps {
  isEditing: boolean;
  onToggleEdit: () => void;
}

const ProfileHeader = ({ isEditing, onToggleEdit }: ProfileHeaderProps) => {
  const { user } = useAuthStore();

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <ProfileAvatar
          photo={getUserPhoto(user)}
          name={user?.name}
          size="lg"
          editable
          gradient="from-blue-500 to-blue-600"
        />

        <div className="flex-1 text-center sm:text-left">
          <h2
            className="text-2xl font-bold text-gray-900 break-words truncate max-w-full sm:max-w-xs mx-auto sm:mx-0"
            style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
            title={user?.name}
          >
            {user?.name}
          </h2>
          <p
            className="text-gray-600 mt-1 break-words truncate max-w-full sm:max-w-xs mx-auto sm:mx-0"
            style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
            title={user?.designation || 'Employee'}
          >
            {user?.designation || 'Employee'}
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3 w-full">
            <span
              className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-lg break-words truncate max-w-[120px] sm:max-w-[180px]"
              style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
              title={user?.employeeId || (user as unknown as UserBackendFields)?.employee_id}
            >
              {user?.employeeId || (user as unknown as UserBackendFields)?.employee_id}
            </span>
            <span
              className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg break-words truncate max-w-[120px] sm:max-w-[180px]"
              style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
              title={user?.department}
            >
              {user?.department}
            </span>
            <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-lg">
              Active
            </span>
          </div>
        </div>

        <button
          onClick={onToggleEdit}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
            isEditing
              ? 'bg-red-50 text-red-600 hover:bg-red-100'
              : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
          }`}
        >
          {isEditing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
          {isEditing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>
    </div>
  );
};

export default ProfileHeader;
