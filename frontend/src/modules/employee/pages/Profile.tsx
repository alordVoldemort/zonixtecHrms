import { useState, useCallback } from "react";
import { DashboardLayout } from "../../../components/layout";
import { useAuthStore } from "../../../store";
import { AlertCircle } from "lucide-react";
import type { UserRole } from "../../../types";
import { useProfile } from "../hooks/useProfile";
import {
  ProfileHeader,
  PersonalInfoForm,
  ContactInfoSection,
  EmploymentDetails,
  ReportsToCard,
  BankDetailsForm,
} from "../components/profile";

const ProfilePage = () => {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);

  const {
    formData,
    bankData,
    reportsToData,
    isLoading,
    error,
    isSaving,
    setFormData,
    setBankData,
    handleSave,
  } = useProfile();

  const handleSaveAndClose = useCallback(async () => {
    const ok = await handleSave();
    if (ok) setIsEditing(false);
  }, [handleSave]);

  if (isLoading) {
    return (
      <DashboardLayout role={(user?.role as UserRole) || "employee"} title="">
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="text-sm text-gray-500">Loading profile...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={(user?.role as UserRole) || "employee"} title="">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <h1 className="text-2xl font-bold">My Profile</h1>
            <p className="mt-1 text-blue-100">
              Manage your personal and professional information
            </p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Profile Header Card */}
        <ProfileHeader
          isEditing={isEditing}
          onToggleEdit={() => setIsEditing((v) => !v)}
        />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PersonalInfoForm
            formData={formData}
            setFormData={setFormData}
            isEditing={isEditing}
            isSaving={isSaving}
            onSave={handleSaveAndClose}
            onCancel={() => setIsEditing(false)}
          />
          <ContactInfoSection
            formData={formData}
            setFormData={setFormData}
            isEditing={isEditing}
          />
          <EmploymentDetails />
          <ReportsToCard reportsToData={reportsToData} />
          <BankDetailsForm
            bankData={bankData}
            setBankData={setBankData}
            isEditing={isEditing}
          />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;
