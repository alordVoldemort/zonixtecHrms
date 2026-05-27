import api from '../../../services/api';
import type { Document, ApiResponse } from '../../../types';
import { API_BASE_URL } from '../../../config/constants';

export const documentService = {
  // Get my documents
  getMyDocuments: async (category?: string): Promise<ApiResponse<Document[]>> => {
    const response = await api.get('/documents/my-documents', { params: { category } });
    return response.data;
  },

  // Get company documents
  getCompanyDocuments: async (): Promise<ApiResponse<Document[]>> => {
    const response = await api.get('/documents/company');
    return response.data;
  },

  // Get policies
  getPolicies: async (): Promise<ApiResponse<Document[]>> => {
    const response = await api.get('/documents/policies');
    return response.data;
  },

  // Upload document
  uploadDocument: async (data: {
    category: string;
    name: string;
    file: File;
    type?: string; // 'company' or 'personal'
  }): Promise<ApiResponse<Document>> => {
    const formData = new FormData();
    formData.append('category', data.category);
    formData.append('name', data.name);
    formData.append('file', data.file);
    if (data.type) {
      formData.append('type', data.type);
    }
    const response = await api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Download document
  downloadDocument: async (id: number): Promise<Blob> => {
    const response = await api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Upload employee document (HR)
  uploadEmployeeDocument: async (data: {
    employeeId: number;
    category: string;
    name: string;
    file: File;
  }): Promise<ApiResponse<Document>> => {
    const formData = new FormData();
    formData.append('employeeId', data.employeeId.toString());
    formData.append('category', data.category);
    formData.append('name', data.name);
    formData.append('file', data.file);
    const response = await api.post('/documents/employee/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Get employee documents (HR)
  getEmployeeDocuments: async (employeeId: number): Promise<ApiResponse<Document[]>> => {
    const response = await api.get(`/documents/employee/${employeeId}`);
    return response.data;
  },

  // Upload company-wide policy document (HR only)
  uploadPolicy: async (data: {
    category: string;
    name: string;
    file: File;
  }): Promise<ApiResponse<Document>> => {
    const formData = new FormData();
    formData.append('category', data.category);
    formData.append('name', data.name);
    formData.append('file', data.file);
    const response = await api.post('/documents/policy/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Mark document as read
  markAsRead: async (documentId: number): Promise<ApiResponse<any>> => {
    const response = await api.post(`/documents/${documentId}/mark-read`);
    return response.data;
  },

  // Get document read statistics (HR only)
  getReadStats: async (documentId: number): Promise<ApiResponse<any>> => {
    const response = await api.get(`/documents/${documentId}/read-stats`);
    return response.data;
  },

  // Get documents with read status
  getDocumentsWithReadStatus: async (category: string): Promise<ApiResponse<Document[]>> => {
    const response = await api.get('/documents/with-read-status', {
      params: { category }
    });
    return response.data;
  },

  // Get view URL for inline document viewing
  getViewUrl: (documentId: number): string => {
    const token = localStorage.getItem('auth_token');
    return `${API_BASE_URL}/documents/${documentId}/view?token=${token}`;
  },

  // View document inline (returns blob for iframe/embed)
  viewDocument: async (id: number): Promise<Blob> => {
    const response = await api.get(`/documents/${id}/view`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Get all employees with their HR-issued document counts (HR only)
  getEmployeesDocumentOverview: async (): Promise<ApiResponse<any[]>> => {
    const response = await api.get('/documents/employees-overview');
    return response.data;
  },

  // Get HR-issued documents for a specific employee (HR only)
  getHRDocumentsForEmployee: async (employeeId: number): Promise<ApiResponse<Document[]>> => {
    const response = await api.get(`/documents/employee/${employeeId}/hr-issued`);
    return response.data;
  },

  // Get all employees with their personal document counts (HR only)
  getEmployeesPersonalDocsOverview: async (): Promise<ApiResponse<any[]>> => {
    const response = await api.get('/documents/employees-personal-overview');
    return response.data;
  },

  // Get personal (self-uploaded) documents for a specific employee (HR only)
  getPersonalDocsForEmployee: async (employeeId: number): Promise<ApiResponse<Document[]>> => {
    const response = await api.get(`/documents/employee/${employeeId}/personal`);
    return response.data;
  },

  // Delete a document
  deleteDocument: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/documents/${id}`);
    return response.data;
  },
};
