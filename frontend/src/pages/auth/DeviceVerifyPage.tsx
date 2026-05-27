import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card } from '../../components/ui';
import { authService } from '../../services';
import { useAuthStore } from '../../store';
import { Monitor, Smartphone, CheckCircle, AlertTriangle } from 'lucide-react';

const DeviceVerifyPage = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState<boolean | null>(null);
  const [deviceInfo, setDeviceInfo] = useState<{
    deviceId: string;
    deviceType: string;
    browser: string;
    os: string;
  } | null>(null);
  const [error, setError] = useState('');
  const checkInitiated = useRef(false);

  const email = sessionStorage.getItem('auth_email');

  useEffect(() => {
    if (!email) {
      navigate('/login');
      return;
    }

    // Only check device once
    if (checkInitiated.current) return;
    checkInitiated.current = true;

    // Generate device info
    const info = {
      deviceId: localStorage.getItem('device_id') || generateDeviceId(),
      deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
      browser: getBrowserName(),
      os: getOSName(),
    };
    setDeviceInfo(info);
    localStorage.setItem('device_id', info.deviceId);

    // Check if device is registered
    checkDevice(info);
  }, [email, navigate]);

  const generateDeviceId = () => {
    return 'device_' + Math.random().toString(36).substring(2, 15);
  };

  const getBrowserName = () => {
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Safari')) return 'Safari';
    if (ua.includes('Edge')) return 'Edge';
    return 'Unknown';
  };

  const getOSName = () => {
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iOS')) return 'iOS';
    return 'Unknown';
  };

  const checkDevice = async (info: typeof deviceInfo) => {
    try {
      const response = await authService.verifyDevice({ email: email!, deviceInfo: info! });
      if (response.success && response.data) {
        // Device is registered, login successful
        localStorage.setItem('auth_token', response.data.token);
        login(response.data.user, response.data.token);
        sessionStorage.removeItem('auth_email');
        setIsRegistered(true);
        // Delay redirect to show success message
        const data = response.data;
        setTimeout(() => {
          redirectToDashboard(data.user.role);
        }, 500);
      } else {
        setIsRegistered(false);
      }
    } catch (err: unknown) {
      if ((err as { response?: { status?: number } })?.response?.status === 403) {
        // Device not registered
        setIsRegistered(false);
      } else {
        setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Device verification failed');
        setIsRegistered(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterDevice = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await authService.registerDevice({ email: email!, deviceInfo: deviceInfo! });
      if (response.success && response.data) {
        localStorage.setItem('auth_token', response.data.token);
        login(response.data.user, response.data.token);
        sessionStorage.removeItem('auth_email');
        setIsRegistered(true);
        // Delay redirect to show success message
        const data = response.data;
        setTimeout(() => {
          redirectToDashboard(data.user.role);
        }, 500);
      } else {
        setError(response.message || 'Failed to register device');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Device registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const redirectToDashboard = (role: string) => {
    const normalizedRole = role?.toLowerCase() || 'employee';
    const routes: Record<string, string> = {
      employee: '/employee/dashboard',
      team_lead: '/team-lead/dashboard',
      manager: '/manager/dashboard',
      hr_admin: '/hr/dashboard',
      vp: '/vp/dashboard',
      super_admin: '/admin/dashboard',
    };
    navigate(routes[normalizedRole] || '/employee/dashboard');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg text-center">
          <div className="py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Verifying device...</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-600">Zonixtec HRMS</h1>
        </div>

        <Card className="shadow-lg">
          <div className="text-center mb-6">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
              isRegistered === false ? 'bg-yellow-100' : 'bg-green-100'
            }`}>
              {deviceInfo?.deviceType === 'mobile' ? (
                <Smartphone className={`h-8 w-8 ${isRegistered === false ? 'text-yellow-600' : 'text-green-600'}`} />
              ) : (
                <Monitor className={`h-8 w-8 ${isRegistered === false ? 'text-yellow-600' : 'text-green-600'}`} />
              )}
            </div>
            <h2 className="text-2xl font-semibold text-gray-900">Device Verification</h2>
          </div>

          {error && (
            <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm text-center">
              {error}
            </div>
          )}

          {isRegistered === false && (
            <div className="space-y-4">
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-yellow-800">New Device Detected</p>
                    <p className="text-sm text-yellow-700 mt-1">
                      This device is not registered with your account. Would you like to register it?
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-2">Device Information:</p>
                <div className="space-y-1 text-sm text-gray-600">
                  <p>Type: {deviceInfo?.deviceType}</p>
                  <p>Browser: {deviceInfo?.browser}</p>
                  <p>OS: {deviceInfo?.os}</p>
                </div>
              </div>

              <Button onClick={handleRegisterDevice} className="w-full" isLoading={isLoading}>
                Register This Device
              </Button>

              <p className="text-center text-sm text-gray-500">
                Note: Employees can only use one registered device
              </p>
            </div>
          )}

          {isRegistered === true && (
            <div className="text-center py-4">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <p className="text-gray-600">Device verified successfully!</p>
              <p className="text-sm text-gray-500 mt-2">Redirecting to dashboard...</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default DeviceVerifyPage;
