import api from './api';

export interface CallUser {
  id?: number;
  first_name: string;
  last_name: string;
  profile_photo?: string | null;
  designation?: string | null;
  role?: string;
}

export interface Call {
  id: number;
  caller_id: number;
  receiver_id: number;
  call_type: 'voice' | 'video';
  status: 'initiated' | 'ringing' | 'ongoing' | 'ended' | 'missed' | 'rejected' | 'busy';
  duration?: number;
  started_at?: string;
  caller?: CallUser;
  receiver?: CallUser;
}

export interface CallHistoryItem {
  id: number;
  call_type: 'voice' | 'video';
  status: string;
  duration: number;
  created_at: string;
  is_outgoing: boolean;
  other_user: CallUser & { id: number };
}

export const callService = {
  // Initiate a call
  initiateCall: async (receiverId: number, callType: 'voice' | 'video' = 'voice'): Promise<{ success: boolean; call: Call }> => {
    const response = await api.post('/calls/initiate', { receiver_id: receiverId, call_type: callType });
    return response.data;
  },

  // Check for incoming calls
  checkIncomingCall: async (): Promise<{ has_incoming_call: boolean; call?: Call }> => {
    const response = await api.get('/calls/incoming');
    return response.data;
  },

  // Get call status
  getCallStatus: async (callId: number): Promise<{ call: Call }> => {
    const response = await api.get(`/calls/${callId}/status`);
    return response.data;
  },

  // Accept a call
  acceptCall: async (callId: number): Promise<{ success: boolean; call: Call }> => {
    const response = await api.put(`/calls/${callId}/accept`);
    return response.data;
  },

  // Reject a call
  rejectCall: async (callId: number): Promise<{ success: boolean; call: Call }> => {
    const response = await api.put(`/calls/${callId}/reject`);
    return response.data;
  },

  // End a call
  endCall: async (callId: number): Promise<{ success: boolean; call: Call }> => {
    const response = await api.put(`/calls/${callId}/end`);
    return response.data;
  },

  // Get call history
  getCallHistory: async (): Promise<{ calls: CallHistoryItem[] }> => {
    const response = await api.get('/calls/history');
    return response.data;
  },
};
