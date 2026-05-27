-- =============================================
-- Migration: Add VP role to users table
-- Date: 2026-02-13
-- Description: Adds 'vp' to the role ENUM for Vice President support
-- =============================================

-- Add 'vp' to the role ENUM (placing it between hr_admin and super_admin)
ALTER TABLE users 
MODIFY COLUMN role ENUM('employee', 'team_lead', 'manager', 'hr_admin', 'vp', 'super_admin') DEFAULT 'employee';

-- Verify the change
-- SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'users' AND COLUMN_NAME = 'role';

-- If you already created a VP user with the wrong role, run this to fix it:
-- UPDATE users SET role = 'vp' WHERE email = 'anjaligit27@gmail.com';
