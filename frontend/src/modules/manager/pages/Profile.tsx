import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { employeeService } from '../../../services';
import { getUserPhoto } from '../../../services/profileService';
import ProfileAvatar from '../../../components/shared/ProfileAvatar';
import api from '../../../services/api';
import { 
  Mail, 
  Phone, 
  Save, 
  Briefcase,
  MapPin,
  AlertCircle,
  CheckCircle2,
  Edit3,
  X,
  Award,
  Building2,
  Star,
  Users
} from 'lucide-react';

const ManagerProfilePage = () => {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [, setReportsToData] = useState<any>(null);
  const [, setManagers] = useState<any[]>([]);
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
  // bankData state kept for potential future use
  useState({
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
        if (Array.isArray(managersRes.data)) {
          mgrData = managersRes.data;
        } else if (managersRes.data?.data) {
          mgrData = Array.isArray(managersRes.data.data) ? managersRes.data.data : [];
        }
      }
      setManagers(mgrData);

      if (user?.id) {
        const userRes = await api.get(`/employees/${user.id}`);
        if (userRes?.data) {
          const userData = Array.isArray(userRes.data) ? userRes.data[0] : userRes.data;
          if (userData?.reporting_to) {
            const manager = mgrData.find(m => m.id === userData.reporting_to);
            setReportsToData(manager);
          }
        }
      }
    } catch (error) {
      // Failed to load profile data
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await employeeService.updateProfile(formData);
      setIsEditing(false);
    } catch (error) {
      // Failed to save profile
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardLayout role="manager" title="My Profile">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-600 via-rose-700 to-pink-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">My Profile</h1>
            <p className="mt-1 text-rose-100">Manage your personal and professional information</p>
          </div>
        </div>

        {/* Profile Header Card */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar with upload */}
            <div className="relative">
              <ProfileAvatar
                photo={getUserPhoto(user)}
                name={user?.name}
                size="lg"
                editable
                gradient="from-rose-500 to-pink-600"
              />
              <div className="absolute -bottom-2 -right-2 bg-green-500 rounded-full p-2 border-4 border-white z-10">
                <CheckCircle2 className="w-5 h-5 text-white" />
              </div>
            </div>
            
            {/* Info */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">{user?.name}</h2>
                  <p className="text-rose-600 font-semibold mt-1">Manager</p>
                </div>
              </div>
              <p className="text-gray-600 mb-3">{user?.designation || 'Manager'}</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="px-3 py-1 bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg">
                  {user?.employeeId || (user as any)?.employee_id || '-'}
                </span>
                <span className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg">
                  {user?.department}
                </span>
                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-lg flex items-center gap-1">
                  <Star className="w-3 h-3" /> Active
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg flex items-center gap-1">
                  <Award className="w-3 h-3" /> Manager
                </span>
              </div>
            </div>

            {/* Edit Button */}
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg transition-all font-semibold whitespace-nowrap shadow-sm hover:shadow-md ${
                isEditing
                  ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
                  : 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200'
              }`}
            >
              {isEditing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>
        </div>

        {/* Manager Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Reports</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">15</p>
                <p className="text-xs text-gray-500 mt-1">Direct reports</p>
              </div>
              <Users className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Teams</p>
                <p className="text-3xl font-bold text-green-600 mt-2">4</p>
                <p className="text-xs text-gray-500 mt-1">Department teams</p>
              </div>
              <Building2 className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Experience</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">8+ yrs</p>
                <p className="text-xs text-gray-500 mt-1">In management</p>
              </div>
              <Award className="h-8 w-8 text-purple-500 opacity-20" />
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-600" />
              Personal Information
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Address</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.address || '-'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">City</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.city || '-'}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">State</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.state || '-'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Pincode</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.pincode || '-'}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Emergency Contact</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.emergencyContactName}
                      onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.emergencyContactName || '-'}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Emergency Number</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.emergencyContactNumber}
                      onChange={(e) => setFormData({ ...formData, emergencyContactNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    />
                  ) : (
                    <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.emergencyContactNumber || '-'}</p>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 text-white rounded-lg hover:from-rose-700 hover:to-pink-700 disabled:opacity-50 transition-all font-semibold"
                  >
                    <Save className="w-4 h-4 inline mr-2" />
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
              <Phone className="w-5 h-5 text-rose-600" />
              Contact Information
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Official Email</label>
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-rose-50 to-pink-50 rounded-lg border border-rose-200">
                  <Mail className="w-5 h-5 text-rose-600 flex-shrink-0" />
                  <p className="text-gray-900 font-medium flex-1">{user?.email}</p>
                  <span className="text-xs font-semibold text-rose-700 bg-rose-100 px-2 py-1 rounded">Official</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Personal Email</label>
                {isEditing ? (
                  <input
                    type="email"
                    value={formData.personalEmail}
                    onChange={(e) => setFormData({ ...formData, personalEmail: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    placeholder="your.email@example.com"
                  />
                ) : (
                  <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.personalEmail || '-'}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={formData.alternatePhone}
                    onChange={(e) => setFormData({ ...formData, alternatePhone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                    placeholder="+91 XXXXX XXXXX"
                  />
                ) : (
                  <p className="text-gray-900 font-medium px-3 py-2 bg-gray-50 rounded-lg">{formData.alternatePhone || '-'}</p>
                )}
              </div>

              {isEditing && (
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 text-white rounded-lg hover:from-rose-700 hover:to-pink-700 disabled:opacity-50 transition-all font-semibold"
                  >
                    <Save className="w-4 h-4 inline mr-2" />
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-5 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-rose-600" />
            Professional Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-600 font-semibold uppercase mb-2">Employee ID</p>
              <p className="text-2xl font-bold text-blue-900">{user?.employeeId || (user as any)?.employee_id || '-'}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
              <p className="text-xs text-green-600 font-semibold uppercase mb-2">Department</p>
              <p className="text-2xl font-bold text-green-900">{user?.department}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
              <p className="text-xs text-purple-600 font-semibold uppercase mb-2">Designation</p>
              <p className="text-2xl font-bold text-purple-900">{user?.designation}</p>
            </div>
            <div className="p-4 bg-gradient-to-br from-rose-50 to-pink-100 rounded-lg border border-rose-200">
              <p className="text-xs text-rose-600 font-semibold uppercase mb-2">Role</p>
              <p className="text-2xl font-bold text-rose-900">Manager</p>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-6 flex items-start gap-4">
          <AlertCircle className="h-6 w-6 text-blue-700 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-blue-900">Profile Information</p>
            <p className="text-sm text-blue-800 mt-2">
              Some fields like Employee ID, Department, and Role cannot be edited as they are managed by HR. For any changes to these fields, please contact your HR administrator.
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ManagerProfilePage;
