-- Migration: Add common departments
-- Run this SQL on your production database to add the missing departments

INSERT IGNORE INTO departments (name, code, description) VALUES
('Development', 'DEV', 'Software Development Team'),
('Testing', 'QA', 'Quality Assurance & Testing Team'),
('UI/UX Design', 'UIUX', 'UI/UX Design Team'),
('Data Analysis', 'DATA', 'Data Analysis & Analytics Team'),
('DevOps', 'DEVOPS', 'DevOps & Infrastructure Team'),
('Support', 'SUP', 'Technical Support Team'),
('IT', 'IT', 'Information Technology Department'),
('Administration', 'ADMIN', 'Administration Department');

-- Note: INSERT IGNORE will skip rows if a department with the same name/code already exists
-- If your table has UNIQUE constraint on name or code, duplicates will be safely skipped
