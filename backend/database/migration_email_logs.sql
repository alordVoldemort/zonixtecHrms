-- Migration: Email Logs Table
-- Stores all outgoing emails sent by the HRMS system for super admin visibility.
-- Run this once on the database.

CREATE TABLE IF NOT EXISTS email_logs (
    id             INT PRIMARY KEY AUTO_INCREMENT,
    from_email     VARCHAR(255) NOT NULL DEFAULT 'support@office.zonixtec.com',
    from_name      VARCHAR(255) NOT NULL DEFAULT 'ZONIXTEC',
    to_email       VARCHAR(255) NOT NULL,
    to_name        VARCHAR(255),
    subject        VARCHAR(500) NOT NULL,
    body_html      LONGTEXT,
    body_text      TEXT,
    user_id        INT DEFAULT NULL,       -- FK to users (employee this email was sent to)
    email_type     VARCHAR(50) DEFAULT 'general',  -- salary_slip, leave_approved, leave_rejected, otp, password_reset, etc.
    status         ENUM('sent','failed') NOT NULL DEFAULT 'sent',
    error_message  TEXT DEFAULT NULL,      -- populated when status = 'failed'
    sent_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_to_email  (to_email),
    INDEX idx_user_id   (user_id),
    INDEX idx_sent_at   (sent_at),
    INDEX idx_type      (email_type),
    INDEX idx_status    (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
