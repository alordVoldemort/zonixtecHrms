import api from '../../../services/api';
import type { User, ApiResponse, PaginatedResponse } from '../../../types';

export const employeeService = {
  // Get all employees
  getEmployees: async (params?: {
    page?: number;
    limit?: number;
    department?: string;
    role?: string;
    search?: string;
  }): Promise<ApiResponse<PaginatedResponse<User>>> => {
    const response = await api.get('/employees', { params });
    return response.data;
  },

  // Get employee by ID
  getEmployeeById: async (id: number): Promise<ApiResponse<User>> => {
    const response = await api.get(`/employees/${id}`);
    return response.data;
  },

  // Create employee
  createEmployee: async (data: Partial<User> & {
    password: string;
  }): Promise<ApiResponse<User>> => {
    const response = await api.post('/employees', data);
    return response.data;
  },

  // Update employee
  updateEmployee: async (id: number, data: Partial<User>): Promise<ApiResponse<User>> => {
    const response = await api.patch(`/employees/${id}`, data);
    return response.data;
  },

  // Activate/Deactivate employee
  toggleEmployeeStatus: async (id: number, isActive: boolean): Promise<ApiResponse<User>> => {
    const response = await api.patch(`/employees/${id}/status`, { isActive });
    return response.data;
  },

  // Get team members
  getTeamMembers: async (): Promise<ApiResponse<User[]>> => {
    const response = await api.get('/employees/team');
    return response.data;
  },

  // Get department members
  getDepartmentMembers: async (): Promise<ApiResponse<User[]>> => {
    const response = await api.get('/employees/department');
    return response.data;
  },

  // Update profile
  updateProfile: async (data: {
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    emergencyContactName?: string;
    emergencyContactNumber?: string;
    personalEmail?: string;
    alternatePhone?: string;
  }): Promise<ApiResponse<User>> => {
    const response = await api.put('/profile', data);
    return response.data;
  },

  // Update bank details (requires approval)
  updateBankDetails: async (data: {
    bankName: string;
    accountNumber: string;
    ifscCode: string;
  }): Promise<ApiResponse<{ message: string }>> => {
    const response = await api.post('/employees/bank-details', data);
    return response.data;
  },
};
