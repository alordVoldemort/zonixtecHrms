const LAST_LOGIN_KEY = 'last_login';
const DEVICE_ID_KEY  = 'device_id';

/** Returns the previously stored last-login ISO string, then updates it to now. */
export function getAndUpdateLastLogin(): string {
  const previous = localStorage.getItem(LAST_LOGIN_KEY) ?? '';
  localStorage.setItem(LAST_LOGIN_KEY, new Date().toISOString());
  return previous;
}

/** Returns a human-readable browser name from the current user-agent. */
export function detectBrowser(): string {
  const ua = navigator.userAgent;
  if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
  if (ua.includes('Edg')) return 'Edge';
  return 'Other';
}

/** Returns the stored device ID or `'Unknown'`. */
export function getDeviceId(): string {
  return localStorage.getItem(DEVICE_ID_KEY) ?? 'Unknown';
}
