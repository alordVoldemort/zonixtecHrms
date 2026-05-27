<?php
/**
 * Rate Limiting & Brute-Force Protection
 *
 * Uses the `rate_limits` DB table for a persistent sliding-window counter.
 * Works across multiple PHP processes / workers without file-locking.
 *
 * Bucket key patterns used by this application:
 *   "api:{ip}"         — general API throttle (index.php)
 *   "login:{ip}"       — login brute-force (AuthController)
 *   "otp_verify:{ip}"  — OTP verification brute-force (AuthController)
 *   "otp_resend:{ip}"  — OTP resend throttle (AuthController)
 *   "forgot:{ip}"      — forgot-password brute-force (AuthController)
 */

/**
 * Resolve the real client IP address.
 *
 * Checks Cloudflare → real-IP → X-Forwarded-For → REMOTE_ADDR in order.
 * Only returns a value that validates as an IP address.
 */
function getClientIp(): string
{
    $candidates = [
        'HTTP_CF_CONNECTING_IP',  // Cloudflare (most authoritative when CF is in front)
        'HTTP_X_REAL_IP',         // Nginx $proxy_add_x_forwarded_for / real_ip
        'HTTP_X_FORWARDED_FOR',   // Generic reverse proxy / load balancer
        'REMOTE_ADDR',            // Direct TCP connection — always present
    ];

    foreach ($candidates as $key) {
        if (empty($_SERVER[$key])) {
            continue;
        }
        // X-Forwarded-For may be a comma-separated list; the leftmost entry is the client.
        $ip = trim(explode(',', $_SERVER[$key])[0]);
        if (filter_var($ip, FILTER_VALIDATE_IP)) {
            return $ip;
        }
    }

    return '0.0.0.0';
}

/**
 * Enforce a rate limit for the given bucket key.
 *
 * Terminates the request with HTTP 429 if the limit is exceeded.
 * On the first request in a new window, the record is inserted (or reset) and
 * the request is allowed through. Subsequent requests within the same window
 * increment the counter; once max is hit the request is rejected and,
 * if $lockoutSecs > 0, a timed lockout is applied to that bucket.
 *
 * @param string $bucket       Unique key identifying this limit (action + IP).
 * @param int    $maxAttempts  Requests allowed before the limit triggers.
 * @param int    $windowSecs   Sliding-window duration in seconds.
 * @param int    $lockoutSecs  How long to block after exceeding the limit
 *                             (0 = reject until the window expires naturally).
 */
function checkRateLimit(
    string $bucket,
    int $maxAttempts,
    int $windowSecs,
    int $lockoutSecs = 0
): void {
    try {
        checkRateLimitInternal($bucket, $maxAttempts, $windowSecs, $lockoutSecs);
    } catch (\PDOException $e) {
        // Fail open: if the rate_limits table doesn't exist (migration not yet run)
        // or the DB is temporarily unavailable, log and allow the request through.
        // This prevents a missing table from taking down the entire application.
        error_log('[RateLimit] Skipped — DB error: ' . $e->getMessage());
    }
}

/**
 * Internal implementation — extracted so checkRateLimit() can wrap it in try/catch.
 */
function checkRateLimitInternal(
    string $bucket,
    int $maxAttempts,
    int $windowSecs,
    int $lockoutSecs = 0
): void {
    $pdo = getDbConnection();
    $now = time();

    $stmt = $pdo->prepare(
        'SELECT attempts,
                UNIX_TIMESTAMP(window_start) AS ws,
                UNIX_TIMESTAMP(blocked_until) AS bu
         FROM rate_limits
         WHERE bucket_key = ?'
    );
    $stmt->execute([$bucket]);
    $row = $stmt->fetch();

    if ($row) {
        // ── 1. Currently blocked? ────────────────────────────────────────
        if ($row['bu'] !== null && (int) $row['bu'] > $now) {
            $retryAfter = (int) $row['bu'] - $now;
            header('Retry-After: ' . $retryAfter);
            errorResponse(
                'Too many requests. Try again in ' . ceil($retryAfter / 60) . ' minute(s).',
                429
            );
        }

        $windowAge = $now - (int) $row['ws'];

        // ── 2. Window expired — open a fresh window ──────────────────────
        if ($windowAge >= $windowSecs) {
            $pdo->prepare(
                'UPDATE rate_limits
                 SET attempts = 1, window_start = NOW(), blocked_until = NULL
                 WHERE bucket_key = ?'
            )->execute([$bucket]);
            return; // First request in the new window — allow.
        }

        // ── 3. At or over the limit? ─────────────────────────────────────
        if ((int) $row['attempts'] >= $maxAttempts) {
            if ($lockoutSecs > 0) {
                $until = date('Y-m-d H:i:s', $now + $lockoutSecs);
                $pdo->prepare(
                    'UPDATE rate_limits SET blocked_until = ? WHERE bucket_key = ?'
                )->execute([$until, $bucket]);
                $retryAfter = $lockoutSecs;
            } else {
                $retryAfter = $windowSecs - $windowAge;
            }
            header('Retry-After: ' . max(1, (int) $retryAfter));
            errorResponse('Too many requests. Try again later.', 429);
        }

        // ── 4. Within limit — increment ──────────────────────────────────
        $pdo->prepare(
            'UPDATE rate_limits SET attempts = attempts + 1 WHERE bucket_key = ?'
        )->execute([$bucket]);
    } else {
        // ── First request ever for this bucket — insert ──────────────────
        try {
            $pdo->prepare(
                'INSERT INTO rate_limits (bucket_key, attempts, window_start) VALUES (?, 1, NOW())'
            )->execute([$bucket]);
        } catch (\PDOException $e) {
            // Duplicate key from a concurrent request — fall back to increment.
            $pdo->prepare(
                'UPDATE rate_limits SET attempts = attempts + 1 WHERE bucket_key = ?'
            )->execute([$bucket]);
        }
    }
}

/**
 * Delete expired / stale rate-limit records.
 *
 * Called probabilistically from index.php (1% of requests) so the table
 * stays lean without requiring a dedicated cron job.
 */
function cleanupRateLimits(): void
{
    try {
        getDbConnection()->exec(
            "DELETE FROM rate_limits
             WHERE (blocked_until IS NULL     AND window_start  < DATE_SUB(NOW(), INTERVAL 1 HOUR))
                OR (blocked_until IS NOT NULL AND blocked_until < NOW())"
        );
    } catch (\PDOException $e) {
        error_log('[RateLimit] Cleanup failed: ' . $e->getMessage());
    }
}
