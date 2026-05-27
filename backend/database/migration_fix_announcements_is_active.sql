-- Migration: Fix announcements with NULL is_active
-- Run this in phpMyAdmin or MySQL Workbench to fix existing records
-- that were inserted directly into the DB or before the column had a proper default.

-- Set is_active = 1 for any records where it is currently NULL
UPDATE announcements SET is_active = 1 WHERE is_active IS NULL;

-- Verify the fix:
-- SELECT id, title, is_active FROM announcements;
