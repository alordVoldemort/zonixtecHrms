/**
 * Presence Service
 *
 * Keeps the current user marked as "online" on the server via a lightweight
 * heartbeat call every HEARTBEAT_INTERVAL ms.  The backend marks a user
 * offline automatically when no heartbeat is received within 60 seconds.
 *
 * On page unload (browser close / tab close / refresh) we fire a best-effort
 * navigator.sendBeacon request so the server knows immediately — no waiting
 * for the 60-second timeout.
 */

import { API_BASE_URL } from '../config/constants';

const HEARTBEAT_INTERVAL = 20_000; // 20 seconds

let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

/** Send a single heartbeat to the server. */
async function sendHeartbeat(): Promise<void> {
  const token = localStorage.getItem('auth_token');
  if (!token) return;

  try {
    await fetch(`${API_BASE_URL}/auth/heartbeat`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
  } catch {
    // Network error — silently ignore; next tick will retry
  }
}

/** Handler registered with beforeunload to mark user offline instantly. */
function handleBeforeUnload(): void {
  const token = localStorage.getItem('auth_token');
  if (!token) return;

  // navigator.sendBeacon cannot set custom headers, so pass the token as a
  // query param — the PHP getAuthUser() helper accepts ?token= as a fallback.
  const url = `${API_BASE_URL}/auth/offline?token=${encodeURIComponent(token)}`;
  navigator.sendBeacon(url, new Blob([], { type: 'application/json' }));
}

/**
 * Start the heartbeat loop and register the unload handler.
 * Call this once the user is authenticated.
 */
export function startHeartbeat(): void {
  if (heartbeatTimer !== null) return; // already running

  // Fire once immediately, then on interval
  sendHeartbeat();
  heartbeatTimer = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);

  window.addEventListener('beforeunload', handleBeforeUnload);
}

/**
 * Stop the heartbeat loop and remove the unload handler.
 * Call this when the user logs out or the session ends.
 */
export function stopHeartbeat(): void {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  window.removeEventListener('beforeunload', handleBeforeUnload);
}
