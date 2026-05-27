import api from '../../../services/api';
import type { HelpTicket, TicketReply, ApiResponse, PaginatedResponse } from '../../../types';

export const helpService = {
  // Create ticket
  createTicket: async (data: {
    category: string;
    subject: string;
    description: string;
    priority?: string;
    attachment?: File;
  }): Promise<ApiResponse<HelpTicket>> => {
    // Build request payload - only include priority if provided
    const payload: Record<string, string> = {
      category: data.category,
      subject: data.subject,
      description: data.description
    };
    
    if (data.priority) {
      payload.priority = data.priority;
    }
    
    const response = await api.post('/tickets', payload);
    return response.data;
  },

  // Get my tickets (uses same endpoint, backend filters by user role)
  getMyTickets: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ data: { data: HelpTicket[] } }> => {
    const response = await api.get('/tickets', { params });
    // Backend returns: { success: true, data: { items: [...], pagination: {...} } }
    const tickets = response.data?.data?.items || response.data?.data?.data || response.data?.items || [];
    return {
      data: {
        data: tickets
      }
    };
  },

  // Get ticket details
  getTicketDetails: async (id: number): Promise<ApiResponse<{
    ticket: HelpTicket;
    replies: TicketReply[];
  }>> => {
    const response = await api.get(`/tickets/${id}`);
    // Backend returns ticket with replies array embedded
    const ticket = response.data?.data;
    return {
      success: true,
      data: {
        ticket: ticket,
        replies: ticket?.replies || []
      }
    };
  },

  // Add reply to ticket
  addReply: async (ticketId: number, message: string): Promise<ApiResponse<TicketReply>> => {
    const response = await api.post(`/tickets/${ticketId}/reply`, { message });
    return response.data;
  },

  // Get all tickets (HR) - same endpoint, backend returns all for HR roles
  getAllTickets: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
  }): Promise<ApiResponse<PaginatedResponse<HelpTicket>>> => {
    const response = await api.get('/tickets', { params });
    return response.data;
  },

  // Assign ticket (HR)
  assignTicket: async (id: number, assignedTo: number): Promise<ApiResponse<HelpTicket>> => {
    const response = await api.put(`/tickets/${id}/assign`, { assigned_to: assignedTo });
    return response.data;
  },

  // Update ticket status (HR)
  updateTicketStatus: async (id: number, status: string): Promise<ApiResponse<HelpTicket>> => {
    const response = await api.put(`/tickets/${id}`, { status });
    return response.data;
  },

  // Close ticket (HR)
  closeTicket: async (id: number): Promise<ApiResponse<HelpTicket>> => {
    const response = await api.put(`/tickets/${id}/close`);
    return response.data;
  },

  // Get FAQs - return static FAQs for now
  getFaqs: async (): Promise<ApiResponse<Array<{ question: string; answer: string; category: string }>>> => {
    // Return static FAQs since backend doesn't have this endpoint yet
    return {
      success: true,
      data: [
        {
          category: 'Leave',
          question: 'How do I apply for leave?',
          answer: 'Go to the Leave section from the sidebar, click "Apply Leave", select the leave type, dates, and provide a reason. Your manager will be notified for approval.'
        },
        {
          category: 'Leave',
          question: 'How many leave days do I have?',
          answer: 'You can check your leave balance in the Leave section. It shows your total, used, and remaining leaves for each type (casual, sick, earned, etc.).'
        },
        {
          category: 'Attendance',
          question: 'How do I mark my attendance?',
          answer: 'Use the Punch In/Punch Out buttons on your Dashboard. Make sure you are connected to the office network or within the allowed location.'
        },
        {
          category: 'Attendance',
          question: 'What if I forgot to punch out?',
          answer: 'You can request attendance regularization from the Attendance section. Select the date and provide the correct punch times with a reason.'
        },
        {
          category: 'Payroll',
          question: 'Where can I view my payslip?',
          answer: 'Go to the Payslip section from the sidebar. You can view and download your monthly payslips in PDF format.'
        },
        {
          category: 'Payroll',
          question: 'When is salary credited?',
          answer: 'Salaries are typically credited by the last working day of each month. You will receive an email notification when your payslip is generated.'
        },
        {
          category: 'Documents',
          question: 'How do I upload my documents?',
          answer: 'Go to the Documents section, click "Upload Document", select the document type, and upload the file. Supported formats are PDF, JPG, and PNG.'
        },
        {
          category: 'General',
          question: 'How do I update my profile?',
          answer: 'Go to Profile from the sidebar. You can update your personal information, contact details, and profile photo.'
        },
        {
          category: 'General',
          question: 'How do I change my password?',
          answer: 'Go to Profile, then click on "Change Password". Enter your current password and set a new one.'
        }
      ]
    };
  },
};
