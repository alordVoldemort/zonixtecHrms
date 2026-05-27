import api from '../../../services/api';
import type { ApiResponse } from '../../../types';

// AI Assistant Types
export interface EmployeeReport {
  id: number;
  user_id: number;
  task_id?: number;
  project_id?: number;
  report_text: string;
  current_status: 'working' | 'stuck' | 'completed' | 'blocked' | 'idle';
  progress_percentage: number;
  has_issue: boolean;
  issue_description?: string;
  issue_severity?: 'low' | 'medium' | 'high' | 'critical';
  ai_sentiment: 'positive' | 'neutral' | 'negative' | 'frustrated';
  ai_productivity_score: number;
  ai_suggestions?: string;
  reported_at: string;
}

export interface Issue {
  id: number;
  user_id: number;
  task_id?: number;
  project_id?: number;
  issue_title: string;
  issue_description: string;
  issue_type: 'technical' | 'resource' | 'clarification' | 'dependency' | 'personal' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'reported' | 'acknowledged' | 'investigating' | 'resolved' | 'cancelled';
  time_extension_minutes: number;
  original_deadline?: string;
  extended_deadline?: string;
  resolution_description?: string;
  resolution_steps?: string;
  lessons_learned?: string;
  ai_suggested_solution?: string;
  reported_at: string;
  resolved_at?: string;
}

export interface BotConversation {
  id: number;
  user_id: number;
  session_id: string;
  message_type: 'bot_prompt' | 'employee_response' | 'bot_response' | 'system_notification';
  message_text: string;
  context_type: 'report_request' | 'issue_inquiry' | 'resolution_inquiry' | 'general_check' | 'task_update';
  created_at: string;
}

export interface ProductivityInsight {
  id: number;
  user_id: number;
  insight_type: 'daily_summary' | 'weekly_summary' | 'performance_alert' | 'improvement_suggestion' | 'achievement';
  title: string;
  description: string;
  metrics?: any;
  recommendations?: string;
  severity: 'info' | 'warning' | 'critical';
  is_read: boolean;
  created_at: string;
}

export interface SubmitReportRequest {
  task_id?: number;
  project_id?: number;
  report_text: string;
  current_status: 'working' | 'stuck' | 'completed' | 'blocked' | 'idle';
  progress_percentage?: number;
  has_issue?: boolean;
  issue_description?: string;
  issue_severity?: 'low' | 'medium' | 'high' | 'critical';
}

export interface ReportIssueRequest {
  task_id: number;
  issue_title: string;
  issue_description: string;
  issue_type: 'technical' | 'resource' | 'clarification' | 'dependency' | 'personal' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface ResolveIssueRequest {
  issue_id: number;
  resolution_description: string;
  resolution_steps: string;
  lessons_learned?: string;
}

export const aiAssistantService = {
  // Submit progress report
  submitReport: async (data: SubmitReportRequest): Promise<ApiResponse<any>> => {
    const response = await api.post('/ai/report', {
      task_id: data.task_id,
      project_id: data.project_id,
      report_text: data.report_text,
      current_status: data.current_status,
      progress_percentage: data.progress_percentage,
      has_issue: data.has_issue,
      issue_description: data.issue_description,
      issue_severity: data.issue_severity,
    });
    return response.data;
  },

  // Report an issue/blocker
  reportIssue: async (data: ReportIssueRequest): Promise<ApiResponse<any>> => {
    const response = await api.post('/ai/issue', {
      task_id: data.task_id,
      issue_title: data.issue_title,
      issue_description: data.issue_description,
      issue_type: data.issue_type,
      severity: data.severity,
    });
    return response.data;
  },

  // Resolve an issue
  resolveIssue: async (data: ResolveIssueRequest): Promise<ApiResponse<any>> => {
    const response = await api.post('/ai/issue/resolve', {
      issue_id: data.issue_id,
      resolution_description: data.resolution_description,
      resolution_steps: data.resolution_steps,
      lessons_learned: data.lessons_learned,
    });
    return response.data;
  },

  // Get conversation history
  getConversations: async (params?: { limit?: number; session_id?: string }): Promise<ApiResponse<BotConversation[]>> => {
    const response = await api.get('/ai/conversations', { params });
    return response.data;
  },

  // Get my issues
  getMyIssues: async (params?: { status?: string }): Promise<ApiResponse<Issue[]>> => {
    const response = await api.get('/ai/issues', { params });
    return response.data;
  },

  // Get productivity insights
  getInsights: async (): Promise<ApiResponse<ProductivityInsight[]>> => {
    const response = await api.get('/ai/insights');
    return response.data;
  },

  // Mark insight as read
  markInsightRead: async (id: number): Promise<ApiResponse<any>> => {
    const response = await api.put(`/ai/insights/${id}/read`);
    return response.data;
  },

  // Manager/HR: Get reports overview
  getReportsOverview: async (params?: { date?: string }): Promise<ApiResponse<any>> => {
    const response = await api.get('/ai/reports/overview', { params });
    return response.data;
  },

  // Manager/HR: Get all issues
  getAllIssues: async (): Promise<ApiResponse<any>> => {
    const response = await api.get('/ai/issues/all');
    return response.data;
  },

  // Auto-assign team to project
  autoAssignTeam: async (projectId: number): Promise<ApiResponse<any>> => {
    const response = await api.post(`/projects/${projectId}/auto-assign-team`);
    return response.data;
  },

  // Auto-schedule tasks for project
  autoScheduleTasks: async (projectId: number): Promise<ApiResponse<any>> => {
    const response = await api.post(`/projects/${projectId}/auto-schedule`);
    return response.data;
  },

  // Generate project tasks using AI (GPT or open-source LLM)
  generateProjectTasksAI: async (data: {
    project_id: number;
    project_name: string;
    project_description: string;
    start_date: string;
    end_date?: string;
    priority?: string;
    estimated_hours?: number;
  }): Promise<ApiResponse<any>> => {
    const response = await api.post('/ai/generate-tasks', data);
    return response.data;
  },

  // Get project schedule
  getProjectSchedule: async (projectId: number): Promise<ApiResponse<any>> => {
    const response = await api.get(`/projects/${projectId}/schedule`);
    return response.data;
  },
};
