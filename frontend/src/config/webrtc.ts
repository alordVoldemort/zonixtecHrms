/**
 * WebRTC Configuration
 * 
 * STUN servers for ICE candidate gathering (free, public servers)
 */

export const WEBRTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 10,
};

/**
 * Signaling server URL (Socket.IO)
 * In production, this should point to your VPS
 */
export const SIGNALING_SERVER_URL = import.meta.env.VITE_SIGNALING_URL || 'http://localhost:8080';

/**
 * Call timeouts (in milliseconds)
 */
export const CALL_TIMEOUTS = {
  RING: 60000,        // How long to ring before timeout (60s)
  ICE_GATHERING: 10000, // ICE candidate gathering timeout
  CONNECTION: 30000,   // WebRTC connection timeout
  RECONNECT: 5000,    // Reconnection attempt delay
};

/**
 * Audio constraints for voice calls
 */
export const AUDIO_CONSTRAINTS: MediaStreamConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
  },
  video: false, // Voice only
};
