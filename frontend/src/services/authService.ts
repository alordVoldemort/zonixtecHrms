import api from './api';
import type { LoginCredentials, OTPVerification, ApiResponse } from '../types';

interface LoginResponseData {
  temp_token: string;
  email?: string;
  otp_sent?: boolean;
  dev_otp?: string;
}

interface VerifyOtpResponseData {
  token: string;
  user: any;
}

interface ResendOtpPayload {
  temp_token: string;
}

interface ResendOtpResponseData {
  temp_token: string;
  otp_sent?: boolean;
  dev_otp?: string;
}

interface DeviceInfo {
  deviceId: string;
  deviceType: string;
  browser: string;
  os: string;
}

interface DeviceResponseData {
  token: string;
  user: any;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<ApiResponse<LoginResponseData>> {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  async verifyOtp(payload: OTPVerification): Promise<ApiResponse<VerifyOtpResponseData>> {
    const response = await api.post('/auth/verify-otp', payload);
    return response.data;
  },

  async resendOtp(payload: ResendOtpPayload): Promise<ApiResponse<ResendOtpResponseData>> {
    const response = await api.post('/auth/resend-otp', payload);
    return response.data;
  },

  async verifyDevice(payload: { email: string; deviceInfo: DeviceInfo }): Promise<ApiResponse<DeviceResponseData>> {
    const response = await api.post('/auth/verify-device', payload);
    return response.data;
  },

  async registerDevice(payload: { email: string; deviceInfo: DeviceInfo }): Promise<ApiResponse<DeviceResponseData>> {
    const response = await api.post('/auth/register-device', payload);
    return response.data;
  },

  async logout(): Promise<ApiResponse<null>> {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  async me(): Promise<ApiResponse<any>> {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // ── Admin device management ──────────────────────────
  async adminDevices(params?: Record<string, string | number>): Promise<ApiResponse<any>> {
    const response = await api.get('/auth/admin/devices', { params });
    return response.data;
  },

  async adminResetDevice(userId: number): Promise<ApiResponse<null>> {
    const response = await api.post('/auth/admin/reset-device', { user_id: userId });
    return response.data;
  },

  async adminLoginLogs(params?: Record<string, string | number>): Promise<ApiResponse<any>> {
    const response = await api.get('/auth/admin/login-logs', { params });
    return response.data;
  },
};
