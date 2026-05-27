import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { useAuthStore } from '../../store';
import { employeeService } from '../../services';
import { getUserPhoto } from '../../services/profileService';
import ProfileAvatar from '../../components/shared/ProfileAvatar';
import api from '../../services/api';
import {
  User,
  Mail,
  Phone,
  Save,
  Shield,
  Briefcase,
  AlertCircle,
  Edit3,
  X,
  Users,
  ArrowRight,
} from 'lucide-react';

const TeamLeadProfilePage = () => {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [reportsToData, setReportsToData] = useState<any>(null);
  const [formData, setFormData] = useState({
    address: '',
    city: '',
    state: '',
    pincode: '',
    emergencyContactName: '',
    emergencyContactNumber: '',
    personalEmail: '',
    alternatePhone: '',
  });
  const [bankData, setBankData] = useState({
    bankName: '',
    accountNumber: '',
    ifscCode: '',
  });

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const managersRes = await api.get('/employees', { params: { per_page: 100 } });
      let mgrData: any[] = [];
      if (managersRes?.data) {
        if (Array.isArray(managersRes.data)) mgrData = managersRes.data;
        else if (managersRes.data?.data) mgrData = Array.isArray(managersRes.data.data) ? managersRes.data.data : [];
      }

      if (user?.id) {
        const userRes = await api.get(`/employees/${user.id}`);
        if (userRes?.data?.data) {
          const d = userRes.data.data;
          setFormData(prev => ({
            ...prev,
            address: d.address || '',
            city: d.city || '',
            state: d.state || '',
            pincode: d.pincode || '',
            emergencyContactName: d.emergencyContactName || d.emergency_contact_name || '',
            emergencyContactNumber: d.emergencyContactNumber || d.emergency_contact || d.emergency_contact_number || '',
            personalEmail: d.personalEmail || d.personal_email || '',
            alternatePhone: d.alternatePhone || d.alternate_phone || '',
          }));
          if (d.reporting_to) {
            const manager = mgrData.find((m: any) => m.id === d.reporting_to);
            setReportsToData(manager);
          }
        }
      }
    } catch (error) {
      // Failed to load profile
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        ...formData,
        emergency_contact_name: formData.emergencyContactName,
        emergency_contact: formData.emergencyContactNumber,
      };
      await employeeService.updateProfile(payload);
      setIsEditing(false);
    } catch (error) {
      // Failed to save profile
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout role="team_lead" title="">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-600 via-teal-700 to-emerald-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <h1 className="text-2xl font-bold">My Profile</h1>
            <p className="mt-1 text-teal-100">Manage your personal and professional information</p>
          </div>
        </div>

        {/* Profile Header */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar with upload */}
            <ProfileAvatar
              photo={getUserPhoto(user)}
              name={user?.name}
              size="lg"
              editable
              gradient="from-teal-500 to-emerald-600"
            />

            {/* Info */}
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-2xl font-bold text-gray-900 truncate max-w-xs" title={user?.name}>
                {user?.name}
              </h2>
              <p className="text-gray-600 mt-1">{user?.designation || 'Team Lead'}</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                <span className="px-3 py-1 bg-teal-100 text-teal-700 text-xs font-medium rounded-lg">{user?.employeeId || (user as any)?.employee_id || '-'}</span>
                <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg">{user?.department}</span>
                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-lg">Active</span>
              </div>
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
                isEditing ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-teal-50 text-teal-600 hover:bg-teal-100'
              }`}
            >
              {isEditing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal */}
          <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-teal-600" />
              Personal Information
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {(['address', 'city', 'state', 'pincode'] as const).map(field => (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">{field}</label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData[field]}
                        onChange={e => setFormData({ ...formData, [field]: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                      />
                    ) : (
                      <p className="text-gray-900 font-medium">{formData[field] || '-'}</p>
                    )}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Name</label>
                  {isEditing ? (
                    <input type="text" value={formData.emergencyContactName} onChange={e => setFormData({ ...formData, emergencyContactName: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500" />
                  ) : (
                    <p className="text-gray-900 font-medium">{formData.emergencyContactName || '-'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Emergency Contact Number</label>
                  {isEditing ? (
                    <input type="text" value={formData.emergencyContactNumber} onChange={e => setFormData({ ...formData, emergencyContactNumber: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500" />
                  ) : (
                    <p className="text-gray-900 font-medium">{formData.emergencyContactNumber || '-'}</p>
                  )}
                </div>
              </div>
              {isEditing && (
                <div className="flex gap-3 pt-4">
                  <button onClick={() => setIsEditing(false)} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">Cancel</button>
                  <button onClick={handleSave} disabled={isSaving} className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 font-medium">
                    <Save className="w-4 h-4 inline mr-2" />{isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Phone className="w-5 h-5 text-teal-600" />
              Contact Information
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Official Email</label>
                <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <p className="text-gray-900 font-medium flex-1 truncate">{user?.email}</p>
                  <span className="px-2 py-0.5 rounded bg-gray-200 text-gray-600 text-xs font-semibold">Locked</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Personal Email</label>
                {isEditing ? (
                  <input type="email" value={formData.personalEmail} onChange={e => setFormData({ ...formData, personalEmail: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500" placeholder="your.email@example.com" />
                ) : (
                  <p className="text-gray-900 font-medium">{formData.personalEmail || '-'}</p>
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
                  <input type="text" value={formData.alternatePhone} onChange={e => setFormData({ ...formData, alternatePhone: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500" placeholder="+91 XXXXXXXXXX" />
                ) : (
                  <p className="text-gray-900 font-medium">{formData.alternatePhone || '-'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Employment Details */}
          <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-teal-600" />
              Employment Details
            </h3>
            <div className="space-y-3">
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs font-medium text-gray-500 uppercase">Employee ID</p>
                <p className="text-lg font-bold text-gray-900 mt-1">{user?.employeeId || (user as any)?.employee_id || user?.id || '-'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-xs font-medium text-gray-500 uppercase">Role</p>
                  <p className="font-semibold text-gray-900 mt-1 capitalize">{user?.role?.replace('_', ' ')}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-xs font-medium text-gray-500 uppercase">Department</p>
                  <p className="font-semibold text-gray-900 mt-1">{(user as any)?.department_name || user?.department || '-'}</p>
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs font-medium text-gray-500 uppercase">Designation</p>
                <p className="font-semibold text-gray-900 mt-1">{user?.designation}</p>
              </div>
              <p className="text-xs text-gray-500 mt-3 p-2 bg-teal-50 rounded text-center">Employment details are managed by HR and cannot be edited.</p>
            </div>
          </div>

          {/* Reports To */}
          <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-600" />
              Reports To
            </h3>
            {reportsToData ? (
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-lg border border-teal-100">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                      {(reportsToData?.name || [reportsToData?.first_name, reportsToData?.last_name].filter(Boolean).join(' '))?.charAt(0)?.toUpperCase() || 'M'}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 uppercase font-medium">Manager</p>
                      <p className="text-lg font-bold text-gray-900 mt-1">
                        {reportsToData?.name || [reportsToData?.first_name, reportsToData?.last_name].filter(Boolean).join(' ') || '-'}
                      </p>
                      <p className="text-sm text-gray-600 mt-0.5">{reportsToData?.designation || reportsToData?.role?.replace('_', ' ') || '-'}</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-teal-500 flex-shrink-0" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500 uppercase font-medium">Email</p>
                    <p className="text-sm font-semibold text-gray-900 mt-1 break-all">{reportsToData?.email || '-'}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500 uppercase font-medium">Department</p>
                    <p className="text-sm font-semibold text-gray-900 mt-1">{reportsToData?.department_name || '-'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center bg-gray-50 rounded-lg border border-gray-100">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600 font-medium">No Manager Assigned</p>
                <p className="text-sm text-gray-500 mt-1">Contact HR to assign a reporting manager</p>
              </div>
            )}
          </div>

          {/* Bank Details */}
          <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6 lg:col-span-2">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-teal-600" />
              Bank Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Bank Name', key: 'bankName' as const },
                { label: 'Account Number', key: 'accountNumber' as const },
                { label: 'IFSC Code', key: 'ifscCode' as const },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  {isEditing ? (
                    <input type="text" value={bankData[key]} onChange={e => setBankData({ ...bankData, [key]: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500" />
                  ) : (
                    <p className="text-gray-900 font-medium">{bankData[key] || '-'}</p>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-4 p-2 bg-amber-50 rounded flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              Bank details require HR approval for security reasons.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeamLeadProfilePage;
