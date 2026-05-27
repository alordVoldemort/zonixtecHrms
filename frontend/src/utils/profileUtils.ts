/** Manager / reports-to record returned by the backend */
export interface ManagerInfo {
  id?: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  designation?: string;
  role?: string;
  email?: string;
  manager_email?: string;
  department_name?: string;
  phone?: string;
  manager_phone?: string;
}

/** Extra snake_case fields the backend may attach to the User object */
export interface UserBackendFields {
  employee_id?: string;
  department_name?: string;
  joining_date?: string;
}

export interface ProfileFormData {
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergencyContactName: string;
  emergencyContactNumber: string;
  personalEmail: string;
  alternatePhone: string;
}

export interface BankFormData {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
}

const PRIVILEGED_ROLES = new Set(['hr_admin', 'super_admin', 'manager', 'team_lead']);

export function isPrivilegedRole(role?: string): boolean {
  return PRIVILEGED_ROLES.has(role ?? '');
}

export function mapProfileDataToForm(
  userData: Record<string, unknown>,
): Partial<ProfileFormData> {
  return {
    address: typeof userData.address === 'string' ? userData.address : '',
    city: typeof userData.city === 'string' ? userData.city : '',
    state: typeof userData.state === 'string' ? userData.state : '',
    pincode: typeof userData.pincode === 'string' ? userData.pincode : '',
    emergencyContactName:
      (userData.emergencyContactName as string) ||
      (userData.emergency_contact_name as string) ||
      '',
    emergencyContactNumber:
      (userData.emergencyContactNumber as string) ||
      (userData.emergency_contact as string) ||
      (userData.emergency_contact_number as string) ||
      '',
    personalEmail:
      (userData.personalEmail as string) || (userData.personal_email as string) || '',
    alternatePhone:
      (userData.alternatePhone as string) || (userData.alternate_phone as string) || '',
  };
}

export function extractManagerFromProfile(
  userData: Record<string, unknown>,
): ManagerInfo | null {
  if (userData.manager_first_name || userData.manager_last_name || userData.manager_email) {
    return {
      first_name: userData.manager_first_name as string | undefined,
      last_name: userData.manager_last_name as string | undefined,
      email: userData.manager_email as string | undefined,
      department_name: userData.department_name as string | undefined,
      designation: (userData.manager_designation as string) || 'Manager',
    };
  }
  return null;
}

export function buildUpdatePayload(formData: ProfileFormData) {
  return {
    ...formData,
    emergency_contact_name: formData.emergencyContactName,
    emergency_contact: formData.emergencyContactNumber,
  };
}

export function formatJoiningDate(joiningDate?: string, createdAt?: string): string {
  const dateStr = typeof joiningDate === 'string' && joiningDate ? joiningDate : createdAt;
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
