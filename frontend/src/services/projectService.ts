import api from './api';
import type { 
  Project, 
  Task,
  EmployeeProgress,
  EmployeeProgressDetail,
  ApiResponse, 
  PaginatedResponse 
} from '../types';

export const projectService = {
  // Get all projects
  getProjects: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    departmentId?: number;
  }): Promise<ApiResponse<PaginatedResponse<Project>>> => {
    const response = await api.get('/projects', { params });
    return response.data;
  },

  // Get project by ID
  getProjectById: async (id: number): Promise<ApiResponse<Project>> => {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  // Create project
  createProject: async (data: {
    name: string;
    description?: string;
    code: string;
    departmentId?: number;
    projectManagerId?: number;
    startDate: string;
    endDate?: string;
    estimatedHours?: number;
    priority?: string;
  }): Promise<ApiResponse<{ id: number }>> => {
    const payload = {
      name: data.name,
      description: data.description,
      code: data.code,
      department_id: data.departmentId,
      project_manager_id: data.projectManagerId,
      start_date: data.startDate,
      end_date: data.endDate,
      estimated_hours: data.estimatedHours,
      priority: data.priority
    };
    const response = await api.post('/projects', payload);
    return response.data;
  },

  // Update project
  updateProject: async (id: number, data: Partial<{
    name: string;
    description: string;
    departmentId: number;
    projectManagerId: number;
    startDate: string;
    endDate: string;
    estimatedHours: number;
    priority: string;
    status: string;
  }>): Promise<ApiResponse<null>> => {
    const payload: Record<string, any> = {};
    if (data.name) payload.name = data.name;
    if (data.description) payload.description = data.description;
    if (data.departmentId) payload.department_id = data.departmentId;
    if (data.projectManagerId) payload.project_manager_id = data.projectManagerId;
    if (data.startDate) payload.start_date = data.startDate;
    if (data.endDate) payload.end_date = data.endDate;
    if (data.estimatedHours) payload.estimated_hours = data.estimatedHours;
    if (data.priority) payload.priority = data.priority;
    if (data.status) payload.status = data.status;
    
    const response = await api.put(`/projects/${id}`, payload);
    return response.data;
  },

  // Delete project
  deleteProject: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/projects/${id}`);
    return response.data;
  },

  // Get project tasks
  getProjectTasks: async (id: number, params?: {
    status?: string;
    assignedTo?: number;
  }): Promise<ApiResponse<Task[]>> => {
    const response = await api.get(`/projects/${id}/tasks`, { params });
    return response.data;
  },

  // Get project member progress
  getProjectMemberProgress: async (id: number): Promise<ApiResponse<EmployeeProgress[]>> => {
    const response = await api.get(`/projects/${id}/progress`);
    return response.data;
  },

  // Add team member
  addMember: async (projectId: number, data: {
    userId: number;
    role?: string;
  }): Promise<ApiResponse<null>> => {
    const payload = {
      user_id: data.userId,
      role: data.role
    };
    const response = await api.post(`/projects/${projectId}/members`, payload);
    return response.data;
  },

  // Remove team member
  removeMember: async (projectId: number, userId: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/projects/${projectId}/members/${userId}`);
    return response.data;
  },

  // Add milestone
  addMilestone: async (projectId: number, data: {
    name: string;
    description?: string;
    dueDate: string;
  }): Promise<ApiResponse<{ id: number }>> => {
    const payload = {
      name: data.name,
      description: data.description,
      due_date: data.dueDate
    };
    const response = await api.post(`/projects/${projectId}/milestones`, payload);
    return response.data;
  },

  // Update milestone
  updateMilestone: async (projectId: number, milestoneId: number, data: Partial<{
    name: string;
    description: string;
    dueDate: string;
    status: string;
  }>): Promise<ApiResponse<null>> => {
    const payload: Record<string, any> = {};
    if (data.name) payload.name = data.name;
    if (data.description) payload.description = data.description;
    if (data.dueDate) payload.due_date = data.dueDate;
    if (data.status) payload.status = data.status;
    
    const response = await api.put(`/projects/${projectId}/milestones/${milestoneId}`, payload);
    return response.data;
  },

  // Get project statistics
  getProjectStats: async (): Promise<ApiResponse<{
    projects: {
      total: number;
      planning: number;
      active: number;
      onHold: number;
      completed: number;
    };
    tasks: {
      total: number;
      completed: number;
      overdue: number;
    };
    topPerformers: Array<{
      id: number;
      name: string;
      profilePhoto?: string;
      completedTasks: number;
      totalMinutes: number;
    }>;
  }>> => {
    const response = await api.get('/projects/stats');
    return response.data;
  },

  // Get all employee progress
  getEmployeeProgress: async (params?: {
    departmentId?: number;
    dateFrom?: string;
    dateTo?: string;
    employeeId?: number;
  }): Promise<ApiResponse<EmployeeProgress[]>> => {
    const queryParams: Record<string, any> = {};
    if (params?.departmentId) queryParams.department_id = params.departmentId;
    if (params?.dateFrom) queryParams.date_from = params.dateFrom;
    if (params?.dateTo) queryParams.date_to = params.dateTo;
    if (params?.employeeId) queryParams.employee_id = params.employeeId;
    
    const response = await api.get('/employee-progress', { params: queryParams });
    return response.data;
  },

  // Get detailed employee progress
  getEmployeeProgressDetail: async (userId: number): Promise<ApiResponse<EmployeeProgressDetail>> => {
    const response = await api.get(`/employee-progress/${userId}`);
    return response.data;
  },
};
