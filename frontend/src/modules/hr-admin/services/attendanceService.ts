import api from '../../../services/api';
import type { Attendance, PunchState, ApiResponse, PaginatedResponse, AttendanceStatus } from '../../../types';
import type { RawAttendanceRecord } from '../../../utils/attendanceUtils';

/** Full shape returned by GET /attendance/monthly */
export interface MonthlyAttendanceApiData {
  records: RawAttendanceRecord[];
  period: { month: number; year: number };
  summary: {
    late_marks: number;
    late_penalty: 'none' | 'half_day' | 'full_day';
    late_penalty_desc: string;
  };
}

export interface AttendanceOverview {
  date: string;
  total_employees: number;
  present_today: number;
  half_day_today: number;
  absent_today: number;
  on_leave_today: number;
  late_today: number;
  wfh_today: number;
  attendance_rate: number;
}

export interface EmployeeAttendance {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department_name: string;
  designation: string;
  role: string;
  punch_in: string | null;
  punch_out: string | null;
  status: AttendanceStatus | null;
  working_hours: number | null;
  joined_date?: string;
  is_online?: number | null;
  last_seen?: string | null;
  notes?: string | null;
}

export interface EmployeeMonthlyAttendance {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department_name: string;
  designation: string;
  role: string;
  total_records: number;
  present: number;
  half_day: number;
  absent: number;
  wfh: number;
  leave: number;
  late: number;
  total_hours: number;
  avg_hours: number;
}

interface AllEmployeesResponse {
  date: string;
  employees: EmployeeAttendance[];
  summary: {
    total: number;
    present: number;
    half_day: number;
    absent: number;
    wfh: number;
    late: number;
    not_punched: number;
  };
}

export const attendanceService = {
  // Get punch state
  getPunchState: async (): Promise<ApiResponse<PunchState>> => {
    const response = await api.get('/attendance/punch-state');
    return response.data;
  },

  // Punch in with geolocation
  punchIn: async (location: { latitude: number; longitude: number }): Promise<ApiResponse<Attendance>> => {
    const response = await api.post('/attendance/punch-in', location);
    return response.data;
  },

  // Punch out
  punchOut: async (): Promise<ApiResponse<Attendance>> => {
    const response = await api.post('/attendance/punch-out');
    return response.data;
  },

  // Get today's attendance
  getTodayAttendance: async (): Promise<ApiResponse<Attendance>> => {
    const response = await api.get('/attendance/today');
    return response.data;
  },

  // Get monthly attendance (records + summary + period)
  getMonthlyAttendance: async (
    month: number,
    year: number,
  ): Promise<ApiResponse<MonthlyAttendanceApiData>> => {
    const response = await api.get('/attendance/monthly', { params: { month, year } });
    return response.data;
  },

  // Get attendance history
  getAttendanceHistory: async (params: {
    page?: number;
    limit?: number;
    month?: number;
    year?: number;
    status?: string;
  }): Promise<ApiResponse<PaginatedResponse<Attendance>>> => {
    const response = await api.get('/attendance/history', { params });
    return response.data;
  },

  // Apply late coming request
  applyLateRequest: async (data: { date: string; reason: string }): Promise<ApiResponse<{ message: string }>> => {
    const response = await api.post('/attendance/late-request', data);
    return response.data;
  },

  // Apply WFH request
  applyWfhRequest: async (data: { date: string; reason: string }): Promise<ApiResponse<{ message: string }>> => {
    const response = await api.post('/attendance/wfh-request', data);
    return response.data;
  },

  // Get team attendance (for leads/managers)
  getTeamAttendance: async (date: string): Promise<ApiResponse<Attendance[]>> => {
    const response = await api.get('/attendance/team', { params: { date } });
    // Handle response format from backend
    const data = response.data;
    if (data.success && data.data?.team) {
      return { ...data, data: data.data.team };
    }
    return data;
  },

  // Get attendance overview (HR only)
  getOverview: async (date: string): Promise<ApiResponse<AttendanceOverview>> => {
    const response = await api.get('/attendance/overview', { params: { date } });
    return response.data;
  },

  // Get all employees attendance (HR only)
  getAllEmployeesAttendance: async (params: {
    date: string;
    department?: string;
    status?: string;
    search?: string;
  }): Promise<ApiResponse<AllEmployeesResponse>> => {
    const response = await api.get('/attendance/all-employees', { params });
    return response.data;
  },

  // Get monthly attendance summary for ALL employees (HR only)
  getMonthlyAllEmployees: async (params: {
    month: number;
    year: number;
    search?: string;
    department?: string;
  }): Promise<ApiResponse<{ month: number; year: number; period: string; employees: import('./attendanceService').EmployeeMonthlyAttendance[] }>> => {
    const response = await api.get('/attendance/monthly-all-employees', { params });
    return response.data;
  },

  // Correct attendance (HR only)
  correctAttendance: async (data: {
    employeeId: number;
    date: string;
    status: string;
    remarks: string;
  }): Promise<ApiResponse<Attendance>> => {
    const response = await api.post('/attendance/correct', data);
    return response.data;
  },
};
