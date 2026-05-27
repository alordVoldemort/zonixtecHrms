-- Migration: Add is_online column to users table for instant online/offline status
-- Run this on your database

ALTER TABLE users ADD COLUMN is_online TINYINT(1) DEFAULT 0 AFTER last_login_at;

-- Set all users to offline initially
UPDATE users SET is_online = 0;
