import api from '../../../services/api';
import type { Task, TaskTimeLog, TaskActivity, ActiveTimer, ApiResponse, PaginatedResponse } from '../../../types';

export const taskService = {
  // Get my tasks
  getMyTasks: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    priority?: string;
  }): Promise<ApiResponse<PaginatedResponse<Task>>> => {
    const response = await api.get('/tasks/assigned', { params });
    return response.data;
  },

  // Get task by ID
  getTaskById: async (id: number): Promise<ApiResponse<Task>> => {
    const response = await api.get(`/tasks/${id}`);
    return response.data;
  },

  // Update task status
  updateTaskStatus: async (id: number, data: {
    status: string;
    remarks?: string;
  }): Promise<ApiResponse<Task>> => {
    const response = await api.put(`/tasks/${id}/status`, data);
    return response.data;
  },

  // Create task (for leads/managers)
  createTask: async (data: {
    title: string;
    description: string;
    assignedTo: number;
    priority: string;
    dueDate: string;
    projectId?: number;
    estimatedHours?: number;
    parentTaskId?: number;
  }): Promise<ApiResponse<Task>> => {
    // Convert to snake_case for backend
    const payload = {
      title: data.title,
      description: data.description,
      assigned_to: data.assignedTo,
      priority: data.priority,
      due_date: data.dueDate,
      project_id: data.projectId,
      estimated_hours: data.estimatedHours,
      parent_task_id: data.parentTaskId
    };
    const response = await api.post('/tasks', payload);
    return response.data;
  },

  // Get team/created tasks (for leads/managers)
  getTeamTasks: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    assignedTo?: number;
  }): Promise<ApiResponse<any[]>> => {
    const response = await api.get('/tasks/created', { params });
    return response.data;
  },

  // Update task (for leads/managers)
  updateTask: async (id: number, data: Partial<Task>): Promise<ApiResponse<Task>> => {
    const response = await api.put(`/tasks/${id}`, data);
    return response.data;
  },

  // Delete task
  deleteTask: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/tasks/${id}`);
    return response.data;
  },

  // Get task statistics
  getTaskStats: async (): Promise<ApiResponse<{
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
  }>> => {
    const response = await api.get('/tasks/stats');
    return response.data;
  },

  // Add comment to task
  addComment: async (taskId: number, comment: string): Promise<ApiResponse<any>> => {
    const response = await api.post(`/tasks/${taskId}/comment`, { comment });
    return response.data;
  },

  // ============ Time Tracking Methods ============

  // Start timer for a task
  startTimer: async (taskId: number): Promise<ApiResponse<{
    log_id: number;
    started_at: string;
  }>> => {
    const response = await api.post(`/tasks/${taskId}/timer/start`);
    return response.data;
  },

  // Stop timer for a task
  stopTimer: async (taskId: number, description?: string): Promise<ApiResponse<{
    duration_minutes: number;
    ended_at: string;
  }>> => {
    const response = await api.post(`/tasks/${taskId}/timer/stop`, { description });
    return response.data;
  },

  // Add manual time entry
  addTimeEntry: async (taskId: number, data: {
    durationMinutes: number;
    description?: string;
    date?: string;
  }): Promise<ApiResponse<{ id: number }>> => {
    const payload = {
      duration_minutes: data.durationMinutes,
      description: data.description,
      date: data.date
    };
    const response = await api.post(`/tasks/${taskId}/time-entry`, payload);
    return response.data;
  },

  // Get time logs for a task
  getTimeLogs: async (taskId: number): Promise<ApiResponse<{
    logs: TaskTimeLog[];
    total_minutes: number;
    total_hours: number;
  }>> => {
    const response = await api.get(`/tasks/${taskId}/time-logs`);
    return response.data;
  },

  // Get task activity log
  getActivityLog: async (taskId: number): Promise<ApiResponse<TaskActivity[]>> => {
    const response = await api.get(`/tasks/${taskId}/activity`);
    return response.data;
  },

  // Get active timer
  getActiveTimer: async (): Promise<ApiResponse<ActiveTimer | null>> => {
    const response = await api.get('/tasks/active-timer');
    return response.data;
  },
};
