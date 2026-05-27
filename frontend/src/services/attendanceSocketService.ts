/**
 * Attendance Socket Service
 * Connects to the signaling server and subscribes to real-time attendance updates.
 * Falls back gracefully if the signaling server is unavailable.
 */
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:8080';

export interface AttendanceUpdatePayload {
  date: string;
  user_id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  designation: string | null;
  department_name: string | null;
  punch_in: string | null;
  punch_out: string | null;
  status: string;
  working_hours: number | null;
}

type UpdateCallback = (data: AttendanceUpdatePayload) => void;
type StatusCallback = (connected: boolean) => void;

// Skip WebSocket in local dev — avoids CORS/404 console noise
const IS_DEV = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

class AttendanceSocketService {
  private socket: Socket | null = null;
  private callbacks: Set<UpdateCallback> = new Set();
  private statusCallbacks: Set<StatusCallback> = new Set();
  private _connected = false;
  private _failed = false;

  connect(token: string): void {
    // Skip in local development — signaling server is cross-origin and not available locally
    if (IS_DEV) {
      this._failed = true;
      this._notifyStatus(false);
      return;
    }

    // Don't retry if already connected or permanently failed
    if (this.socket?.connected) return;
    if (this._failed) return;

    this.socket = io(SOCKET_URL, {
      // Start with polling only — avoids browser-level "WebSocket connection failed" console
      // messages. Socket.IO will upgrade to WebSocket automatically once polling succeeds.
      transports: ['polling', 'websocket'],
      reconnection: false,  // single attempt — no retry spam
      timeout: 8000,
    });

    this.socket.on('connect', () => {
      this._connected = true;
      this._failed = false;
      this.socket!.emit('auth', { token });
      this._notifyStatus(true);
    });

    this.socket.on('auth_success', () => {
      this.socket!.emit('join_attendance_room');
    });

    this.socket.on('attendance_update', (data: AttendanceUpdatePayload) => {
      this.callbacks.forEach(cb => cb(data));
    });

    this.socket.on('disconnect', () => {
      this._connected = false;
      this._notifyStatus(false);
    });

    // Single connect_error → permanently failed, no further retries
    this.socket.on('connect_error', () => {
      this._failed = true;
      this._connected = false;
      this._notifyStatus(false);
      this.socket?.disconnect();
      this.socket = null;
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.emit('leave_attendance_room');
      this.socket.disconnect();
      this.socket = null;
    }
    this._connected = false;
    this._failed = false;
    this.callbacks.clear();
    this.statusCallbacks.clear();
  }

  /** Register a data callback. Returns an unsubscribe function. */
  onUpdate(callback: UpdateCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /** Register a connection-status callback. Returns an unsubscribe function. */
  onStatusChange(callback: StatusCallback): () => void {
    this.statusCallbacks.add(callback);
    return () => this.statusCallbacks.delete(callback);
  }

  get isConnected(): boolean {
    return this._connected;
  }

  get hasFailed(): boolean {
    return this._failed;
  }

  private _notifyStatus(connected: boolean): void {
    this.statusCallbacks.forEach(cb => cb(connected));
  }
}

export const attendanceSocketService = new AttendanceSocketService();
export default attendanceSocketService;
