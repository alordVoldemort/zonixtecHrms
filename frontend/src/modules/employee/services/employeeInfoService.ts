import api from '../../../services/api';
import type { ApiResponse } from '../../../types';

export interface EmployeeInfoForm {
  id?: number;
  user_id?: number;
  // Personal
  full_name: string;
  blood_group: string;
  gender: string;
  marital_status: string;
  mother_tongue: string;
  date_of_birth: string;
  personal_phone: string;
  personal_email: string;
  aadhaar_number: string;
  pan_number: string;
  // Emergency
  emergency_name: string;
  emergency_relation: string;
  emergency_phone: string;
  // Address
  current_address: string;
  permanent_address: string;
  // Bank
  bank_name: string;
  branch_name: string;
  account_number: string;
  ifsc_code: string;
  uan_number: string;
}

export const EMPTY_FORM: EmployeeInfoForm = {
  full_name: '', blood_group: '', gender: '', marital_status: '',
  mother_tongue: '', date_of_birth: '', personal_phone: '',
  personal_email: '', aadhaar_number: '', pan_number: '',
  emergency_name: '', emergency_relation: '', emergency_phone: '',
  current_address: '', permanent_address: '',
  bank_name: '', branch_name: '', account_number: '', ifsc_code: '', uan_number: '',
};

export const employeeInfoService = {
  get: async (): Promise<ApiResponse<EmployeeInfoForm | null>> => {
    const r = await api.get('/employee-info');
    return r.data;
  },
  save: async (data: EmployeeInfoForm): Promise<ApiResponse<null>> => {
    const r = await api.put('/employee-info', data);
    return r.data;
  },
  getAll: async (): Promise<ApiResponse<(EmployeeInfoForm & { user_name: string; user_email: string; employee_id: string; role: string; department: string })[]>> => {
    const r = await api.get('/employee-info/all');
    return r.data;
  },
  getById: async (id: number): Promise<ApiResponse<EmployeeInfoForm & { user?: { name: string; email: string; employee_id: string } }>> => {
    const r = await api.get(`/employee-info/${id}`);
    return r.data;
  },
};
