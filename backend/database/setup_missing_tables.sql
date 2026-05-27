-- =============================================================================
-- setup_missing_tables.sql
-- Run this in phpMyAdmin ONCE to create all tables and columns that are NOT
-- included in the original schema.sql but are required by the application.
--
-- HOW TO USE (phpMyAdmin):
--   1. Open phpMyAdmin → select database u627961759_zonixtec_hrms
--   2. Click "Import" → choose this file → click "Go"
--   3. Ignore any "Duplicate column name" warnings — those just mean the column
--      already exists, which is fine.
--
-- All CREATE TABLE statements are safe to re-run (IF NOT EXISTS).
-- ALTER TABLE ADD COLUMN statements will produce a harmless warning if the
-- column already exists — phpMyAdmin continues with the rest of the script.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- [CRITICAL] rate_limits — used by checkRateLimit() on EVERY request.
-- Missing this table makes ALL endpoints return 500.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rate_limits (
    bucket_key    VARCHAR(191)      NOT NULL,
    attempts      SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    window_start  DATETIME          NOT NULL,
    blocked_until DATETIME          NULL DEFAULT NULL,
    PRIMARY KEY (bucket_key),
    INDEX idx_window  (window_start),
    INDEX idx_blocked (blocked_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- login_logs — device-lock / login history (migration_device_lock.sql)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_logs (
    id                 INT PRIMARY KEY AUTO_INCREMENT,
    user_id            INT NOT NULL,
    device_fingerprint VARCHAR(255),
    ip_address         VARCHAR(45),
    user_agent         TEXT,
    status             ENUM('success','blocked','failed') NOT NULL DEFAULT 'success',
    message            VARCHAR(255),
    login_time         DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_login  (user_id, login_time),
    INDEX idx_status      (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- email_logs — outgoing email audit trail (migration_email_logs.sql)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_logs (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    from_email    VARCHAR(255) NOT NULL DEFAULT 'support@office.zonixtec.com',
    from_name     VARCHAR(255) NOT NULL DEFAULT 'ZONIXTEC',
    to_email      VARCHAR(255) NOT NULL,
    to_name       VARCHAR(255),
    subject       VARCHAR(500) NOT NULL,
    body_html     LONGTEXT,
    body_text     TEXT,
    user_id       INT DEFAULT NULL,
    email_type    VARCHAR(50) DEFAULT 'general',
    status        ENUM('sent','failed') NOT NULL DEFAULT 'sent',
    error_message TEXT DEFAULT NULL,
    sent_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_to_email (to_email),
    INDEX idx_user_id  (user_id),
    INDEX idx_sent_at  (sent_at),
    INDEX idx_type     (email_type),
    INDEX idx_status   (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Chat system tables (chat_schema.sql)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
    id         INT PRIMARY KEY AUTO_INCREMENT,
    type       ENUM('direct','group') DEFAULT 'direct',
    name       VARCHAR(100) NULL,
    created_by INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_type    (type),
    INDEX idx_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_participants (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    conversation_id INT NOT NULL,
    user_id         INT NOT NULL,
    joined_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_read_at    DATETIME NULL,
    is_active       TINYINT(1) DEFAULT 1,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_participant (conversation_id, user_id),
    INDEX idx_user         (user_id),
    INDEX idx_conversation (conversation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    conversation_id INT NOT NULL,
    sender_id       INT NOT NULL,
    message         TEXT NOT NULL,
    message_type    ENUM('text','image','file') DEFAULT 'text',
    file_path       VARCHAR(255) NULL,
    is_deleted      TINYINT(1) DEFAULT 0,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_conversation (conversation_id),
    INDEX idx_sender       (sender_id),
    INDEX idx_created      (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message_read_status (
    id         INT PRIMARY KEY AUTO_INCREMENT,
    message_id INT NOT NULL,
    user_id    INT NOT NULL,
    read_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_read (message_id, user_id),
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Announcement tables (CREATE_ANNOUNCEMENTS_TABLES.sql)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    id         INT PRIMARY KEY AUTO_INCREMENT,
    title      VARCHAR(255) NOT NULL,
    content    TEXT NOT NULL,
    priority   ENUM('low','medium','high','urgent') DEFAULT 'medium',
    created_by INT NOT NULL,
    is_active  BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_created_at (created_at),
    INDEX idx_is_active  (is_active),
    INDEX idx_priority   (priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcement_comments (
    id                INT PRIMARY KEY AUTO_INCREMENT,
    announcement_id   INT NOT NULL,
    user_id           INT NOT NULL,
    comment           TEXT NOT NULL,
    parent_comment_id INT NULL,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (announcement_id)   REFERENCES announcements(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)           REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_comment_id) REFERENCES announcement_comments(id) ON DELETE CASCADE,
    INDEX idx_announcement_id (announcement_id),
    INDEX idx_user_id         (user_id),
    INDEX idx_created_at      (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcement_likes (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    announcement_id INT NOT NULL,
    user_id         INT NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)         REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_announcement_like (announcement_id, user_id),
    INDEX idx_announcement_id (announcement_id),
    INDEX idx_user_id         (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS announcement_comment_likes (
    id         INT PRIMARY KEY AUTO_INCREMENT,
    comment_id INT NOT NULL,
    user_id    INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (comment_id) REFERENCES announcement_comments(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_comment_like (comment_id, user_id),
    INDEX idx_comment_id (comment_id),
    INDEX idx_user_id    (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Attendance requests (migration_attendance_requests.sql)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS missed_punch_requests (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    user_id            INT NOT NULL,
    request_date       DATE NOT NULL,
    request_type       ENUM('missed_punch_in','missed_punch_out','both') NOT NULL DEFAULT 'both',
    expected_punch_in  TIME NULL,
    expected_punch_out TIME NULL,
    reason             TEXT NOT NULL,
    status             ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    reviewed_by        INT NULL,
    review_note        VARCHAR(500) NULL,
    reviewed_at        DATETIME NULL,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_missed_punch (user_id, request_date, request_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS half_day_requests (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT NOT NULL,
    request_date DATE NOT NULL,
    half_type    ENUM('first_half','second_half') NOT NULL DEFAULT 'second_half',
    reason       TEXT NOT NULL,
    status       ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    reviewed_by  INT NULL,
    review_note  VARCHAR(500) NULL,
    reviewed_at  DATETIME NULL,
    outcome      ENUM('half_day','lop') NULL,
    actual_hours DECIMAL(4,2) NULL,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_half_day (user_id, request_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- AI Assistant tables (ai_assistant_schema.sql)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_employee_reports (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    user_id         INT NOT NULL,
    report_type     ENUM('daily','weekly','monthly','custom') NOT NULL DEFAULT 'daily',
    report_date     DATE NOT NULL,
    tasks_summary   TEXT,
    achievements    TEXT,
    blockers        TEXT,
    next_steps      TEXT,
    mood            ENUM('great','good','neutral','stressed','bad') DEFAULT 'neutral',
    raw_input       TEXT,
    ai_summary      TEXT,
    ai_insights     TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_date (user_id, report_date),
    INDEX idx_type      (report_type),
    INDEX idx_date      (report_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_issue_tracking (
    id               INT PRIMARY KEY AUTO_INCREMENT,
    user_id          INT NOT NULL,
    reported_by      INT NOT NULL,
    issue_type       ENUM('hr','technical','interpersonal','workload','other') NOT NULL DEFAULT 'other',
    severity         ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
    title            VARCHAR(255) NOT NULL,
    description      TEXT NOT NULL,
    ai_analysis      TEXT,
    suggested_action TEXT,
    status           ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
    resolved_by      INT NULL,
    resolution_notes TEXT,
    resolved_at      DATETIME NULL,
    created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reported_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id   (user_id),
    INDEX idx_status    (status),
    INDEX idx_severity  (severity),
    INDEX idx_type      (issue_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_bot_conversations (
    id           INT PRIMARY KEY AUTO_INCREMENT,
    user_id      INT NOT NULL,
    session_id   VARCHAR(100) NOT NULL,
    message_type ENUM('user','assistant') NOT NULL DEFAULT 'user',
    content      TEXT NOT NULL,
    context_data JSON,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_session (user_id, session_id),
    INDEX idx_created      (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Columns added by migrations (ALTER TABLE — safe, idempotent)
--
-- The helper procedure _hrms_add_col checks INFORMATION_SCHEMA before
-- issuing ADD COLUMN, so it never throws #1060 "Duplicate column name"
-- even if the column already exists.  phpMyAdmin will not stop on errors.
-- ---------------------------------------------------------------------------

DROP PROCEDURE IF EXISTS _hrms_add_col;

DELIMITER //
CREATE PROCEDURE _hrms_add_col(
    IN p_table      VARCHAR(64),
    IN p_col        VARCHAR(64),
    IN p_definition TEXT
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM   INFORMATION_SCHEMA.COLUMNS
        WHERE  TABLE_SCHEMA = DATABASE()
          AND  TABLE_NAME   = p_table
          AND  COLUMN_NAME  = p_col
    ) THEN
        SET @_sql = CONCAT('ALTER TABLE `', p_table, '` ADD COLUMN `', p_col, '` ', p_definition);
        PREPARE _s FROM @_sql;
        EXECUTE _s;
        DEALLOCATE PREPARE _s;
    END IF;
END //
DELIMITER ;

-- users: device lock (migration_device_lock.sql)
CALL _hrms_add_col('users', 'device_fingerprint', 'VARCHAR(255) DEFAULT NULL');
CALL _hrms_add_col('users', 'device_locked',      'TINYINT(1) NOT NULL DEFAULT 0');

-- users: online presence (migration_add_is_online.sql + migration_add_last_seen.sql)
CALL _hrms_add_col('users', 'is_online',  'TINYINT(1) DEFAULT 0');
CALL _hrms_add_col('users', 'last_seen',  'DATETIME NULL DEFAULT NULL');

-- users: address extras (migration_add_city_state_pincode.sql)
CALL _hrms_add_col('users', 'city',    'VARCHAR(100) DEFAULT NULL');
CALL _hrms_add_col('users', 'state',   'VARCHAR(100) DEFAULT NULL');
CALL _hrms_add_col('users', 'pincode', 'VARCHAR(20) DEFAULT NULL');

-- attendance: regularization + late mark (migration_late_marks.sql)
CALL _hrms_add_col('attendance', 'is_regularized', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL _hrms_add_col('attendance', 'is_late',        'TINYINT(1) NOT NULL DEFAULT 0');

-- payslips: paid timestamp (migration_ctc_payroll.sql)
CALL _hrms_add_col('payslips', 'paid_at', 'DATETIME NULL DEFAULT NULL');

DROP PROCEDURE IF EXISTS _hrms_add_col;

-- Seed is_late from existing punch_in data
UPDATE attendance
SET    is_late = 1
WHERE  punch_in IS NOT NULL
  AND  TIME(punch_in) > '10:15:00'
  AND  is_late = 0;

-- Seed last_seen from last_login_at
UPDATE users SET last_seen = last_login_at
WHERE last_login_at IS NOT NULL AND last_seen IS NULL;

-- Set all users offline on fresh deploy
UPDATE users SET is_online = 0;
