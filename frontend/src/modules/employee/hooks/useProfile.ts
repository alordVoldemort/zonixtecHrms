import { useState, useCallback, useEffect } from 'react';
import { useAuthStore } from '../../../store';
import { employeeService } from '../services';
import { profileService } from '../services/profileService';
import { getErrorMessage } from '../../../utils/errorHandler';
import {
  isPrivilegedRole,
  mapProfileDataToForm,
  extractManagerFromProfile,
  buildUpdatePayload,
  type ManagerInfo,
  type ProfileFormData,
  type BankFormData,
} from '../../../utils/profileUtils';

const DEFAULT_FORM: ProfileFormData = {
  address: '',
  city: '',
  state: '',
  pincode: '',
  emergencyContactName: '',
  emergencyContactNumber: '',
  personalEmail: '',
  alternatePhone: '',
};

const DEFAULT_BANK: BankFormData = {
  bankName: '',
  accountNumber: '',
  ifscCode: '',
};

export interface UseProfileReturn {
  formData: ProfileFormData;
  bankData: BankFormData;
  reportsToData: ManagerInfo | null;
  isLoading: boolean;
  error: string | null;
  isSaving: boolean;
  setFormData: React.Dispatch<React.SetStateAction<ProfileFormData>>;
  setBankData: React.Dispatch<React.SetStateAction<BankFormData>>;
  handleSave: () => Promise<boolean>;
}

export function useProfile(): UseProfileReturn {
  const { user } = useAuthStore();
  const [formData, setFormData] = useState<ProfileFormData>(DEFAULT_FORM);
  const [bankData, setBankData] = useState<BankFormData>(DEFAULT_BANK);
  const [reportsToData, setReportsToData] = useState<ManagerInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadProfileData = useCallback(async () => {
    if (!user?.id) return;
    setIsLoading(true);
    setError(null);
    try {
      const privileged = isPrivilegedRole(user.role);
      let managers: ManagerInfo[] = [];

      if (privileged) {
        managers = await profileService.getManagers();
      }

      let userData: Record<string, unknown>;
      if (privileged) {
        const res = await employeeService.getEmployeeById(user.id);
        userData = (res.data ?? {}) as Record<string, unknown>;
      } else {
        userData = (await profileService.getProfile()) as Record<string, unknown>;
      }

      setFormData((prev) => ({ ...prev, ...mapProfileDataToForm(userData) }));

      if (privileged) {
        const reportingId = userData.reporting_to as number | undefined;
        if (reportingId) {
          const mgr = managers.find((m) => m.id === reportingId) ?? null;
          setReportsToData(mgr);
        }
      } else {
        setReportsToData(extractManagerFromProfile(userData));
      }
    } catch (err) {
      console.error('[useProfile] loadProfileData failed:', err);
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleSave = useCallback(async (): Promise<boolean> => {
    setIsSaving(true);
    try {
      await employeeService.updateProfile(buildUpdatePayload(formData));
      return true;
    } catch (err) {
      console.error('[useProfile] handleSave failed:', err);
      setError(getErrorMessage(err, 'Failed to save profile changes.'));
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [formData]);

  return {
    formData,
    bankData,
    reportsToData,
    isLoading,
    error,
    isSaving,
    setFormData,
    setBankData,
    handleSave,
  };
}
