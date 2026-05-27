import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services';
import { useAuthStore } from '../../store';
import { ShieldCheck, ArrowLeft, RefreshCw } from 'lucide-react';
import { getDeviceFingerprint } from '../../utils/fingerprint';
import type { OTPVerification } from '../../types';

const OTPVerifyPage = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const redirectInitiated = useRef(false);

  useEffect(() => {
    const email = sessionStorage.getItem('auth_email');
    const tempToken = sessionStorage.getItem('auth_temp_token');

    if (!tempToken) {
      navigate('/login', { replace: true });
      return;
    }

    setMaskedEmail(email);
    setDevOtp(sessionStorage.getItem('auth_dev_otp'));
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting || redirectInitiated.current) {
      return;
    }
    
    setError(null);
    setSuccess(null);

    const tempToken = sessionStorage.getItem('auth_temp_token');
    
    if (!tempToken) {
      setError('Session expired. Please login again.');
      redirectInitiated.current = true;
      setTimeout(() => navigate('/login', { replace: true }), 1500);
      return;
    }

    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setIsSubmitting(true);
    try {
      // Get browser fingerprint for single-device restriction
      const fingerprint = await getDeviceFingerprint();

      const payload: OTPVerification = {
        temp_token: tempToken,
        otp,
        fingerprint,
      };

      const response = await authService.verifyOtp(payload);

      if (response.success && response.data) {
        localStorage.setItem('auth_token', response.data.token);
        login(response.data.user, response.data.token);
        sessionStorage.removeItem('auth_temp_token');
        sessionStorage.removeItem('auth_email');
        sessionStorage.removeItem('auth_dev_otp');
        redirectInitiated.current = true;

        const role = response.data.user.role?.toLowerCase() || 'employee';
        const routes: Record<string, string> = {
          employee: '/employee/dashboard',
          team_lead: '/team-lead/dashboard',
          manager: '/manager/dashboard',
          hr_admin: '/hr/dashboard',
          vp: '/vp/dashboard',
          super_admin: '/admin/dashboard',
        };
        setTimeout(() => {
          navigate(routes[role] || '/employee/dashboard', { replace: true });
        }, 100);
      } else {
        setError(response.message || 'Invalid or expired OTP');
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'OTP verification failed');
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (isResending) return;

    setError(null);
    setSuccess(null);
    setIsResending(true);

    const tempToken = sessionStorage.getItem('auth_temp_token');
    if (!tempToken) {
      setError('Session expired. Please login again.');
      redirectInitiated.current = true;
      setTimeout(() => navigate('/login', { replace: true }), 1500);
      return;
    }

    try {
      const response = await authService.resendOtp({ temp_token: tempToken });

      if (response.success && response.data?.temp_token) {
        sessionStorage.setItem('auth_temp_token', response.data.temp_token);
        if (response.data.dev_otp) {
          sessionStorage.setItem('auth_dev_otp', response.data.dev_otp);
          setDevOtp(response.data.dev_otp);
        }
        setSuccess('OTP has been resent to your email');
        setOtp('');
      } else {
        setError(response.message || 'Failed to resend OTP');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setIsResending(false);
    }
  };

  const handleBackToLogin = () => {
    sessionStorage.removeItem('auth_temp_token');
    sessionStorage.removeItem('auth_email');
    sessionStorage.removeItem('auth_dev_otp');
    redirectInitiated.current = true;
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      {/* Main Container Card */}
      <div className="w-full max-w-[1100px] bg-white rounded-[32px] shadow-xl overflow-hidden flex min-h-[680px]">
        
        {/* Left Panel - OTP Form */}
        <div className="w-full lg:w-1/2 p-8 lg:p-12 relative flex flex-col">
          
          {/* Logo */}
          <div className="flex justify-center mb-8 relative">
            {/* Circular Grid Pattern Background */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none" aria-hidden="true" style={{zIndex:0}}>
              <svg width="72" height="72" viewBox="0 0 72 72" fill="none" className="opacity-30">
                <circle cx="36" cy="36" r="35" stroke="#3b82f6" strokeWidth="0.7" />
                <circle cx="36" cy="36" r="28" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
                <circle cx="36" cy="36" r="21" stroke="#3b82f6" strokeWidth="0.4" opacity="0.3" />
                {Array.from({length: 12}).map((_, i) => {
                  const angle = (i * 30) * Math.PI / 180;
                  const x1 = 36 + 21 * Math.cos(angle);
                  const y1 = 36 + 21 * Math.sin(angle);
                  const x2 = 36 + 35 * Math.cos(angle);
                  const y2 = 36 + 35 * Math.sin(angle);
                  return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3b82f6" strokeWidth="0.5" opacity="0.4" />;
                })}
              </svg>
            </div>
            <img src="/logo.png" alt="Zonixtec Logo" className="h-12 w-auto object-contain relative z-10" />
          </div>

          {/* Grid Pattern - Top Right */}
          <div className="absolute top-16 right-8 opacity-20">
            <div className="grid grid-cols-6 gap-1.5">
              {[...Array(30)].map((_, i) => (
                <div key={i} className="w-1.5 h-1.5 bg-blue-400 rounded-sm"></div>
              ))}
            </div>
          </div>

          {/* Form Content - Centered */}
          <div className="flex-1 flex flex-col justify-center max-w-[340px] mx-auto w-full">
            
            {/* Icon */}
            <div className="flex justify-center mb-4 relative">
              {/* Radial Gradient Glow Background */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none" aria-hidden="true" style={{zIndex:0}}>
                <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
                  <defs>
                    <radialGradient id="glowGrad" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.25" />
                      <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.10" />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity="0.05" />
                    </radialGradient>
                    <linearGradient id="borderGrad" x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#38bdf8" />
                      <stop offset="1" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                  <circle cx="28" cy="28" r="26" fill="url(#glowGrad)" />
                  <circle cx="28" cy="28" r="25" fill="none" stroke="url(#borderGrad)" strokeWidth="1.2" opacity="0.7" />
                </svg>
              </div>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 bg-gradient-to-br from-blue-500 to-blue-700 relative z-10">
                <ShieldCheck className="w-7 h-7 text-white" />
              </div>
            </div>

            {/* Heading */}
            <div className="text-center mb-6">
              <h1 className="text-xl font-bold text-gray-900 mb-1">Verify OTP</h1>
              {maskedEmail && (
                <p className="text-gray-400 text-sm">
                  We've sent a 6-digit OTP to <span className="font-medium text-gray-600">{maskedEmail}</span>
                </p>
              )}
            </div>

            {/* Dev OTP Banner (remove in production) */}
            {devOtp && (
              <div className="p-2.5 mb-4 bg-yellow-50 border border-yellow-200 rounded-lg text-center">
                <p className="text-xs text-yellow-600 font-medium">Dev Mode — OTP:</p>
                <p className="text-lg font-mono font-bold text-yellow-800 tracking-widest">{devOtp}</p>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-3 mb-4 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm text-center">
                {error}
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="p-3 mb-4 bg-green-50 border border-green-100 rounded-lg text-green-600 text-sm text-center">
                {success}
              </div>
            )}

            {/* OTP Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* OTP Field */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Enter OTP</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  className="w-full h-14 px-4 bg-white border border-gray-200 rounded-lg text-2xl text-center text-gray-900 placeholder-gray-400 tracking-[0.5em] font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                  placeholder="------"
                  required
                />
              </div>

              {/* Verify Button */}
              <button
                type="submit"
                disabled={otp.length !== 6 || isSubmitting}
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Verifying...
                  </>
                ) : (
                  'Verify OTP'
                )}
              </button>

              {/* Resend & Back Links */}
              <div className="flex flex-col items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending}
                  className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${isResending ? 'animate-spin' : ''}`} />
                  {isResending ? 'Resending...' : "Didn't receive OTP? Resend"}
                </button>

                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Login
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Panel - Branding */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-50 via-indigo-50/50 to-purple-50/30 items-center justify-center p-10 relative overflow-hidden">
          
          {/* CSS for rotation animation */}
          <style>{`
            @keyframes rotateOrbit {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
            @keyframes counterRotate {
              from { transform: rotate(0deg); }
              to { transform: rotate(-360deg); }
            }
            .orbit-rotate {
              animation: rotateOrbit 20s linear infinite;
            }
            .counter-rotate {
              animation: counterRotate 20s linear infinite;
            }
          `}</style>

          <div className="text-center w-full max-w-md">
            
            {/* Heading */}
            <h2 className="text-2xl font-bold text-gray-900 mb-16">
              Secure <span className="text-blue-600">Verification</span>
            </h2>

            {/* Orbital Icons Display */}
            <div className="relative w-72 h-72 mx-auto mb-16">
              
              {/* Outer Ring - Static */}
              <div className="absolute inset-0 border-2 border-blue-200/60 rounded-full"></div>
              
              {/* Middle Ring - Static */}
              <div className="absolute inset-10 border border-blue-200/40 rounded-full"></div>
              
              {/* Inner Ring - Static */}
              <div className="absolute inset-20 border border-blue-200/30 rounded-full"></div>

              {/* Center Logo */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg border border-gray-100">
                  <img src="/logo.png" alt="Zonixtec Logo" className="w-14 h-14 object-contain" />
                </div>
              </div>

              {/* Rotating Icons Container */}
              <div className="absolute inset-0 orbit-rotate">
                {/* Attendance - Clock Icon (Top) */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <div className="w-11 h-11 bg-emerald-500 rounded-xl shadow-lg flex items-center justify-center counter-rotate">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 6v6l4 2"/>
                    </svg>
                  </div>
                </div>

                {/* Task - Checklist Icon (Top Right - 60deg) */}
                <div className="absolute top-[14%] right-[3%]">
                  <div className="w-11 h-11 bg-orange-500 rounded-xl shadow-lg flex items-center justify-center counter-rotate">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M9 11l3 3L22 4"/>
                      <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
                    </svg>
                  </div>
                </div>

                {/* Leave - Calendar Icon (Bottom Right - 120deg) */}
                <div className="absolute bottom-[14%] right-[3%]">
                  <div className="w-11 h-11 bg-purple-500 rounded-xl shadow-lg flex items-center justify-center counter-rotate">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <rect x="3" y="4" width="18" height="18" rx="2"/>
                      <path d="M16 2v4M8 2v4M3 10h18"/>
                      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
                    </svg>
                  </div>
                </div>

                {/* Salary Slip - Receipt Icon (Bottom) */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
                  <div className="w-11 h-11 bg-green-600 rounded-xl shadow-lg flex items-center justify-center counter-rotate">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                      <path d="M14 2v6h6M9 13h6M9 17h6M9 9h1"/>
                    </svg>
                  </div>
                </div>

                {/* Message - Chat Icon (Bottom Left - 240deg) */}
                <div className="absolute bottom-[14%] left-[3%]">
                  <div className="w-11 h-11 bg-blue-500 rounded-xl shadow-lg flex items-center justify-center counter-rotate">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                    </svg>
                  </div>
                </div>

                {/* Documents - File Icon (Top Left - 300deg) */}
                <div className="absolute top-[14%] left-[3%]">
                  <div className="w-11 h-11 bg-rose-500 rounded-xl shadow-lg flex items-center justify-center counter-rotate">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M14.5 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V7.5L14.5 2z"/>
                      <polyline points="14,2 14,8 20,8"/>
                      <line x1="16" y1="13" x2="8" y2="13"/>
                      <line x1="16" y1="17" x2="8" y2="17"/>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Text */}
            <p className="text-gray-500 text-sm leading-relaxed">
              Your security is our priority. <span className="font-semibold text-gray-700">Two-factor authentication</span> keeps your account safe.
            </p>

            {/* Pagination Dots */}
            <div className="flex justify-center mt-8 gap-2">
              <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
              <div className="w-5 h-1.5 bg-blue-600 rounded-full"></div>
              <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default OTPVerifyPage;
