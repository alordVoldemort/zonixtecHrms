-- Migration to add document read tracking
-- This allows tracking which employees have read which documents
-- HR can see who has acknowledged policies

-- Create document_reads table
CREATE TABLE document_reads (
    id INT PRIMARY KEY AUTO_INCREMENT,
    document_id INT NOT NULL,
    user_id INT NOT NULL,
    read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Prevent duplicate reads
    UNIQUE KEY unique_document_user (document_id, user_id),
    
    INDEX idx_document (document_id),
    INDEX idx_user (user_id),
    INDEX idx_read_at (read_at)
) ENGINE=InnoDB COMMENT='Tracks which employees have read which documents';

-- Add indexes to documents table for better performance
CREATE INDEX idx_documents_user_policy ON documents(user_id, is_policy);

-- Verification query
SELECT 
    d.name as document_name,
    u.first_name,
    u.last_name,
    dr.read_at
FROM document_reads dr
INNER JOIN documents d ON dr.document_id = d.id
INNER JOIN users u ON dr.user_id = u.id
ORDER BY dr.read_at DESC
LIMIT 10;
