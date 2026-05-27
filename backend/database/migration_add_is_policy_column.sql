-- Migration to add is_policy column to documents table
-- This allows us to distinguish between policies and company documents
-- Both use user_id = NULL for "visible to all" but are shown in different tabs

-- Add is_policy column (0 = company document, 1 = policy)
ALTER TABLE documents 
ADD COLUMN is_policy TINYINT(1) DEFAULT 0 NOT NULL
COMMENT '0 = company document, 1 = policy (both user_id=NULL for all employees)';

-- Update existing documents with user_id = NULL to be policies
-- (Assuming existing NULL documents are policies)
UPDATE documents 
SET is_policy = 1 
WHERE user_id IS NULL;

-- Add index for better query performance
CREATE INDEX idx_is_policy ON documents(is_policy);

-- Verification query - check the changes
SELECT 
    user_id,
    is_policy,
    CASE 
        WHEN user_id IS NULL AND is_policy = 1 THEN 'Policy (visible to all)'
        WHEN user_id IS NULL AND is_policy = 0 THEN 'Company Document (visible to all)'
        WHEN user_id IS NOT NULL THEN CONCAT('Personal/Employee doc (user_id=', user_id, ')')
    END as document_category,
    COUNT(*) as count
FROM documents
GROUP BY user_id, is_policy
ORDER BY user_id, is_policy;
