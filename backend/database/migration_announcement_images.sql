    -- Migration: Add image support to announcements
    -- Run this SQL to add image_url column to announcements table

    ALTER TABLE announcements 
    ADD COLUMN image_url VARCHAR(500) NULL AFTER content,
    ADD COLUMN image_caption VARCHAR(500) NULL AFTER image_url;

    -- Add index for better performance
    ALTER TABLE announcements ADD INDEX idx_announcements_active_priority (is_active, priority, created_at);
