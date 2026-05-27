import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { callService, type Call, type CallUser } from '../services/callService';
import { useAuthStore } from './authStore';
import { useWebRTC } from '../hooks/useWebRTC';
import { signalingService } from '../services/signalingService';

interface CallContextType {
  currentCall: Call | null;
  incomingCall: Call | null;
  isCallActive: boolean;
  isCalling: boolean;
  callDuration: number;
  isMuted: boolean;
  isConnecting: boolean;
  isConnected: boolean;
  connectionError: string | null;
  initiateCall: (receiverId: number, receiver: CallUser, callType?: 'voice' | 'video') => Promise<void>;
  acceptCall: () => Promise<void>;
  rejectCall: () => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  remoteAudioRef: React.RefObject<HTMLAudioElement | null>;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
};

export const CallProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, token, user } = useAuthStore();
  const [currentCall, setCurrentCall] = useState<Call | null>(null);
  const [incomingCall, setIncomingCall] = useState<Call | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statusIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // WebRTC hook
  const webRTC = useWebRTC(token);
  
  // Store webRTC functions in refs to avoid dependency issues
  const webRTCRef = useRef(webRTC);
  webRTCRef.current = webRTC;

  const isCallActive = currentCall?.status === 'ongoing';

  // Start duration timer
  const startDurationTimer = useCallback(() => {
    setCallDuration(0);
    durationIntervalRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  }, []);

  // Stop duration timer
  const stopDurationTimer = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  // Poll for incoming calls
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkIncoming = async () => {
      // Don't check if we're already in a call
      if (currentCall) return;
      
      try {
        const response = await callService.checkIncomingCall();
        if (response.has_incoming_call && response.call) {
          setIncomingCall(response.call);
        }
      } catch (err) {
        // Silently ignore errors
      }
    };

    checkIncoming();
    pollIntervalRef.current = setInterval(checkIncoming, 3000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [isAuthenticated, currentCall]);

  // Poll for call status when calling
  useEffect(() => {
    if (!currentCall || !isCalling) return;

    const checkStatus = async () => {
      try {
        const response = await callService.getCallStatus(currentCall.id);
        if (response.call.status === 'ongoing') {
          // Call was accepted - start WebRTC as caller
          setCurrentCall(response.call);
          setIsCalling(false);
          startDurationTimer();

          // Start WebRTC connection
          const receiverId = currentCall.receiver?.id;
          if (user && receiverId) {
            webRTCRef.current.startCall(
              currentCall.id,
              user.id,
              receiverId,
              true // isCaller
            ).catch(() => { /* WebRTC start failed */ });
          }
        } else if (['ended', 'rejected', 'missed'].includes(response.call.status)) {
          setCurrentCall(null);
          setIsCalling(false);
          webRTCRef.current.endCall();
        }
      } catch (err) {
        setCurrentCall(null);
        setIsCalling(false);
        webRTCRef.current.endCall();
      }
    };

    statusIntervalRef.current = setInterval(checkStatus, 2000);

    return () => {
      if (statusIntervalRef.current) {
        clearInterval(statusIntervalRef.current);
      }
    };
  }, [currentCall, isCalling, startDurationTimer, user]);

  // Handle signaling events
  useEffect(() => {
    const unsubConnected = signalingService.on('call_connected', () => {
      // call connected via signaling
    });

    const unsubEnded = signalingService.on('call_ended', (data) => {
      void data;
      // End WebRTC connection first
      webRTCRef.current.endCall();
      // Then clear UI state
      setCurrentCall(null);
      setIncomingCall(null);
      setIsCalling(false);
      stopDurationTimer();
    });

    const unsubBusy = signalingService.on('user_busy', () => {
      setCurrentCall(null);
      setIsCalling(false);
      alert('User is busy on another call');
    });

    return () => {
      unsubConnected();
      unsubEnded();
      unsubBusy();
    };
  }, [stopDurationTimer]);

  // Initiate a call
  const initiateCall = useCallback(async (receiverId: number, receiver: CallUser, callType: 'voice' | 'video' = 'voice') => {
    try {
      setIsCalling(true);
      const response = await callService.initiateCall(receiverId, callType);
      if (response.success) {
        setCurrentCall({
          ...response.call,
          receiver: receiver
        });
        // WebRTC will be started when call is accepted (in status polling)
      } else {
        setIsCalling(false);
        alert('Failed to initiate call');
      }
    } catch (err: unknown) {
      setIsCalling(false);
      const message = (err as { response?: { data?: { error?: string } }; message?: string })?.response?.data?.error || (err as { message?: string })?.message || 'Failed to initiate call';
      alert(message);
    }
  }, []);

  // Accept incoming call
  const acceptCall = useCallback(async () => {
    if (!incomingCall || !user) return;

    try {
      const response = await callService.acceptCall(incomingCall.id);
      if (response.success) {
        const acceptedCall = {
          ...incomingCall,
          status: 'ongoing' as const
        };
        setCurrentCall(acceptedCall);
        setIncomingCall(null);
        startDurationTimer();

        // Start WebRTC as receiver
        await webRTCRef.current.startCall(
          incomingCall.id,
          incomingCall.caller?.id || 0,
          user.id,
          false // isReceiver
        );
      }
    } catch {
      setIncomingCall(null);
      webRTCRef.current.endCall();
    }
  }, [incomingCall, startDurationTimer, user]);

  // Reject incoming call
  const rejectCall = useCallback(async () => {
    if (!incomingCall) return;

    try {
      await callService.rejectCall(incomingCall.id);
    } catch { /* reject call failed */ } finally {
      setIncomingCall(null);
    }
  }, [incomingCall]);

  // End call
  const endCall = useCallback(async () => {
    const callToEnd = currentCall || incomingCall;
    if (!callToEnd) return;

    try {
      // End WebRTC first
      webRTCRef.current.endCall();
      
      // Then notify backend
      await callService.endCall(callToEnd.id);
    } catch { /* end call failed */ } finally {
      setCurrentCall(null);
      setIncomingCall(null);
      setIsCalling(false);
      stopDurationTimer();
    }
  }, [currentCall, incomingCall, stopDurationTimer]);

  // Cleanup on unmount - use empty dependency to run once
  useEffect(() => {
    return () => {
      stopDurationTimer();
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (statusIntervalRef.current) clearInterval(statusIntervalRef.current);
    };
  }, []);

  return (
    <CallContext.Provider
      value={{
        currentCall,
        incomingCall,
        isCallActive,
        isCalling,
        callDuration,
        isMuted: webRTC.isMuted,
        isConnecting: webRTC.isConnecting,
        isConnected: webRTC.isConnected,
        connectionError: webRTC.error,
        initiateCall,
        acceptCall,
        rejectCall,
        endCall,
        toggleMute: webRTC.toggleMute,
        remoteAudioRef: webRTC.remoteAudioRef,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};
