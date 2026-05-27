import { useCallback } from 'react';
import { User, Save } from 'lucide-react';
import type { ProfileFormData } from '../../../../utils/profileUtils';

interface PersonalInfoFormProps {
  formData: ProfileFormData;
  setFormData: React.Dispatch<React.SetStateAction<ProfileFormData>>;
  isEditing: boolean;
  isSaving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

const PersonalInfoForm = ({
  formData,
  setFormData,
  isEditing,
  isSaving,
  onSave,
  onCancel,
}: PersonalInfoFormProps) => {
  const handleChange = useCallback(
    (field: keyof ProfileFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    },
    [setFormData],
  );

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <User className="w-5 h-5 text-blue-600" />
        Personal Information
      </h3>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.address}
                onChange={handleChange('address')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                <span
                  className="break-words truncate max-w-full sm:max-w-xs"
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                  title={formData.address}
                >
                  {formData.address && formData.address.trim() !== '' ? formData.address : 'N/A'}
                </span>
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.city}
                onChange={handleChange('city')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                <span
                  className="break-words truncate max-w-full sm:max-w-xs"
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                  title={formData.city}
                >
                  {formData.city && formData.city.trim() !== '' ? formData.city : 'N/A'}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.state}
                onChange={handleChange('state')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                <span
                  className="break-words truncate max-w-full sm:max-w-xs"
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                  title={formData.state}
                >
                  {formData.state && formData.state.trim() !== '' ? formData.state : 'N/A'}
                </span>
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label>
            {isEditing ? (
              <input
                type="text"
                value={formData.pincode}
                onChange={handleChange('pincode')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                <span
                  className="break-words truncate max-w-full sm:max-w-xs"
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                  title={formData.pincode}
                >
                  {formData.pincode && formData.pincode.trim() !== '' ? formData.pincode : 'N/A'}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Emergency Contact Name
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formData.emergencyContactName}
                onChange={handleChange('emergencyContactName')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                <span
                  className="break-words truncate max-w-full sm:max-w-xs"
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                  title={formData.emergencyContactName}
                >
                  {formData.emergencyContactName || '-'}
                </span>
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Emergency Contact Number
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formData.emergencyContactNumber}
                onChange={handleChange('emergencyContactNumber')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                <span
                  className="break-words truncate max-w-full sm:max-w-xs"
                  style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                  title={formData.emergencyContactNumber}
                >
                  {formData.emergencyContactNumber || '-'}
                </span>
              </p>
            )}
          </div>
        </div>

        {isEditing && (
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              disabled={isSaving}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
            >
              <Save className="w-4 h-4 inline mr-2" />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PersonalInfoForm;
