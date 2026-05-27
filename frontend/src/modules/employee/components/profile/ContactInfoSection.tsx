import { useCallback } from 'react';
import { Phone, Mail } from 'lucide-react';
import { useAuthStore } from '../../../../store';
import type { ProfileFormData } from '../../../../utils/profileUtils';

interface ContactInfoSectionProps {
  formData: ProfileFormData;
  setFormData: React.Dispatch<React.SetStateAction<ProfileFormData>>;
  isEditing: boolean;
}

const ContactInfoSection = ({ formData, setFormData, isEditing }: ContactInfoSectionProps) => {
  const { user } = useAuthStore();

  const handleChange = useCallback(
    (field: keyof ProfileFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    },
    [setFormData],
  );

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Phone className="w-5 h-5 text-blue-600" />
        Contact Information
      </h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Official Email</label>
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
            <Mail className="w-5 h-5 text-gray-400" />
            <p className="text-gray-900 font-medium flex-1 truncate">{user?.email}</p>
            <span className="ml-auto px-2 py-0.5 rounded bg-gray-200 text-gray-600 text-xs sm:text-xs md:text-sm font-semibold flex items-center justify-center min-w-[48px] text-center">
              Locked
            </span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Personal Email</label>
          {isEditing ? (
            <input
              type="email"
              value={formData.personalEmail}
              onChange={handleChange('personalEmail')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="your.email@example.com"
            />
          ) : (
            <p className="text-gray-900 font-medium">
              <span
                className="break-words truncate max-w-full sm:max-w-xs"
                style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                title={formData.personalEmail}
              >
                {formData.personalEmail || '-'}
              </span>
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
            <Phone className="w-5 h-5 text-gray-400" />
            <p className="text-gray-900 font-medium">{user?.phone || 'Not provided'}</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Alternate Phone</label>
          {isEditing ? (
            <input
              type="text"
              value={formData.alternatePhone}
              onChange={handleChange('alternatePhone')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="+91 XXXXXXXXXX"
            />
          ) : (
            <p className="text-gray-900 font-medium">
              <span
                className="break-words truncate max-w-full sm:max-w-xs"
                style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                title={formData.alternatePhone}
              >
                {formData.alternatePhone || '-'}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactInfoSection;
