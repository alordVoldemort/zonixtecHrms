-- Migration: Attendance Requests (Missed Punch + Half Day)
-- Run this SQL against your database

-- ── Missed Punch Requests ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS missed_punch_requests (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    request_date    DATE NOT NULL,
    request_type    ENUM('missed_punch_in','missed_punch_out','both') NOT NULL DEFAULT 'both',
    expected_punch_in  TIME NULL COMMENT 'Employee-reported punch-in time',
    expected_punch_out TIME NULL COMMENT 'Employee-reported punch-out time',
    reason          TEXT NOT NULL,
    status          ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    reviewed_by     INT NULL,
    review_note     VARCHAR(500) NULL,
    reviewed_at     DATETIME NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_missed_punch (user_id, request_date, request_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── Half Day Requests ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS half_day_requests (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    request_date    DATE NOT NULL,
    half_type       ENUM('first_half','second_half') NOT NULL DEFAULT 'second_half'
                    COMMENT 'first_half = morning off, second_half = afternoon off',
    reason          TEXT NOT NULL,
    status          ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    reviewed_by     INT NULL,
    review_note     VARCHAR(500) NULL,
    reviewed_at     DATETIME NULL,
    -- Outcome after approval (set based on actual working hours)
    outcome         ENUM('half_day','lop') NULL COMMENT 'half_day if >= 4 hrs worked, lop otherwise',
    actual_hours    DECIMAL(4,2) NULL COMMENT 'Actual hours worked on that day',
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_half_day (user_id, request_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
