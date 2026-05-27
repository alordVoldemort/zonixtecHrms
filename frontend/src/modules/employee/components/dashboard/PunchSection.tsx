import { useState, useEffect } from 'react';
import { Clock, Play, Square, Coffee, TrendingUp, CheckCircle2, AlertCircle, Timer, CalendarDays, LogIn, LogOut, MapPin, X, MapPinOff, Navigation, ShieldCheck, CalendarOff } from 'lucide-react';
import { attendanceService } from '../../../../services';
import type { PunchState } from '../../../../types';

interface AttendanceData {
  punch_in?: string | null;
  punchIn?: string | null;
  punch_out?: string | null;
  punchOut?: string | null;
  status?: string | null;
  working_hours?: string | null;
  workingHours?: string | null;
  is_regularized?: boolean | number;
  isRegularized?: boolean;
  notes?: string | null;
}

const PunchSection = () => {
  const [punchState, setPunchState] = useState<PunchState | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceData | null>(null);
  const [workingTime, setWorkingTime] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [locationError, setLocationError] = useState<{ title: string; message: string; distance?: number } | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'punch_in' | 'punch_out' | null>(null);

  // Fetch data on mount
  useEffect(() => {
    fetchPunchState();
    fetchTodayAttendance();
  }, []);

  // Real-time clock update - runs every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Working time calculation - updates when attendance changes or every second
  useEffect(() => {
    const calculateAndSetWorkingTime = () => {
      if (!todayAttendance?.punchIn) {
        setWorkingTime({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      
      // Parse punch time - handle both full datetime and time-only formats
      const parseTime = (timeStr: string): Date => {
        // Check if it's just time (HH:MM:SS or HH:MM)
        if (timeStr && timeStr.match(/^\d{2}:\d{2}(:\d{2})?$/)) {
          const today = new Date();
          const [hours, minutes, seconds = '0'] = timeStr.split(':');
          today.setHours(parseInt(hours), parseInt(minutes), parseInt(seconds), 0);
          return today;
        }
        // Otherwise parse as full datetime
        return new Date(timeStr);
      };
      
      const punchIn = parseTime(todayAttendance.punchIn);
      const endTime = todayAttendance.punchOut ? parseTime(todayAttendance.punchOut) : new Date();
      const diffMs = endTime.getTime() - punchIn.getTime();
      
      // Handle negative diff (shouldn't happen but safeguard)
      if (diffMs < 0) {
        setWorkingTime({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
      setWorkingTime({ hours, minutes, seconds });
    };

    calculateAndSetWorkingTime();
    
    // Only start timer if punched in but not out
    if (todayAttendance?.punchIn && !todayAttendance?.punchOut) {
      const workingTimer = setInterval(calculateAndSetWorkingTime, 1000);
      return () => clearInterval(workingTimer);
    }
  }, [todayAttendance]);

  // Auto punch-out at 6:30 PM if still punched in
  useEffect(() => {
    if (!todayAttendance?.punchIn || todayAttendance?.punchOut) return;

    const checkAutoPunchOut = () => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      // Trigger at or after 18:30 IST
      if (h > 18 || (h === 18 && m >= 30)) {
        attendanceService.punchOut()
          .then((res) => {
            if (res.success && res.data) {
              const data = res.data as AttendanceData;
              setTodayAttendance((prev) => ({
                ...prev,
                punchOut: data.punch_out || data.punchOut || '18:30:00',
                workingHours: data.working_hours || data.workingHours,
              }));
              setSuccess('You were automatically punched out at 6:30 PM.');
              fetchPunchState();
            }
          })
          .catch(() => {/* silent — backend already handles it */});
      }
    };

    const timer = setInterval(checkAutoPunchOut, 30000); // check every 30 s
    checkAutoPunchOut(); // also check immediately on mount
    return () => clearInterval(timer);
  }, [todayAttendance?.punchIn, todayAttendance?.punchOut]);

  const fetchPunchState = async () => {
    try {
      const response = await attendanceService.getPunchState();
      if (response.success && response.data) {
        setPunchState(response.data);
      } else {
        setError('Failed to load punch state. Please refresh the page.');
      }
    } catch (error: unknown) {
      if ((error as { response?: { status?: number } })?.response?.status === 401) {
        window.location.href = '/login';
      }
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      const response = await attendanceService.getTodayAttendance();
      if (response.success && response.data) {
        // Backend returns attendance with snake_case fields
        const data = response.data as AttendanceData;
        const attendance = (data as Record<string, unknown>).attendance as AttendanceData | undefined || data;
        setTodayAttendance({
          punchIn: attendance?.punch_in || attendance?.punchIn || null,
          punchOut: attendance?.punch_out || attendance?.punchOut || null,
          status: attendance?.status || null,
          workingHours: attendance?.working_hours || attendance?.workingHours || null,
          isRegularized: attendance?.is_regularized == 1 || attendance?.is_regularized === true,
          notes: attendance?.notes || null,
        });
      } else {
        // No attendance data for today
      }
    } catch (error: unknown) {
      if ((error as { response?: { status?: number } })?.response?.status === 401) {
        window.location.href = '/login';
      }
    }
  };

  // Helper function to get current geolocation
  const getCurrentLocation = (): Promise<{ latitude: number; longitude: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser. Please use a modern browser with location support.'));
        return;
      }

      setLocationStatus('Getting your location...');
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocationStatus(null);
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          setLocationStatus(null);
          switch (error.code) {
            case error.PERMISSION_DENIED:
              reject(new Error('Location access denied. Please enable location permissions in your browser settings to punch in.'));
              break;
            case error.POSITION_UNAVAILABLE:
              reject(new Error('Location information unavailable. Please ensure GPS is enabled on your device.'));
              break;
            case error.TIMEOUT:
              reject(new Error('Location request timed out. Please try again.'));
              break;
            default:
              reject(new Error('Unable to get your location. Please try again.'));
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    });
  };

  const handlePunchClick = () => {
    // Show confirmation modal before punching
    if (punchState?.punchType === 'punch_in') {
      setConfirmAction('punch_in');
      setShowConfirmModal(true);
    } else if (punchState?.punchType === 'punch_out') {
      setConfirmAction('punch_out');
      setShowConfirmModal(true);
    }
  };

  const executePunch = async () => {
    setShowConfirmModal(false);
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    setLocationError(null);
    
    try {
      if (confirmAction === 'punch_in') {
        // Get geolocation before punch in
        let location: { latitude: number; longitude: number };
        try {
          location = await getCurrentLocation();
        } catch (locErr: unknown) {
          const locErrMsg = (locErr as { message?: string })?.message || 'Location access failed';
          setLocationError({
            title: 'Location Access Required',
            message: locErrMsg
          });
          setShowLocationModal(true);
          setIsLoading(false);
          return;
        }
        
        const response = await attendanceService.punchIn(location);
        
        if (response.success && response.data) {
          // Immediately update UI with punch in data
          const data = response.data as AttendanceData;
          setTodayAttendance({
            punchIn: data.punch_in || data.punchIn,
            punchOut: null,
            status: data.status
          });
          setSuccess(response.message || 'Punched in successfully!');
        } else {
          setError(response.message || 'Failed to punch in');
        }
      } else if (confirmAction === 'punch_out') {
        const response = await attendanceService.punchOut();
        if (response.success && response.data) {
          // Immediately update UI with punch out data
          const data = response.data as AttendanceData;
          setTodayAttendance((prev) => ({
            ...prev,
            punchOut: data.punch_out || data.punchOut,
            workingHours: data.working_hours || data.workingHours
          }));
          setSuccess(response.message || 'Punched out successfully!');
        } else {
          setError(response.message || 'Failed to punch out');
        }
      }
      // Refresh punch state to update button
      await fetchPunchState();
    } catch (error: unknown) {
      const e = error as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage = e?.response?.data?.message || e?.message || 'Network error. Please check your connection and try again.';
      
      // Check if it's a location/distance error
      if (errorMessage.includes('not within') || errorMessage.includes('distance') || errorMessage.includes('office premises')) {
        // Extract distance if available
        const distanceMatch = errorMessage.match(/(\d+)\s*meters/);
        const distance = distanceMatch ? parseInt(distanceMatch[1]) : undefined;
        
        setLocationError({
          title: 'Outside Office Premises',
          message: errorMessage,
          distance: distance
        });
        setShowLocationModal(true);
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
      
      // Clear success/error messages after 5 seconds
      setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
  };

  const formatDateLong = (date: Date) => {
    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  };

  const formatTimeOnly = (timeStr: string) => {
    // Handle time-only format (HH:MM:SS or HH:MM)
    if (timeStr && timeStr.match(/^\d{2}:\d{2}(:\d{2})?$/)) {
      const [hours, minutes] = timeStr.split(':');
      const hour = parseInt(hours);
      const period = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      return `${hour12.toString().padStart(2, '0')}:${minutes} ${period}`;
    }
    // Otherwise parse as full datetime
    const date = new Date(timeStr);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
  };

  const getPunchButtonContent = () => {
    if (!punchState) return { text: 'Loading', icon: Clock, disabled: true };
    
    switch (punchState.punchType) {
      case 'punch_in':
        return { text: 'Punch In', icon: Play, disabled: false };
      case 'punch_out':
        return { text: 'Punch Out', icon: Square, disabled: false };
      case 'holiday':
        return { text: 'Holiday', icon: Coffee, disabled: true };
      case 'disabled':
        return { text: 'Closed', icon: Clock, disabled: true };
      default:
        return { text: 'Closed', icon: Clock, disabled: true };
    }
  };

  // Punch window open 09:40 – 18:30 IST
  const getPunchWindowInfo = (): { status: 'not_open' | 'open' | 'closed'; label: string } => {
    const nowIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const h = nowIST.getHours();
    const m = nowIST.getMinutes();
    const totalMins = h * 60 + m;
    const openMins  = 9 * 60 + 40;   // 09:40
    const closeMins = 18 * 60 + 30;  // 18:30
    if (totalMins < openMins)   return { status: 'not_open', label: 'Opens at 9:40 AM' };
    if (totalMins >= closeMins) return { status: 'closed',   label: 'Closed at 6:30 PM' };
    return { status: 'open', label: 'Open until 6:30 PM' };
  };
  const pwInfo = getPunchWindowInfo();

  const getStatusBadge = () => {
    // Show holiday/weekly off badge when punch is disabled for holiday
    if (punchState?.punchType === 'holiday') {
      return { label: 'Holiday', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Coffee };
    }
    if (!todayAttendance) return { label: 'Not Started', color: 'bg-slate-100 text-slate-600 border-slate-200', icon: AlertCircle };
    
    switch (todayAttendance.status) {
      case 'present':
        return { label: 'Present', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 };
      case 'half_day':
        return { label: 'Half Day', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock };
      case 'absent':
        return { label: 'Absent', color: 'bg-red-50 text-red-700 border-red-200', icon: AlertCircle };
      default:
        return { label: 'Working', color: 'bg-blue-50 text-blue-700 border-blue-200', icon: TrendingUp };
    }
  };

  const buttonContent = getPunchButtonContent();
  const statusInfo = getStatusBadge();
  const ButtonIcon = buttonContent.icon;
  const StatusIcon = statusInfo.icon;
  const isPunchIn = buttonContent.text === 'Punch In';
  const isPunchOut = buttonContent.text === 'Punch Out';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header Section - Clean Professional Design */}
      <div className="border-b border-gray-100 px-4 sm:px-6 py-4 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-2.5 rounded-xl">
              <Timer className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-gray-900 font-semibold text-lg">Attendance</h3>
              <p className="text-gray-500 text-sm">Mark your daily attendance</p>
            </div>
          </div>
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border ${statusInfo.color}`}>
            <StatusIcon className="w-4 h-4" />
            <span>{statusInfo.label}</span>
          </div>
        </div>
        
        {/* Error/Success Messages */}
        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-800 font-medium">{error}</p>
            </div>
          </div>
        )}
        
        
        {locationStatus && (
          <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0 animate-pulse" />
              <p className="text-sm text-blue-800 font-medium">{locationStatus}</p>
            </div>
          </div>
        )}
        
        {success && (
          <div className="mt-4 p-3 rounded-lg bg-green-50 border border-green-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-800 font-medium">{success}</p>
            </div>
          </div>
        )}
      </div>

      {/* Main Content - Responsive Layout */}
      <div className="p-4 sm:p-6">
        {/* Responsive: stack on mobile, row on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {/* Current Time */}
          <div className="md:col-span-1 flex flex-col justify-center mb-4 md:mb-0">
            <div className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 md:p-5 shadow-sm flex flex-col items-center justify-center min-h-[140px] md:h-[160px]">
              <div className="flex items-center gap-2 text-gray-500 mb-2 sm:mb-3">
                <Clock className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Current Time (IST)</span>
              </div>
              <div className="text-xl sm:text-2xl md:text-xl lg:text-2xl xl:text-3xl font-bold text-gray-900 font-mono tracking-tight mb-1 sm:mb-2 text-center whitespace-nowrap">
                {formatTime(currentTime)}
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <CalendarDays className="w-4 h-4" />
                <span className="text-xs sm:text-sm">{formatDateLong(currentTime)}</span>
              </div>
            </div>
          </div>

          {/* Punch Button */}
          <div className="md:col-span-1 flex flex-col items-center justify-center px-4 mb-4 md:mb-0">
            {punchState?.punchType === 'holiday' ? (
              <div className="flex flex-col items-center justify-center w-full">
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gray-100 border-2 border-gray-200 flex flex-col items-center justify-center">
                  <CalendarOff className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400 mb-1" />
                  <span className="text-xs sm:text-sm font-semibold text-gray-400">Day Off</span>
                </div>
                <p className="text-xs text-gray-500 mt-3 text-center max-w-[200px] font-medium">
                  {punchState.holidayName || 'Holiday today'} — punch-in is not available.
                </p>
              </div>
            ) : punchState?.punchType === 'disabled' ? (
              /* ── Punch window closed / not yet open ── */
              <div className="flex flex-col items-center justify-center w-full gap-3">
                {/* Icon circle */}
                <div className={`w-28 h-28 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center border-4 shadow-inner ${
                  pwInfo.status === 'not_open'
                    ? 'bg-blue-50 border-blue-200'
                    : 'bg-red-50 border-red-200'
                }`}>
                  {pwInfo.status === 'not_open' ? (
                    <>
                      <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-blue-400 mb-1" />
                      <span className="text-[10px] sm:text-xs font-bold text-blue-500 text-center leading-tight px-1">Not Yet<br/>Open</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="w-8 h-8 sm:w-10 sm:h-10 text-red-400 mb-1" style={{ transform: 'rotate(135deg)' }} />
                      <span className="text-[10px] sm:text-xs font-bold text-red-500 text-center leading-tight px-1">Window<br/>Closed</span>
                    </>
                  )}
                </div>

                {/* Status pill */}
                <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  pwInfo.status === 'not_open'
                    ? 'bg-blue-100 border-blue-300 text-blue-700'
                    : 'bg-red-100 border-red-300 text-red-700'
                }`}>
                  <Clock className="w-3 h-3" />
                  {pwInfo.label}
                </div>

                {/* Detail message */}
                <p className={`text-xs text-center max-w-[220px] leading-relaxed font-medium ${
                  pwInfo.status === 'not_open' ? 'text-blue-600' : 'text-red-600'
                }`}>
                  {pwInfo.status === 'not_open'
                    ? 'Punch-in opens at 9:40 AM IST. Please return at office start time.'
                    : <>Punch-in closed at 6:30 PM IST.<br />You will be marked <strong>Absent</strong> for today.</>
                  }
                </p>

                {/* Office hours row */}
                <div className="flex items-center gap-3 mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl w-full max-w-[220px]">
                  <div className="flex flex-col items-center flex-1">
                    <span className="text-[9px] text-gray-400 uppercase font-semibold tracking-wide">Opens</span>
                    <span className="text-sm font-bold text-gray-700 font-mono">9:40 AM</span>
                  </div>
                  <div className="h-6 w-px bg-gray-300" />
                  <div className="flex flex-col items-center flex-1">
                    <span className="text-[9px] text-gray-400 uppercase font-semibold tracking-wide">Closes</span>
                    <span className="text-sm font-bold text-gray-700 font-mono">6:30 PM</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <button
                  onClick={handlePunchClick}
                  disabled={buttonContent.disabled || isLoading}
                  className={`relative w-28 h-28 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-xl ${
                    isLoading
                      ? 'cursor-wait'
                      : buttonContent.disabled
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer hover:scale-105 active:scale-95'
                  } ${
                    isPunchIn
                      ? 'bg-emerald-500 hover:bg-emerald-600'
                      : isPunchOut
                      ? 'bg-rose-500 hover:bg-rose-600'
                      : 'bg-gray-400'
                  }`}
                >
                  {/* Pulse ring for active state */}
                  {!buttonContent.disabled && !isLoading && (
                    <div className={`absolute inset-0 rounded-full animate-ping opacity-25 ${
                      isPunchIn ? 'bg-emerald-400' : isPunchOut ? 'bg-rose-400' : 'bg-gray-400'
                    }`} style={{ animationDuration: '2s' }}></div>
                  )}
                  <div className="relative flex flex-col items-center text-white z-10">
                    {isLoading ? (
                      <>
                        <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span className="text-xs sm:text-sm mt-2 font-medium">Processing...</span>
                      </>
                    ) : buttonContent.disabled ? (
                      <>
                        <ButtonIcon className="w-8 h-8 sm:w-12 sm:h-12 mb-2 opacity-60" strokeWidth={2.5} />
                        <span className="text-xs sm:text-sm font-semibold opacity-60">{buttonContent.text}</span>
                      </>
                    ) : (
                      <>
                        <ButtonIcon className="w-8 h-8 sm:w-12 sm:h-12 mb-2" strokeWidth={2.5} />
                        <span className="text-xs sm:text-sm font-semibold">{buttonContent.text}</span>
                      </>
                    )}
                  </div>
                </button>

                {/* Punch State Message */}
                {punchState?.message && (
                  <p className="text-xs text-gray-500 mt-3 sm:mt-4 text-center max-w-[180px] font-medium">
                    {punchState.message}
                  </p>
                )}

                {/* Location Requirement Note for Punch In */}
                {isPunchIn && !buttonContent.disabled && (
                  <div className="flex items-center gap-1 text-xs text-blue-600 mt-2">
                    <MapPin className="w-3 h-3" />
                    <span>Location required</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Working Hours - Match Current Time Section */}
          <div className="md:col-span-1 flex flex-col justify-center mb-4 md:mb-0">
            <div className="bg-white border border-gray-200 rounded-xl p-3 sm:p-4 md:p-5 shadow-sm flex flex-col items-center justify-center min-h-[140px] md:h-[160px]">
              <div className="flex items-center gap-2 text-gray-500 mb-2 sm:mb-3">
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Working Hours</span>
              </div>
              <div className="text-xl sm:text-2xl md:text-xl lg:text-2xl xl:text-3xl font-bold text-indigo-600 font-mono tracking-tight mb-1 sm:mb-2 text-center flex items-center gap-1 sm:gap-2 whitespace-nowrap">
                <span>{String(workingTime.hours).padStart(2, '0')}</span>
                <span className="text-gray-300">:</span>
                <span>{String(workingTime.minutes).padStart(2, '0')}</span>
                <span className="text-gray-300">:</span>
                <span className="text-emerald-600">{String(workingTime.seconds).padStart(2, '0')}</span>
              </div>
              <div className="flex items-center gap-4 mt-2">
                <div className="flex flex-col items-center">
                  <span className="text-xs text-gray-500 font-medium">Hours</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xs text-gray-500 font-medium">Minutes</span>
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-xs text-gray-500 font-medium">Seconds</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section - Punch In/Out Times */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-100">
          {/* Punch In Time */}
          <div className={`flex flex-col xs:flex-row items-center justify-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl text-center border ${
            todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR')
              ? 'bg-blue-50 border-blue-300'
              : 'bg-emerald-50 border-emerald-200'
          }`}>
            <div className={`p-2 sm:p-3 rounded-xl flex items-center justify-center shadow-md ${
              todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR')
                ? 'bg-blue-500'
                : 'bg-emerald-500'
            }`}>
              <LogIn className="w-7 h-7 text-white drop-shadow" />
            </div>
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider mb-0.5 sm:mb-1 ${
                todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR')
                  ? 'text-blue-700'
                  : 'text-emerald-700'
              }`}>Punch In Time</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">
                {todayAttendance?.punchIn ? formatTimeOnly(todayAttendance.punchIn) : '— : —'}
              </p>
              {todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR') && (
                <div className="flex items-center justify-center gap-1 mt-1.5 px-2 py-0.5 bg-blue-100 border border-blue-200 rounded-full">
                  <ShieldCheck className="w-3 h-3 text-blue-600" />
                  <span className="text-[10px] font-semibold text-blue-700">Missed Punch · Approved by HR</span>
                </div>
              )}
            </div>
          </div>

          {/* Punch Out Time */}
          <div className={`flex flex-col xs:flex-row items-center justify-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl text-center border ${
            todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR')
              ? 'bg-blue-50 border-blue-300'
              : 'bg-rose-50 border-rose-200'
          }`}>
            <div className={`p-2 sm:p-3 rounded-xl flex items-center justify-center shadow-md ${
              todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR')
                ? 'bg-blue-500'
                : 'bg-rose-500'
            }`}>
              <LogOut className="w-7 h-7 text-white drop-shadow" />
            </div>
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider mb-0.5 sm:mb-1 ${
                todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR')
                  ? 'text-blue-700'
                  : 'text-rose-700'
              }`}>Punch Out Time</p>
              <p className="text-lg sm:text-2xl font-bold text-gray-900">
                {todayAttendance?.punchOut ? formatTimeOnly(todayAttendance.punchOut) : '— : —'}
              </p>
              {todayAttendance?.isRegularized && todayAttendance?.notes?.includes('HR') && todayAttendance?.punchOut && (
                <div className="flex items-center justify-center gap-1 mt-1.5 px-2 py-0.5 bg-blue-100 border border-blue-200 rounded-full">
                  <ShieldCheck className="w-3 h-3 text-blue-600" />
                  <span className="text-[10px] font-semibold text-blue-700">Updated · Approved by HR</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-auto transform animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className={`relative bg-gradient-to-br px-6 py-5 rounded-t-2xl ${
              confirmAction === 'punch_in' 
                ? 'from-emerald-500 to-emerald-600' 
                : 'from-rose-500 to-rose-600'
            }`}>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/20 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5 text-white" />
              </button>
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                  {confirmAction === 'punch_in' ? (
                    <LogIn className="w-8 h-8 text-white" />
                  ) : (
                    <LogOut className="w-8 h-8 text-white" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {confirmAction === 'punch_in' ? 'Confirm Punch In' : 'Confirm Punch Out'}
                  </h3>
                  <p className={`text-sm mt-0.5 ${
                    confirmAction === 'punch_in' ? 'text-emerald-100' : 'text-rose-100'
                  }`}>
                    Attendance Confirmation
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <div className={`border-l-4 p-4 rounded-lg mb-6 ${
                confirmAction === 'punch_in' 
                  ? 'bg-emerald-50 border-emerald-500' 
                  : 'bg-rose-50 border-rose-500'
              }`}>
                <div className="flex items-start gap-3">
                  <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    confirmAction === 'punch_in' ? 'text-emerald-600' : 'text-rose-600'
                  }`} />
                  <div className="flex-1">
                    <p className={`text-sm leading-relaxed font-medium ${
                      confirmAction === 'punch_in' ? 'text-emerald-800' : 'text-rose-800'
                    }`}>
                      {confirmAction === 'punch_in' 
                        ? 'Are you sure you want to punch in? This will mark your attendance for today.'
                        : 'Are you sure you want to punch out? This will mark the end of your working day.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-gray-600" />
                    <span className="text-sm font-medium text-gray-700">Current Time</span>
                  </div>
                  <span className="text-lg font-bold text-gray-900">
                    {currentTime.toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                      timeZone: 'Asia/Kolkata'
                    })}
                  </span>
                </div>
                <div className="pt-3 border-t border-gray-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">Today's Date</span>
                    <span className="font-semibold text-gray-900">
                      {currentTime.toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        timeZone: 'Asia/Kolkata'
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {confirmAction === 'punch_in' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-800">
                      Location verification will be performed to ensure you are within office premises.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 pb-6 flex gap-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={executePunch}
                className={`flex-1 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98] ${
                  confirmAction === 'punch_in'
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700'
                    : 'bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700'
                }`}
              >
                {confirmAction === 'punch_in' ? 'Yes, Punch In' : 'Yes, Punch Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Error Modal */}
      {showLocationModal && locationError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-auto transform animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="relative bg-gradient-to-br from-red-500 to-red-600 px-6 py-5 rounded-t-2xl">
              <button
                onClick={() => setShowLocationModal(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/20 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5 text-white" />
              </button>
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                  <MapPinOff className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{locationError.title}</h3>
                  <p className="text-red-100 text-sm mt-0.5">Location Verification Failed</p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-5">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-red-800 leading-relaxed">
                      {locationError.message}
                    </p>
                  </div>
                </div>
              </div>

              {locationError.distance && (
                <div className="bg-gray-50 rounded-xl p-4 mb-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Navigation className="w-5 h-5 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Your Distance</span>
                    </div>
                    <span className="text-2xl font-bold text-red-600">{locationError.distance}m</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">Required Range</span>
                      <span className="font-semibold text-emerald-600">≤ 50m</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  What to do next:
                </h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>Move closer to the office premises (within 50 meters)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>Ensure GPS/Location services are enabled</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>Try again once you're at the office location</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 pb-6">
              <button
                onClick={() => setShowLocationModal(false)}
                className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PunchSection;
