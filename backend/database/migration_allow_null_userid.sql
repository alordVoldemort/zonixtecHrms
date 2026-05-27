-- Migration to allow NULL user_id for company-wide policy documents
-- Run this SQL script on your database

-- First, drop the existing foreign key constraint
ALTER TABLE documents 
DROP FOREIGN KEY documents_ibfk_1;

-- Modify user_id column to allow NULL
ALTER TABLE documents 
MODIFY COLUMN user_id INT NULL;

-- Add back the foreign key constraint with NULL support
ALTER TABLE documents 
ADD CONSTRAINT documents_ibfk_1 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Verify the change
DESCRIBE documents;

-- Optional: Update existing policy documents (if any with user_id = 0)
-- UPDATE documents SET user_id = NULL WHERE user_id = 0;
