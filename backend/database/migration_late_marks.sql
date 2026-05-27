-- Migration: Late Mark System
-- Run this once to add the is_late flag to the attendance table.

ALTER TABLE attendance
    ADD COLUMN is_late TINYINT(1) NOT NULL DEFAULT 0
    AFTER is_regularized;

-- Back-fill: mark existing rows where punch_in > 10:15 as is_late = 1
UPDATE attendance
SET    is_late = 1
WHERE  punch_in IS NOT NULL
  AND  TIME(punch_in) > '10:15:00';
