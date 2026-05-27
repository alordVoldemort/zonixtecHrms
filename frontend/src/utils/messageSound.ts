/**
 * Notification sounds — Web Audio API, no external files needed.
 *
 * KEY DESIGN:
 *  - Singleton AudioContext shared across all calls (no cold-start delay).
 *  - ctx.resume() awaited before every play so suspended contexts wake
 *    instantly (browsers auto-suspend contexts after ~30 s of silence).
 *  - Pre-warmed on first user interaction so the context is already
 *    running by the time the first notification arrives.
 */

const AudioCtxCtor =
  typeof window !== 'undefined'
    ? window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    : null;

let _ctx: AudioContext | null = null;

/** Returns the singleton context, creating it on first call. */
function getCtx(): AudioContext | null {
  if (!AudioCtxCtor) return null;
  if (!_ctx) {
    try {
      _ctx = new AudioCtxCtor();
    } catch {
      return null;
    }
  }
  return _ctx;
}

/**
 * Pre-warm the AudioContext on the first user gesture so it is
 * already in "running" state when the first notification fires.
 * Called once from the app root / layout.
 */
export function warmUpAudio(): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

// Auto-attach warm-up to the first click/touch/keydown on the page
if (typeof document !== 'undefined') {
  const handler = () => {
    warmUpAudio();
    document.removeEventListener('click',     handler);
    document.removeEventListener('touchstart', handler);
    document.removeEventListener('keydown',    handler);
  };
  document.addEventListener('click',      handler, { once: true, passive: true });
  document.addEventListener('touchstart', handler, { once: true, passive: true });
  document.addEventListener('keydown',    handler, { once: true, passive: true });
}

/** Schedules tones on an already-running context. */
function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const osc  = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  // Slight pitch fall gives a warm natural decay
  osc.frequency.exponentialRampToValueAtTime(freq * 0.97, startTime + duration);

  // Instant attack (1 ms ramp) → smooth exponential decay
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

/**
 * Chat message "pop" — a crisp two-note ascending tap.
 * Plays immediately without any perceived delay.
 */
export function playMessageSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const doPlay = () => {
    const t = ctx.currentTime;
    scheduleTone(ctx, 1200, t,        0.12, 0.35);        // high tick
    scheduleTone(ctx, 900,  t + 0.08, 0.14, 0.28);        // lower follow
  };

  if (ctx.state === 'running') {
    doPlay();
  } else {
    ctx.resume().then(doPlay).catch(() => {});
  }
}

/**
 * Announcement "ding-dong" — a clear two-bell chime.
 * Distinctly different from the chat pop.
 */
export function playAnnouncementSound(): void {
  const ctx = getCtx();
  if (!ctx) return;

  const doPlay = () => {
    const t = ctx.currentTime;
    // Ding — C6
    scheduleTone(ctx, 1047, t,        0.4,  0.45);
    // Shimmer harmonic — E6, slightly softer
    scheduleTone(ctx, 1319, t + 0.01, 0.22, 0.18);
    // Dong — G5, after the ding
    scheduleTone(ctx, 784,  t + 0.42, 0.4,  0.38);
  };

  if (ctx.state === 'running') {
    doPlay();
  } else {
    ctx.resume().then(doPlay).catch(() => {});
  }
}
