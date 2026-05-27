/**
 * useWebRTC Hook
 * 
 * Manages WebRTC peer connection for voice-only calls.
 * Handles local audio, remote audio, ICE candidates, and SDP exchange.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { WEBRTC_CONFIG, AUDIO_CONSTRAINTS, CALL_TIMEOUTS } from '../config/webrtc';
import { signalingService, type SignalingMessage } from '../services/signalingService';

export interface WebRTCState {
  isConnecting: boolean;
  isConnected: boolean;
  isMuted: boolean;
  error: string | null;
  connectionState: RTCPeerConnectionState | null;
}

export interface UseWebRTCReturn extends WebRTCState {
  startCall: (callId: number, callerId: number, receiverId: number, isCaller: boolean) => Promise<void>;
  endCall: () => void;
  toggleMute: () => void;
  remoteAudioRef: React.RefObject<HTMLAudioElement | null>;
}

export function useWebRTC(token: string | null): UseWebRTCReturn {
  const [state, setState] = useState<WebRTCState>({
    isConnecting: false,
    isConnected: false,
    isMuted: false,
    error: null,
    connectionState: null,
  });

  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const currentCallId = useRef<number | null>(null);
  const iceCandidatesQueue = useRef<RTCIceCandidateInit[]>([]);
  const isCaller = useRef<boolean>(false);
  const isCallActive = useRef<boolean>(false);
  const callInfoRef = useRef<{ callId: number; callerId: number; receiverId: number } | null>(null);

  /**
   * Get local audio stream
   */
  const getLocalStream = useCallback(async (): Promise<MediaStream> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: AUDIO_CONSTRAINTS.audio,
        video: false,
      });
      localStream.current = stream;
      return stream;
    } catch (error) {
      console.error('[WebRTC] Failed to get local stream:', error);
      throw new Error('Microphone access denied');
    }
  }, []);

  /**
   * Create and configure peer connection
   */
  const createPeerConnection = useCallback((): RTCPeerConnection => {
    console.log('[WebRTC] Creating peer connection');
    
    const pc = new RTCPeerConnection(WEBRTC_CONFIG);

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && currentCallId.current) {
        console.log('[WebRTC] Sending ICE candidate');
        signalingService.sendIceCandidate(currentCallId.current, event.candidate.toJSON());
      }
    };

    // Handle ICE gathering state
    pc.onicegatheringstatechange = () => {
      console.log('[WebRTC] ICE gathering state:', pc.iceGatheringState);
    };

    // Handle ICE connection state
    pc.oniceconnectionstatechange = () => {
      console.log('[WebRTC] ICE connection state:', pc.iceConnectionState);
      
      if (pc.iceConnectionState === 'failed') {
        setState(prev => ({ ...prev, error: 'Connection failed' }));
      }
    };

    // Handle connection state
    pc.onconnectionstatechange = () => {
      console.log('[WebRTC] Connection state:', pc.connectionState);
      setState(prev => ({ ...prev, connectionState: pc.connectionState }));

      switch (pc.connectionState) {
        case 'connected':
          setState(prev => ({ ...prev, isConnecting: false, isConnected: true }));
          break;
        case 'failed':
        case 'disconnected':
          setState(prev => ({ ...prev, isConnected: false, error: 'Connection lost' }));
          break;
        case 'closed':
          setState(prev => ({ ...prev, isConnected: false }));
          break;
      }
    };

    // Handle remote track
    pc.ontrack = (event) => {
      console.log('[WebRTC] ontrack event fired');
      console.log('[WebRTC] Track kind:', event.track?.kind);
      console.log('[WebRTC] Track enabled:', event.track?.enabled);
      console.log('[WebRTC] Track readyState:', event.track?.readyState);
      console.log('[WebRTC] Streams count:', event.streams?.length);
      
      if (event.streams[0]) {
        const remoteStream = event.streams[0];
        console.log('[WebRTC] Remote stream tracks:', remoteStream.getTracks().map(t => ({ kind: t.kind, enabled: t.enabled })));
        
        if (remoteAudioRef.current) {
          console.log('[WebRTC] Setting remote audio srcObject');
          remoteAudioRef.current.srcObject = remoteStream;
          remoteAudioRef.current.volume = 1.0;
          
          // Try to play, handle autoplay restrictions
          const playAudio = () => {
            remoteAudioRef.current?.play()
              .then(() => {
                console.log('[WebRTC] ✓ Remote audio playing successfully');
              })
              .catch(err => {
                console.error('[WebRTC] Audio play failed:', err.name, err.message);
                // On mobile/strict autoplay policy, try again after a short delay
                setTimeout(playAudio, 500);
              });
          };
          
          playAudio();
        } else {
          console.error('[WebRTC] remoteAudioRef.current is null!');
        }
      } else {
        console.error('[WebRTC] No streams in ontrack event');
      }
    };

    return pc;
  }, []);

  /**
   * Add queued ICE candidates
   */
  const addQueuedCandidates = useCallback(async () => {
    if (!peerConnection.current) return;

    while (iceCandidatesQueue.current.length > 0) {
      const candidate = iceCandidatesQueue.current.shift();
      if (candidate) {
        try {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
          console.log('[WebRTC] Added queued ICE candidate');
        } catch (error) {
          console.error('[WebRTC] Failed to add queued candidate:', error);
        }
      }
    }
  }, []);

  /**
   * Handle incoming offer
   */
  const handleOffer = useCallback(async (message: SignalingMessage) => {
    console.log('[WebRTC] handleOffer called');
    console.log('[WebRTC] peerConnection:', !!peerConnection.current);
    console.log('[WebRTC] message.sdp:', !!message.sdp);
    console.log('[WebRTC] currentCallId:', currentCallId.current);
    
    if (!peerConnection.current || !message.sdp || !currentCallId.current) {
      console.error('[WebRTC] Cannot handle offer - missing requirements');
      return;
    }

    console.log('[WebRTC] Handling offer from:', message.from);

    try {
      console.log('[WebRTC] Setting remote description...');
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(message.sdp)
      );
      console.log('[WebRTC] Remote description set');

      // Add queued ICE candidates
      await addQueuedCandidates();

      // Create and send answer
      console.log('[WebRTC] Creating answer...');
      const answer = await peerConnection.current.createAnswer();
      console.log('[WebRTC] Answer created, setting local description...');
      await peerConnection.current.setLocalDescription(answer);
      console.log('[WebRTC] Local description set, sending answer...');

      signalingService.sendAnswer(currentCallId.current, answer);
      console.log('[WebRTC] ✓ Answer sent');
    } catch (error) {
      console.error('[WebRTC] Failed to handle offer:', error);
      setState(prev => ({ ...prev, error: 'Failed to process call' }));
    }
  }, [addQueuedCandidates]);

  /**
   * Handle incoming answer
   */
  const handleAnswer = useCallback(async (message: SignalingMessage) => {
    console.log('[WebRTC] handleAnswer called');
    console.log('[WebRTC] peerConnection:', !!peerConnection.current);
    console.log('[WebRTC] message.sdp:', !!message.sdp);
    
    if (!peerConnection.current || !message.sdp) {
      console.error('[WebRTC] Cannot handle answer - missing requirements');
      return;
    }

    console.log('[WebRTC] Handling answer from:', message.from);

    try {
      console.log('[WebRTC] Setting remote description (answer)...');
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(message.sdp)
      );
      console.log('[WebRTC] ✓ Remote description set (answer)');

      // Add queued ICE candidates
      await addQueuedCandidates();
      console.log('[WebRTC] ✓ Queued ICE candidates processed');
    } catch (error) {
      console.error('[WebRTC] Failed to handle answer:', error);
      setState(prev => ({ ...prev, error: 'Failed to process call' }));
    }
  }, [addQueuedCandidates]);

  /**
   * Handle incoming ICE candidate
   */
  const handleIceCandidate = useCallback(async (message: SignalingMessage) => {
    if (!message.candidate) return;

    if (!peerConnection.current?.remoteDescription) {
      // Queue candidate if remote description not set yet
      console.log('[WebRTC] Queuing ICE candidate');
      iceCandidatesQueue.current.push(message.candidate);
      return;
    }

    try {
      await peerConnection.current.addIceCandidate(
        new RTCIceCandidate(message.candidate)
      );
      console.log('[WebRTC] ICE candidate added');
    } catch (error) {
      console.error('[WebRTC] Failed to add ICE candidate:', error);
    }
  }, []);

  /**
   * Start a call
   */
  const startCall = useCallback(async (
    callId: number,
    callerId: number,
    receiverId: number,
    isCallerRole: boolean
  ): Promise<void> => {
    console.log('[WebRTC] Starting call:', { callId, callerId, receiverId, isCallerRole });

    if (!token) {
      throw new Error('Not authenticated');
    }

    currentCallId.current = callId;
    isCaller.current = isCallerRole;
    isCallActive.current = true;
    callInfoRef.current = { callId, callerId, receiverId };

    setState(prev => ({
      ...prev,
      isConnecting: true,
      isConnected: false,
      error: null,
    }));

    try {
      // Connect to signaling server
      await signalingService.connect(token);

      // Get local audio
      const stream = await getLocalStream();
      console.log('[WebRTC] Got local audio stream with', stream.getAudioTracks().length, 'audio tracks');

      // Create peer connection
      peerConnection.current = createPeerConnection();

      // Add local tracks
      stream.getTracks().forEach(track => {
        console.log('[WebRTC] Adding local track:', track.kind);
        peerConnection.current!.addTrack(track, stream);
      });

      // Join the call room
      signalingService.joinCall(callId, callerId, receiverId);

      // If caller, wait for peer_joined event before sending offer
      // If receiver, wait for offer from caller
      if (isCallerRole) {
        console.log('[WebRTC] Waiting for peer to join before sending offer...');
        // Offer will be sent when peer_joined event is received
      }

      // Set timeout for connection
      setTimeout(() => {
        if (isCallActive.current && peerConnection.current?.connectionState !== 'connected') {
          console.log('[WebRTC] Connection timeout warning');
        }
      }, CALL_TIMEOUTS.CONNECTION);

    } catch (error) {
      console.error('[WebRTC] Failed to start call:', error);
      isCallActive.current = false;
      setState(prev => ({
        ...prev,
        isConnecting: false,
        error: error instanceof Error ? error.message : 'Failed to start call',
      }));
      throw error;
    }
  }, [token, getLocalStream, createPeerConnection]);

  /**
   * End the call
   */
  const endCall = useCallback(() => {
    console.log('[WebRTC] Ending call');

    isCallActive.current = false;

    // Leave signaling room
    if (currentCallId.current) {
      signalingService.leaveCall(currentCallId.current);
    }

    // Stop local stream
    if (localStream.current) {
      localStream.current.getTracks().forEach(track => track.stop());
      localStream.current = null;
    }

    // Close peer connection
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }

    // Clear remote audio
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    // Reset state
    currentCallId.current = null;
    callInfoRef.current = null;
    iceCandidatesQueue.current = [];
    
    setState({
      isConnecting: false,
      isConnected: false,
      isMuted: false,
      error: null,
      connectionState: null,
    });
  }, []);

  /**
   * Toggle microphone mute
   */
  const toggleMute = useCallback(() => {
    if (localStream.current) {
      const audioTrack = localStream.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setState(prev => ({ ...prev, isMuted: !audioTrack.enabled }));
      }
    }
  }, []);

  /**
   * Set up signaling event listeners
   */
  useEffect(() => {
    const unsubOffer = signalingService.on('offer', handleOffer);
    const unsubAnswer = signalingService.on('answer', handleAnswer);
    const unsubIce = signalingService.on('ice_candidate', handleIceCandidate);
    
    // When peer joins, caller should send offer
    const unsubPeerJoined = signalingService.on('peer_joined', async (data) => {
      console.log('[WebRTC] Peer joined the call:', data);
      console.log('[WebRTC] isCaller:', isCaller.current);
      console.log('[WebRTC] peerConnection:', !!peerConnection.current);
      console.log('[WebRTC] currentCallId:', currentCallId.current);
      
      if (isCaller.current && peerConnection.current && currentCallId.current) {
        try {
          console.log('[WebRTC] Creating offer...');
          console.log('[WebRTC] PC signalingState:', peerConnection.current.signalingState);
          console.log('[WebRTC] PC connectionState:', peerConnection.current.connectionState);
          console.log('[WebRTC] Local tracks:', peerConnection.current.getSenders().map(s => s.track?.kind));
          
          const offer = await peerConnection.current.createOffer();
          console.log('[WebRTC] Offer created, setting local description...');
          await peerConnection.current.setLocalDescription(offer);
          console.log('[WebRTC] Local description set, sending offer...');
          signalingService.sendOffer(currentCallId.current, offer);
          console.log('[WebRTC] ✓ Offer sent after peer joined');
        } catch (error) {
          console.error('[WebRTC] Failed to send offer after peer joined:', error);
        }
      }
    });
    
    const handleCallEnded = () => {
      console.log('[WebRTC] Call ended by remote');
      isCallActive.current = false;
      // Inline cleanup to avoid dependency on endCall
      if (currentCallId.current) {
        signalingService.leaveCall(currentCallId.current);
      }
      if (localStream.current) {
        localStream.current.getTracks().forEach(track => track.stop());
        localStream.current = null;
      }
      if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = null;
      }
      currentCallId.current = null;
      callInfoRef.current = null;
      iceCandidatesQueue.current = [];
      setState({
        isConnecting: false,
        isConnected: false,
        isMuted: false,
        error: null,
        connectionState: null,
      });
    };
    
    const unsubEnded = signalingService.on('call_ended', handleCallEnded);

    return () => {
      unsubOffer();
      unsubAnswer();
      unsubIce();
      unsubPeerJoined();
      unsubEnded();
    };
  }, [handleOffer, handleAnswer, handleIceCandidate]);

  /**
   * Cleanup on unmount - use ref to avoid dependency issues
   */
  useEffect(() => {
    const cleanup = () => {
      if (currentCallId.current) {
        signalingService.leaveCall(currentCallId.current);
      }
      if (localStream.current) {
        localStream.current.getTracks().forEach(track => track.stop());
        localStream.current = null;
      }
      if (peerConnection.current) {
        peerConnection.current.close();
        peerConnection.current = null;
      }
    };
    
    return cleanup;
  }, []);

  return {
    ...state,
    startCall,
    endCall,
    toggleMute,
    remoteAudioRef,
  };
}
