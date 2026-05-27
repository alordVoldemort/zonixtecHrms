import api from './api';

export interface ChatUser {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  role_label: string;
  designation: string;
  department_id: number;
  department_name: string;
  profile_photo: string | null;
  status: string;
  is_online?: boolean;
  last_seen?: string | null;
  last_login_at?: string | null;
}

export interface Conversation {
  id: number;
  type: 'direct' | 'group';
  name: string | null;
  updated_at: string;
  unread_count: number;
  last_message: string | null;
  last_message_at: string | null;
  participants: ChatUser[];
  other_user?: ChatUser;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  message: string;
  message_type: 'text' | 'image' | 'file';
  file_path?: string | null;
  created_at: string;
  first_name: string;
  last_name: string;
  employee_id?: string;
  role: string;
  profile_photo?: string | null;
  is_read?: boolean;
  read_at?: string | null;
  read_by?: Array<{
    user_id: number;
    first_name: string;
    last_name: string;
    read_at: string;
  }>;
}

export const chatService = {
  // Get all conversations
  getConversations: async (): Promise<Conversation[]> => {
    const response = await api.get('/chat/conversations');
    return response.data?.data || [];
  },

  // Get messages for a conversation
  getMessages: async (conversationId: number, lastId?: number): Promise<{
    conversation: Conversation;
    participants: ChatUser[];
    messages: Message[];
  }> => {
    const params = lastId ? { last_id: lastId } : {};
    const response = await api.get(`/chat/conversations/${conversationId}/messages`, { params });
    return response.data?.data || { conversation: null, participants: [], messages: [] };
  },

  // Send a message
  sendMessage: async (conversationId: number, message: string): Promise<Message> => {
    const response = await api.post('/chat/messages', {
      conversation_id: conversationId,
      message
    });
    return response.data?.data;
  },

  // Create or get existing conversation
  createConversation: async (userId: number): Promise<{ id: number; existing: boolean }> => {
    const response = await api.post('/chat/conversations', {
      user_id: userId,
      type: 'direct'
    });
    return response.data?.data;
  },

  // Create group conversation
  createGroupConversation: async (userIds: number[], name: string): Promise<{ id: number }> => {
    const response = await api.post('/chat/conversations', {
      user_ids: userIds,
      type: 'group',
      name
    });
    return response.data?.data;
  },

  // Search users
  searchUsers: async (query?: string): Promise<ChatUser[]> => {
    const params = query ? { q: query } : {};
    const response = await api.get('/chat/users/search', { params });
    return response.data?.data || [];
  },

  // Get unread count
  getUnreadCount: async (): Promise<number> => {
    const response = await api.get('/chat/unread-count');
    return response.data?.data?.unread_count || 0;
  },

  // Mark conversation as read
  markAsRead: async (conversationId: number): Promise<void> => {
    await api.put(`/chat/conversations/${conversationId}/read`);
  },

  // Delete/Remove conversation from chat list
  deleteConversation: async (conversationId: number): Promise<void> => {
    await api.delete(`/chat/conversations/${conversationId}`);
  },

  // Get real-time presence for a list of user IDs
  // Returns { [userId]: { is_online: boolean; last_seen: string | null } }
  getPresence: async (userIds: number[]): Promise<Record<number, { is_online: boolean; last_seen: string | null }>> => {
    if (userIds.length === 0) return {};
    const response = await api.get('/chat/presence', { params: { ids: userIds.join(',') } });
    return response.data?.data || {};
  },
};

export default chatService;
