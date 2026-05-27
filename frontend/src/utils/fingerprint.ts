import FingerprintJS from '@fingerprintjs/fingerprintjs';

let cachedVisitorId: string | null = null;

/**
 * Get a stable browser fingerprint using FingerprintJS.
 * The result is cached in memory + localStorage so the same tab
 * always returns the same value without re-computing.
 */
export async function getDeviceFingerprint(): Promise<string> {
  if (cachedVisitorId) return cachedVisitorId;

  // Check localStorage first (survives page reloads)
  const stored = localStorage.getItem('device_fingerprint');
  if (stored) {
    cachedVisitorId = stored;
    return stored;
  }

  const fp = await FingerprintJS.load();
  const result = await fp.get();
  cachedVisitorId = result.visitorId;
  localStorage.setItem('device_fingerprint', cachedVisitorId);
  return cachedVisitorId;
}
