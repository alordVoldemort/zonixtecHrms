import { useCall } from '../../store/callStore';
import { Phone, PhoneOff, PhoneIncoming, User, Mic, MicOff, Volume2 } from 'lucide-react';

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const IncomingCallModal = () => {
  const { incomingCall, acceptCall, rejectCall } = useCall();

  if (!incomingCall) return null;

  const caller = incomingCall.caller;
  const callerName = caller ? `${caller.first_name} ${caller.last_name}` : 'Unknown';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm mx-4 text-center animate-pulse-subtle">
        {/* Caller Avatar */}
        <div className="relative mx-auto mb-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center mx-auto ring-4 ring-green-200 animate-pulse">
            {caller?.profile_photo ? (
              <img src={caller.profile_photo} alt="" className="w-full h-full rounded-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            ) : (
              <User className="w-12 h-12 text-white" />
            )}
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
            <PhoneIncoming className="w-4 h-4 text-white" />
          </div>
        </div>

        {/* Caller Info */}
        <h2 className="text-xl font-bold text-gray-900 mb-1">{callerName}</h2>
        {caller?.designation && (
          <p className="text-sm text-gray-500 mb-2">{caller.designation}</p>
        )}
        <p className="text-green-600 font-medium mb-8 animate-pulse">
          Incoming {incomingCall.call_type === 'video' ? 'Video' : 'Voice'} Call...
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-8">
          <button
            onClick={rejectCall}
            className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-500/30 transition-all hover:scale-110"
          >
            <PhoneOff className="w-7 h-7" />
          </button>
          <button
            onClick={acceptCall}
            className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center shadow-lg shadow-green-500/30 transition-all hover:scale-110"
          >
            <Phone className="w-7 h-7" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const OutgoingCallModal = () => {
  const { currentCall, isCalling, endCall } = useCall();

  if (!isCalling || !currentCall) return null;

  const receiver = currentCall.receiver;
  const receiverName = receiver ? `${receiver.first_name} ${receiver.last_name}` : 'Unknown';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm mx-4 text-center">
        {/* Receiver Avatar */}
        <div className="relative mx-auto mb-6">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center mx-auto ring-4 ring-blue-200">
            {receiver?.profile_photo ? (
              <img src={receiver.profile_photo} alt="" className="w-full h-full rounded-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            ) : (
              <User className="w-12 h-12 text-white" />
            )}
          </div>
        </div>

        {/* Receiver Info */}
        <h2 className="text-xl font-bold text-gray-900 mb-1">{receiverName}</h2>
        {receiver?.designation && (
          <p className="text-sm text-gray-500 mb-2">{receiver.designation}</p>
        )}
        <p className="text-blue-600 font-medium mb-8">
          <span className="inline-flex items-center gap-2">
            Calling
            <span className="flex gap-1">
              <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </span>
          </span>
        </p>

        {/* End Call Button */}
        <button
          onClick={endCall}
          className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-500/30 transition-all hover:scale-110 mx-auto"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
};

export const ActiveCallModal = () => {
  const { 
    currentCall, 
    isCallActive, 
    callDuration, 
    endCall,
    isMuted,
    toggleMute,
    isConnecting,
    isConnected,
    connectionError,
    remoteAudioRef
  } = useCall();

  if (!isCallActive || !currentCall) return null;

  // Determine the other person in the call
  const otherPerson = currentCall.caller || currentCall.receiver;
  const otherName = otherPerson ? `${otherPerson.first_name} ${otherPerson.last_name}` : 'Unknown';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800">
      {/* Hidden audio element for remote stream - must have autoPlay and playsInline */}
      <audio 
        ref={remoteAudioRef} 
        autoPlay 
        playsInline 
        style={{ display: 'none' }}
      />
      
      <div className="text-center">
        {/* Avatar */}
        <div className="relative mx-auto mb-6">
          <div className="w-32 h-32 rounded-full bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center mx-auto ring-4 ring-white/20">
            {otherPerson?.profile_photo ? (
              <img src={otherPerson.profile_photo} alt="" className="w-full h-full rounded-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            ) : (
              <User className="w-16 h-16 text-white" />
            )}
          </div>
          {/* Pulse ring animation */}
          {isConnected && (
            <div className="absolute inset-0 rounded-full border-4 border-green-400/50 animate-ping" style={{ animationDuration: '2s' }}></div>
          )}
        </div>

        {/* Info */}
        <h2 className="text-2xl font-bold text-white mb-1">{otherName}</h2>
        {otherPerson?.designation && (
          <p className="text-white/60 mb-2">{otherPerson.designation}</p>
        )}
        
        {/* Connection Status */}
        {isConnecting && (
          <p className="text-yellow-400 text-sm mb-2">Connecting...</p>
        )}
        {connectionError && (
          <p className="text-red-400 text-sm mb-2">{connectionError}</p>
        )}
        {isConnected && (
          <p className="text-green-400 text-sm mb-2">Connected</p>
        )}
        
        {/* Duration */}
        <div className="bg-white/10 backdrop-blur-sm rounded-full px-6 py-2 inline-block mb-12">
          <span className="text-white text-lg font-mono">{formatDuration(callDuration)}</span>
        </div>

        {/* Call Controls */}
        <div className="flex items-center justify-center gap-6">
          {/* Mute button */}
          <button 
            onClick={toggleMute}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
              isMuted 
                ? 'bg-red-500/80 hover:bg-red-500 text-white' 
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>

          {/* End Call */}
          <button
            onClick={endCall}
            className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-500/40 transition-all hover:scale-110"
          >
            <PhoneOff className="w-7 h-7" />
          </button>

          {/* Speaker indicator */}
          <button className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all">
            <Volume2 className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

// Combined component for all call modals
export const CallModals = () => {
  return (
    <>
      <IncomingCallModal />
      <OutgoingCallModal />
      <ActiveCallModal />
    </>
  );
};

export default CallModals;
