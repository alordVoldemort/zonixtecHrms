-- Add screening status and comments to candidates table
-- Run this migration to add screening process before L1/L2/L3

-- Add screening_status column (pending, screened, rejected)
ALTER TABLE `candidates` 
ADD COLUMN `screening_status` ENUM('pending', 'screened', 'rejected') DEFAULT 'pending' AFTER `source`,
ADD COLUMN `screening_date` DATE NULL AFTER `screening_status`,
ADD COLUMN `screening_by` VARCHAR(255) NULL AFTER `screening_date`,
ADD COLUMN `screening_remarks` TEXT NULL AFTER `screening_by`,
ADD COLUMN `comments` TEXT NULL AFTER `screening_remarks`;

-- Add comment to explain the screening process
-- screening_status: 
--   - pending: Candidate submitted, awaiting initial screening
--   - screened: Passed initial screening, can proceed to L1/L2/L3
--   - rejected: Rejected at screening stage, no further interviews

-- comments: General notes about the candidate (can be updated anytime)
