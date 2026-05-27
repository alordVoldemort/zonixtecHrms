-- =============================================================================
-- migration_performance_indexes.sql
-- Production performance indexes for Zonixtec HRMS
--
-- HOW TO RUN:
--   mysql -u root -p zonixtec_hrms < migration_performance_indexes.sql
--
-- All statements use CREATE INDEX IF NOT EXISTS (MySQL 8+) or the equivalent
-- IF NOT EXISTS guard so the file is safe to re-run.
--
-- RULE OF THUMB APPLIED:
--   • Add composite indexes only where ≥2 columns always appear together in
--     WHERE / ORDER BY clauses (avoids over-indexing).
--   • Every foreign-key column that is NOT already indexed gets a plain index
--     so MySQL can resolve ON DELETE / ON UPDATE constraints without full scans.
--   • Covering indexes (index contains all SELECTed columns) are noted where
--     they eliminate the row look-up entirely.
-- =============================================================================

USE u627961759_zonixtec_hrms;

-- ---------------------------------------------------------------------------
-- attendance
-- ---------------------------------------------------------------------------
-- countLateMark(): WHERE user_id=? AND is_late=1 AND date BETWEEN ? AND ?
-- The UNIQUE key uk_user_date (user_id, date) already covers date range scans,
-- but adding is_late lets MySQL avoid hitting the row at all (covering index).
ALTER TABLE attendance
    ADD INDEX IF NOT EXISTS idx_user_late_date (user_id, is_late, date);

-- ---------------------------------------------------------------------------
-- leave_requests
-- ---------------------------------------------------------------------------
-- Queries filter on (user_id, status) together and ORDER BY created_at.
-- The existing idx_user and idx_status are separate; a composite is faster.
ALTER TABLE leave_requests
    ADD INDEX IF NOT EXISTS idx_user_status (user_id, status),
    ADD INDEX IF NOT EXISTS idx_user_dates  (user_id, start_date, end_date);

-- ---------------------------------------------------------------------------
-- payslips
-- ---------------------------------------------------------------------------
-- Already has UNIQUE uk_user_month_year (user_id, month, year) and
-- idx_period (month, year).  Add a status composite for bulk-send queries:
--   WHERE month=? AND year=? AND status=?
ALTER TABLE payslips
    ADD INDEX IF NOT EXISTS idx_period_status  (month, year, status),
    ADD INDEX IF NOT EXISTS idx_user_generated (user_id, generated_at);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
-- list(): WHERE user_id=? AND is_read=? ORDER BY created_at DESC
-- count(): WHERE user_id=? AND is_read=0
-- markAllRead(): WHERE user_id=? AND is_read=0
ALTER TABLE notifications
    ADD INDEX IF NOT EXISTS idx_user_read_created (user_id, is_read, created_at);

-- ---------------------------------------------------------------------------
-- messages  (chat)
-- ---------------------------------------------------------------------------
-- getMessages(): WHERE conversation_id=? AND is_deleted=0 ORDER BY created_at DESC LIMIT ?
-- getMessagesAfter(): WHERE conversation_id=? AND id > ? AND is_deleted=0
-- Covering composite avoids row look-up for count queries.
ALTER TABLE messages
    ADD INDEX IF NOT EXISTS idx_conv_deleted_created (conversation_id, is_deleted, created_at),
    ADD INDEX IF NOT EXISTS idx_sender_conv          (sender_id, conversation_id);

-- ---------------------------------------------------------------------------
-- message_read_status  (chat)
-- ---------------------------------------------------------------------------
-- getReadReceipts(): WHERE message_id=? AND user_id!=?
-- markMessagesRead(): INSERT IGNORE ... WHERE id IN (...)
-- A covering index on (message_id, user_id) is already present as the UNIQUE key.
-- Add a user-centric index for per-user unread count queries:
ALTER TABLE message_read_status
    ADD INDEX IF NOT EXISTS idx_user_message (user_id, message_id);

-- ---------------------------------------------------------------------------
-- conversation_participants  (chat)
-- ---------------------------------------------------------------------------
-- checkParticipant(): WHERE conversation_id=? AND user_id=? AND is_active=1
-- getConversations(): WHERE cp.user_id=? AND cp.is_active=1
-- The UNIQUE key unique_participant(conversation_id, user_id) + idx_user already
-- exist.  Add is_active to the user index to avoid row access for the active check.
ALTER TABLE conversation_participants
    ADD INDEX IF NOT EXISTS idx_user_active (user_id, is_active, conversation_id);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
-- Queries often filter (assigned_to, status) together.
ALTER TABLE tasks
    ADD INDEX IF NOT EXISTS idx_assigned_status (assigned_to, status),
    ADD INDEX IF NOT EXISTS idx_created_status  (created_by, status);

-- ---------------------------------------------------------------------------
-- attendance_regularization
-- ---------------------------------------------------------------------------
-- allRequests HR view: WHERE status='pending' ORDER BY created_at
ALTER TABLE attendance_regularization
    ADD INDEX IF NOT EXISTS idx_status_created (status, created_at);

-- ---------------------------------------------------------------------------
-- tickets
-- ---------------------------------------------------------------------------
-- stats(): GROUP BY status; index(): WHERE user_id=? OR assigned_to=?
ALTER TABLE tickets
    ADD INDEX IF NOT EXISTS idx_status_created (status, created_at),
    ADD INDEX IF NOT EXISTS idx_assigned       (assigned_to);

-- ---------------------------------------------------------------------------
-- ticket_replies  (if table exists)
-- ---------------------------------------------------------------------------
ALTER TABLE ticket_replies
    ADD INDEX IF NOT EXISTS idx_ticket (ticket_id);

-- ---------------------------------------------------------------------------
-- task_time_logs  (time tracking)
-- ---------------------------------------------------------------------------
-- activeTimer(): WHERE task_id=? AND user_id=? AND end_time IS NULL
ALTER TABLE task_time_logs
    ADD INDEX IF NOT EXISTS idx_task_user_end (task_id, user_id, end_time);

-- ---------------------------------------------------------------------------
-- project_members  (if exists)
-- ---------------------------------------------------------------------------
ALTER TABLE project_members
    ADD INDEX IF NOT EXISTS idx_user_project (user_id, project_id);

-- ---------------------------------------------------------------------------
-- announcements
-- ---------------------------------------------------------------------------
ALTER TABLE announcements
    ADD INDEX IF NOT EXISTS idx_is_active_created (is_active, created_at);
