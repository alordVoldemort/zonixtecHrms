import api from '../../../services/api';
import type { Payslip, ApiResponse } from '../../../types';

export const payrollService = {
  // Get current month payslip for employee
  getCurrentPayslip: async (): Promise<ApiResponse<Payslip>> => {
    const response = await api.get('/payroll/current');
    return response.data;
  },

  // Get my payslips history
  getMyPayslips: async (year?: number): Promise<ApiResponse<Payslip[]>> => {
    const response = await api.get('/payroll/history', { params: { year } });
    return response.data;
  },

  // Get payslip by ID
  getPayslipById: async (id: number): Promise<ApiResponse<Payslip>> => {
    const response = await api.get(`/payroll/${id}`);
    return response.data;
  },

  // Download payslip PDF
  downloadPayslip: async (month: number, year: number): Promise<Blob> => {
    const response = await api.get(`/payroll/download?month=${month}&year=${year}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Get all payrolls for HR
  getPayrolls: async (month: number, year: number): Promise<ApiResponse<unknown[]>> => {
    const response = await api.get('/payroll', { params: { month, year } });
    return response.data;
  },

  // Generate single payslip (HR only)
  generatePayslip: async (userId: number, month: number, year: number): Promise<ApiResponse<{ id: number }>> => {
    const response = await api.post('/payroll/generate', { user_id: userId, month, year });
    return response.data;
  },

  // Bulk generate payslips (HR only)
  bulkGeneratePayslips: async (month: number, year: number): Promise<ApiResponse<{ generated: number; skipped: number }>> => {
    const response = await api.post('/payroll/bulk-generate', { month, year });
    return response.data;
  },

  // Update payslip (HR only)
  updatePayslip: async (id: number, data: Record<string, unknown>): Promise<ApiResponse<null>> => {
    const response = await api.put(`/payroll/${id}`, data);
    return response.data;
  },

  // Send payslip to employee (HR only)
  sendPayslip: async (id: number): Promise<ApiResponse<{ message: string; email: string }>> => {
    const response = await api.post(`/payroll/${id}/send`);
    return response.data;
  },

  // Bulk send payslips (HR only)
  bulkSendPayslips: async (month: number, year: number): Promise<ApiResponse<{ sent: number; failed: number }>> => {
    const response = await api.post('/payroll/bulk-send', { month, year });
    return response.data;
  },
};
