import api from '../../../services/api';
import type { ApiResponse } from '../../../types';

// Announcement Types
export interface Announcement {
  id: number;
  title: string;
  content: string;
  image_url?: string | null;
  image_caption?: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_by: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  author_name: string;
  author_role: string;
  author_photo?: string | null;
  likes_count: number;
  comments_count: number;
  user_liked: boolean;
  comments?: AnnouncementComment[];
}

export interface AnnouncementComment {
  id: number;
  announcement_id: number;
  user_id: number;
  comment: string;
  parent_comment_id?: number;
  created_at: string;
  updated_at: string;
  user_name: string;
  user_role: string;
  user_photo?: string | null;
  likes_count: number;
  user_liked: boolean;
}

export interface CreateAnnouncementData {
  title: string;
  content: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  image?: File | null;
  image_caption?: string;
}

export interface UpdateAnnouncementData {
  title: string;
  content: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  image?: File | null;
  image_caption?: string;
  remove_image?: boolean;
}

export interface AddCommentData {
  comment: string;
  parent_comment_id?: number;
}

// Helper to get image URL
export const getAnnouncementImageUrl = (filename: string | null | undefined): string | null => {
  if (!filename) return null;
  const baseUrl = import.meta.env.VITE_API_URL || 'https://team.zonixtec.com/backend/api';
  // Remove /api from the end to get the backend base URL
  const backendBase = baseUrl.replace('/api', '');
  return `${backendBase}/uploads/announcements/${filename}`;
};

// API Functions
export const announcementService = {
  // Get all announcements (for all employees)
  getAll: async (): Promise<ApiResponse<Announcement[]>> => {
    const response = await api.get('/announcements');
    return response.data;
  },

  // Get single announcement with comments
  getOne: async (id: number): Promise<ApiResponse<Announcement>> => {
    const response = await api.get(`/announcements/${id}`);
    return response.data;
  },

  // Get all announcements for management (HR only)
  getAllForManagement: async (): Promise<ApiResponse<Announcement[]>> => {
    const response = await api.get('/announcements/management');
    return response.data;
  },

  // Create announcement (HR only) - supports image upload
  create: async (data: CreateAnnouncementData): Promise<ApiResponse<{ id: number }>> => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('content', data.content);
    formData.append('priority', data.priority || 'medium');
    
    if (data.image) {
      formData.append('image', data.image);
    }
    if (data.image_caption) {
      formData.append('image_caption', data.image_caption);
    }
    
    const response = await api.post('/announcements', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Update announcement (HR only) - supports image upload
  update: async (id: number, data: UpdateAnnouncementData): Promise<ApiResponse<null>> => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('content', data.content);
    formData.append('priority', data.priority || 'medium');
    
    if (data.image) {
      formData.append('image', data.image);
    }
    if (data.image_caption) {
      formData.append('image_caption', data.image_caption);
    }
    if (data.remove_image) {
      formData.append('remove_image', 'true');
    }
    
    const response = await api.post(`/announcements/${id}?_method=PUT`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Delete announcement (HR only)
  delete: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/announcements/${id}`);
    return response.data;
  },

  // Like/Unlike announcement
  toggleLike: async (id: number): Promise<ApiResponse<{ liked: boolean; likes_count: number }>> => {
    const response = await api.post(`/announcements/${id}/like`);
    return response.data;
  },

  // Add comment
  addComment: async (id: number, data: AddCommentData): Promise<ApiResponse<AnnouncementComment>> => {
    const response = await api.post(`/announcements/${id}/comments`, data);
    return response.data;
  },

  // Delete comment
  deleteComment: async (announcementId: number, commentId: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/announcements/${announcementId}/comments/${commentId}`);
    return response.data;
  },

  // Like/Unlike comment
  toggleCommentLike: async (announcementId: number, commentId: number): Promise<ApiResponse<{ liked: boolean; likes_count: number }>> => {
    const response = await api.post(`/announcements/${announcementId}/comments/${commentId}/like`);
    return response.data;
  },
};
