import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store';
import { authService } from '../../services';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import type { LoginCredentials } from '../../types';

const LoginPage = () => {
  const navigate = useNavigate();
  const { setLoading } = useAuthStore();
  const [form, setForm] = useState<LoginCredentials>({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const navigationInitiated = useRef(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSubmitting || navigationInitiated.current) {
      return;
    }

    setError(null);
    setIsSubmitting(true);
    setLoading(true);

    try {
      const response = await authService.login(form);

      if (response.success && response.data?.temp_token) {
        sessionStorage.setItem('auth_temp_token', response.data.temp_token);
        sessionStorage.setItem('auth_email', response.data.email || form.email);
        if (response.data.dev_otp) {
          sessionStorage.setItem('auth_dev_otp', response.data.dev_otp);
        }
        navigationInitiated.current = true;
        navigate('/verify-otp', { replace: true });
      } else {
        setError(response.message || 'Login failed');
        setIsSubmitting(false);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Login failed. Please try again.');
      setIsSubmitting(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      {/* Main Container Card */}
      <div className="w-full max-w-[1100px] bg-white rounded-[32px] shadow-xl overflow-hidden flex min-h-[680px]">
        
        {/* Left Panel - Login Form */}
        <div className="w-full lg:w-1/2 p-8 lg:p-12 relative flex flex-col">
          
          {/* Logo */}
          <div className="flex justify-center mb-8 relative">
            {/* Circular Grid Pattern Background */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none" aria-hidden="true" style={{zIndex:0}}>
              <svg width="72" height="72" viewBox="0 0 72 72" fill="none" className="opacity-30">
                {/* Concentric Circles */}
                <circle cx="36" cy="36" r="35" stroke="#3b82f6" strokeWidth="0.7" />
                <circle cx="36" cy="36" r="28" stroke="#3b82f6" strokeWidth="0.5" opacity="0.5" />
                <circle cx="36" cy="36" r="21" stroke="#3b82f6" strokeWidth="0.4" opacity="0.3" />
                {/* Radial Lines */}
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
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 bg-white relative z-10">
                <img src="/zonixtec-icon.png" alt="Zonixtec Z Icon" className="w-10 h-10 object-contain" />
              </div>
            </div>

            {/* Heading */}
            <div className="text-center mb-6">
              <h1 className="text-xl font-bold text-gray-900 mb-1">Login to your account!</h1>
              <p className="text-gray-400 text-sm">Enter your registered email address and password to login!</p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 mb-4 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm text-center">
                {error}
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Email Field */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="zonixtec.com"
                    className="w-full h-11 pl-10 pr-4 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    required
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••••••"
                    className="w-full h-11 pl-10 pr-10 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    required
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center py-1">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}   
                    className="w-4 h-4 text-blue-600 bg-white border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="ml-2 text-sm text-gray-500">Remember me</span>
                </label>
              </div>

              {/* Login Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Logging in...
                  </>
                ) : (
                  'Login'
                )}
              </button>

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
              Manage Your <span className="text-blue-600">Workforce</span>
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
              Complete <span className="font-semibold text-gray-700">Attendance, Tasks, Leaves, Payroll, Messaging and Document Management</span> all in one place.
            </p>

            {/* Pagination Dots */}
            <div className="flex justify-center mt-8 gap-2">
              <div className="w-5 h-1.5 bg-blue-600 rounded-full"></div>
              <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
              <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default LoginPage;
