/**
 * WebSocket Signaling Service for WebRTC
 * 
 * Handles connection to the Node.js Socket.IO signaling server
 * and message exchange for WebRTC call setup.
 */

import { io, Socket } from 'socket.io-client';
import { SIGNALING_SERVER_URL } from '../config/webrtc';

export type SignalingMessageType = 
  | 'auth'
  | 'auth_success'
  | 'auth_error'
  | 'join_call'
  | 'joined_call'
  | 'peer_joined'
  | 'leave_call'
  | 'call_connected'
  | 'call_ended'
  | 'offer'
  | 'answer'
  | 'ice_candidate'
  | 'busy'
  | 'user_busy'
  | 'error';

export interface SignalingMessage {
  type?: SignalingMessageType;
  callId?: number;
  callerId?: number;
  receiverId?: number;
  from?: number;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  reason?: string;
  message?: string;
  userId?: number;
  role?: 'caller' | 'receiver';
  endedBy?: number;
  callRoomId?: string;
  peerId?: number;
}

export type SignalingEventHandler = (data: SignalingMessage) => void;

class SignalingService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private isConnecting = false;
  private eventHandlers: Map<SignalingMessageType, Set<SignalingEventHandler>> = new Map();
  private connectionPromise: Promise<void> | null = null;

  /**
   * Connect to the signaling server
   */
  async connect(token: string): Promise<void> {
    if (this.socket?.connected) {
      return;
    }

    if (this.isConnecting && this.connectionPromise) {
      return this.connectionPromise;
    }

    this.token = token;
    this.isConnecting = true;

    this.connectionPromise = new Promise((resolve, reject) => {
      try {
        console.log('[Signaling] Connecting to', SIGNALING_SERVER_URL);
        
        this.socket = io(SIGNALING_SERVER_URL, {
          transports: ['websocket'],
          timeout: 20000,
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
        });

        this.socket.on('connect', () => {
          console.log('[Signaling] Connected');
          this.isConnecting = false;
          
          // Authenticate
          this.socket?.emit('auth', { token: this.token });
        });

        this.socket.on('auth_success', (data: SignalingMessage) => {
          console.log('[Signaling] Authenticated as user:', data.userId);
          this.notifyHandlers('auth_success', data);
          resolve();
        });

        this.socket.on('auth_error', (data: SignalingMessage) => {
          console.error('[Signaling] Auth error:', data.message);
          this.notifyHandlers('auth_error', data);
          reject(new Error(data.message || 'Authentication failed'));
        });

        // Set up event listeners for all message types
        const events: SignalingMessageType[] = [
          'joined_call', 'peer_joined', 'call_connected', 'call_ended',
          'offer', 'answer', 'ice_candidate', 'user_busy', 'error'
        ];

        events.forEach(event => {
          this.socket?.on(event, (data: SignalingMessage) => {
            console.log('[Signaling] Received:', event);
            this.notifyHandlers(event, data);
          });
        });

        this.socket.on('disconnect', (reason: string) => {
          console.log('[Signaling] Disconnected:', reason);
          this.isConnecting = false;
        });

        this.socket.on('connect_error', (error: Error) => {
          console.error('[Signaling] Connection error:', error);
          this.isConnecting = false;
          reject(error);
        });

      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });

    return this.connectionPromise;
  }

  /**
   * Disconnect from the signaling server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Join a call room for signaling
   */
  joinCall(callId: number, callerId: number, receiverId: number): void {
    console.log('[Signaling] Joining call:', { callId, callerId, receiverId });
    this.socket?.emit('join_call', { callId, callerId, receiverId });
  }

  /**
   * Leave the current call
   */
  leaveCall(callId: number): void {
    console.log('[Signaling] Leaving call:', callId);
    this.socket?.emit('leave_call', { callId });
  }

  /**
   * Send SDP offer
   */
  sendOffer(callId: number, sdp: RTCSessionDescriptionInit): void {
    console.log('[Signaling] Sending offer');
    this.socket?.emit('offer', { callId, sdp });
  }

  /**
   * Send SDP answer
   */
  sendAnswer(callId: number, sdp: RTCSessionDescriptionInit): void {
    console.log('[Signaling] Sending answer');
    this.socket?.emit('answer', { callId, sdp });
  }

  /**
   * Send ICE candidate
   */
  sendIceCandidate(callId: number, candidate: RTCIceCandidateInit): void {
    this.socket?.emit('ice_candidate', { callId, candidate });
  }

  /**
   * Send busy status
   */
  sendBusy(callId: number): void {
    this.socket?.emit('busy', { callId });
  }

  /**
   * Register event handler
   */
  on(type: SignalingMessageType, handler: SignalingEventHandler): () => void {
    if (!this.eventHandlers.has(type)) {
      this.eventHandlers.set(type, new Set());
    }
    this.eventHandlers.get(type)!.add(handler);

    // Return unsubscribe function
    return () => {
      this.eventHandlers.get(type)?.delete(handler);
    };
  }

  /**
   * Notify handlers for a message type
   */
  private notifyHandlers(type: SignalingMessageType, data: SignalingMessage): void {
    const handlers = this.eventHandlers.get(type);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

// Export singleton instance
export const signalingService = new SignalingService();
