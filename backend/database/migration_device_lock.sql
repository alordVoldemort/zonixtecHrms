-- Migration: Add single-device restriction fields to users table
-- Safe migration: device_locked defaults to FALSE so existing users can login normally

ALTER TABLE users
  ADD COLUMN device_fingerprint VARCHAR(255) DEFAULT NULL AFTER last_login_at,
  ADD COLUMN device_locked TINYINT(1) NOT NULL DEFAULT 0 AFTER device_fingerprint;

-- Create login_logs table for tracking login history
CREATE TABLE IF NOT EXISTS login_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    device_fingerprint VARCHAR(255),
    ip_address VARCHAR(45),
    user_agent TEXT,
    status ENUM('success', 'blocked', 'failed') NOT NULL DEFAULT 'success',
    message VARCHAR(255),
    login_time DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_login (user_id, login_time),
    INDEX idx_status (status)
) ENGINE=InnoDB;
