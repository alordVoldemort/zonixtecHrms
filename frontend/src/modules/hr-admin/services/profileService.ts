import api from '../../../services/api';
import { API_BASE_URL } from '../../../config/constants';
import type { User } from '../../../types';
import type { ManagerInfo } from '../../../utils/profileUtils';

/**
 * Get the full URL for a profile photo filename.
 * Backend stores just the filename (e.g. profile_5_1719000000.jpg)
 * and serves from /uploads/profiles/
 */
export function getProfilePhotoUrl(photo?: string | null): string | null {
  if (!photo) return null;
  // Already a full URL (e.g. stored as absolute URL) — use as-is
  if (photo.startsWith('http://') || photo.startsWith('https://')) return photo;
  const base = (API_BASE_URL || '').replace('/api', '');
  return `${base}/uploads/profiles/${photo}`;
}

/**
 * Get profile photo filename from user object.
 * Handles both camelCase (profilePhoto) and snake_case (profile_photo) from backend.
 */
export function getUserPhoto(user?: User | null): string | null {
  if (!user) return null;
  return user.profilePhoto || user.profile_photo || null;
}

/**
 * Upload a profile photo. Backend expects multipart/form-data with 'photo' field.
 * Allowed: jpeg, png, gif. Max 2 MB.
 * Returns { photo: filename, url: relativeUrl }
 */
export async function uploadProfilePhoto(file: File): Promise<{ photo: string; url: string }> {
  const formData = new FormData();
  formData.append('photo', file);
  const res = await api.post('/profile/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data?.data ?? res.data;
}

/**
 * Fetch the current user's profile from backend.
 */
export async function getProfile() {
  const res = await api.get('/profile');
  return res.data?.data ?? res.data;
}

/**
 * Fetch all employees for manager lookup (privileged users only).
 */
export async function getManagers(): Promise<ManagerInfo[]> {
  const res = await api.get('/employees', { params: { per_page: 100 } });
  const body = res.data;
  if (Array.isArray(body)) return body as ManagerInfo[];
  if (body?.data && Array.isArray(body.data)) return body.data as ManagerInfo[];
  return [];
}

export const profileService = {
  getProfilePhotoUrl,
  uploadProfilePhoto,
  getProfile,
  getManagers,
};
