-- ============================================================
-- Rate Limiting & Brute-Force Protection
-- Creates the `rate_limits` table used by helpers/rate_limit.php
-- Run once; idempotent (uses IF NOT EXISTS).
-- ============================================================

CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key    VARCHAR(191)     NOT NULL,
    attempts      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    window_start  DATETIME          NOT NULL,
    blocked_until DATETIME          NULL DEFAULT NULL,
    PRIMARY KEY (bucket_key),
    INDEX idx_window  (window_start),
    INDEX idx_blocked (blocked_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
