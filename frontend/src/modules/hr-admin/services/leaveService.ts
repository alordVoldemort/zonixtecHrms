import api from '../../../services/api';
import type { LeaveRequest, LeaveBalance, ApiResponse, PaginatedResponse } from '../../../types';

export const leaveService = {
  // Get leave balance
  getLeaveBalance: async (): Promise<ApiResponse<LeaveBalance>> => {
    const response = await api.get('/leave/balance');
    return response.data;
  },

  // Apply leave
  applyLeave: async (data: {
    leaveType: string;
    fromDate: string;
    toDate: string;
    isHalfDay: boolean;
    halfDayType?: string;
    reason: string;
    reasonCategory: string;
    document?: File;
  }): Promise<ApiResponse<LeaveRequest>> => {
    // Convert camelCase to snake_case for backend
    const payload: Record<string, any> = {
      leave_type: data.leaveType,
      start_date: data.fromDate,
      end_date: data.toDate,
      reason: data.reason,
      is_half_day: data.isHalfDay,
    };
    
    // Add optional fields
    if (data.halfDayType) payload.half_day_type = data.halfDayType;
    if (data.reasonCategory) payload.reason_category = data.reasonCategory;
    
    // If there's a document, use FormData
    if (data.document) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      });
      formData.append('document', data.document);
      const response = await api.post('/leave/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    }
    
    // No document - send as JSON
    const response = await api.post('/leave/apply', payload);
    return response.data;
  },

  // Get my leave requests
  getMyLeaves: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    year?: number;
  }): Promise<ApiResponse<LeaveRequest[]>> => {
    const response = await api.get('/leave/history', { params });
    // Transform snake_case to camelCase
    const data = response.data;
    if (data.success && Array.isArray(data.data)) {
      data.data = data.data.map((leave: any) => ({
        id: leave.id,
        employeeId: leave.user_id,
        leaveType: leave.leave_type,
        fromDate: leave.start_date,
        toDate: leave.end_date,
        days: leave.days,
        isHalfDay: leave.is_half_day === 1 || leave.is_half_day === true,
        halfDayType: leave.half_day_type,
        reason: leave.reason,
        reasonCategory: leave.reason_category,
        document: leave.document_path,
        status: leave.status,
        approvedBy: leave.approved_by,
        rejectionReason: leave.rejection_reason,
        createdAt: leave.created_at,
      }));
    }
    return data;
  },

  // Cancel leave request
  cancelLeave: async (id: number): Promise<ApiResponse<{ message: string }>> => {
    const response = await api.delete(`/leave/${id}`);
    return response.data;
  },

  // Get team leaves (for team leads, managers, hr)
  getTeamLeaves: async (params?: {
    month?: number;
    year?: number;
  }): Promise<ApiResponse<LeaveRequest[]>> => {
    const response = await api.get('/leave/team', { params });
    // Transform snake_case to camelCase
    const data = response.data;
    if (data.success && data.data?.leaves && Array.isArray(data.data.leaves)) {
      // The API returns { leaves: [...], period: {...} }
      const transformedLeaves = data.data.leaves.map((leave: any) => ({
        id: leave.id,
        employeeId: leave.user_id,
        employeeName: leave.first_name && leave.last_name 
          ? `${leave.first_name} ${leave.last_name}` 
          : (leave.employee_name || `Employee #${leave.user_id}`),
        leaveType: leave.leave_type,
        fromDate: leave.start_date,
        toDate: leave.end_date,
        days: leave.days,
        isHalfDay: leave.is_half_day === 1 || leave.is_half_day === true,
        halfDayType: leave.half_day_type,
        reason: leave.reason,
        reasonCategory: leave.reason_category,
        document: leave.document_path,
        status: leave.status,
        approvedBy: leave.approved_by,
        rejectionReason: leave.rejection_reason,
        createdAt: leave.created_at,
      }));
      return { ...data, data: transformedLeaves };
    }
    return { ...data, data: [] };
  },

  // Get pending approvals (for leads/managers)
  getPendingApprovals: async (): Promise<ApiResponse<LeaveRequest[]>> => {
    const response = await api.get('/leave/pending');
    // Transform snake_case to camelCase
    const data = response.data;
    if (data.success && Array.isArray(data.data)) {
      data.data = data.data.map((leave: any) => ({
        id: leave.id,
        employeeId: leave.user_id,
        // Combine first_name and last_name
        employeeName: leave.first_name && leave.last_name 
          ? `${leave.first_name} ${leave.last_name}` 
          : (leave.employee_name || `Employee #${leave.user_id}`),
        leaveType: leave.leave_type,
        fromDate: leave.start_date,
        toDate: leave.end_date,
        days: leave.days,
        isHalfDay: leave.is_half_day === 1 || leave.is_half_day === true,
        halfDayType: leave.half_day_type,
        reason: leave.reason,
        reasonCategory: leave.reason_category,
        document: leave.document_path,
        status: leave.status,
        approvedBy: leave.approved_by,
        rejectionReason: leave.rejection_reason,
        createdAt: leave.created_at,
      }));
    }
    return data;
  },

  // Approve leave request
  approveLeave: async (id: number, remarks?: string): Promise<ApiResponse<LeaveRequest>> => {
    const response = await api.put(`/leave/${id}/approve`, { remarks });
    return response.data;
  },

  // Reject leave request
  rejectLeave: async (id: number, reason: string): Promise<ApiResponse<LeaveRequest>> => {
    const response = await api.put(`/leave/${id}/reject`, { rejection_reason: reason });
    return response.data;
  },

  // Get all leaves (HR)
  getAllLeaves: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    employeeId?: number;
  }): Promise<ApiResponse<PaginatedResponse<LeaveRequest>>> => {
    const response = await api.get('/leave/all', { params });
    return response.data;
  },

  // Adjust leave balance (HR)
  adjustLeaveBalance: async (data: {
    employeeId: number;
    leaveType: string;
    adjustment: number;
    reason: string;
  }): Promise<ApiResponse<LeaveBalance>> => {
    const response = await api.post('/leave/adjust-balance', data);
    return response.data;
  },

  // Recalculate leave balances (HR/Admin only)
  recalculateBalances: async (): Promise<ApiResponse<any>> => {
    const response = await api.post('/leave/recalculate');
    return response.data;
  },
};
