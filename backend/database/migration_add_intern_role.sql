-- Migration: Add 'intern' role to user roles enum
-- Date: 2026-03-09
-- Description: Adds 'intern' as a new role option for employee management

-- Modify the role enum to include 'intern'
ALTER TABLE users 
MODIFY COLUMN role ENUM('intern', 'employee', 'team_lead', 'manager', 'hr_admin', 'vp', 'super_admin') DEFAULT 'employee';
