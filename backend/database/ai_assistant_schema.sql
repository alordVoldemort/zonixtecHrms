-- =============================================
-- AI ASSISTANT & AUTOMATED PROJECT MANAGEMENT SCHEMA
-- Intelligent Bot for Issue Tracking, Progress Monitoring,
-- and Automatic Task Scheduling
-- =============================================

-- USE zonixtec_hrms;
-- NOTE: Comment out above line and use your actual database name
-- For shared hosting: USE u627961759_zonixtechrms;
-- Or run this script after connecting to your database directly

-- =============================================
-- AI EMPLOYEE REPORTS TABLE
-- Stores periodic reports from employees (every 2 hours)
-- =============================================
CREATE TABLE IF NOT EXISTS ai_employee_reports (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    task_id INT,
    project_id INT,
    
    -- Report content
    report_text TEXT NOT NULL,
    current_status ENUM('working', 'stuck', 'completed', 'blocked', 'idle') DEFAULT 'working',
    progress_percentage DECIMAL(5, 2) DEFAULT 0,
    
    -- Issues/Blockers
    has_issue TINYINT(1) DEFAULT 0,
    issue_description TEXT,
    issue_severity ENUM('low', 'medium', 'high', 'critical'),
    
    -- AI Analysis
    ai_sentiment ENUM('positive', 'neutral', 'negative', 'frustrated') DEFAULT 'neutral',
    ai_productivity_score DECIMAL(5, 2) DEFAULT 0,
    ai_suggestions TEXT,
    
    -- Metadata
    report_type ENUM('scheduled', 'manual', 'bot_prompted') DEFAULT 'scheduled',
    reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
    
    INDEX idx_user_date (user_id, reported_at),
    INDEX idx_status (current_status),
    INDEX idx_has_issue (has_issue),
    INDEX idx_task (task_id)
) ENGINE=InnoDB;

-- =============================================
-- AI ISSUE TRACKING TABLE
-- Tracks employee issues/blocks with time extensions
-- =============================================
CREATE TABLE IF NOT EXISTS ai_issue_tracking (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    task_id INT,
    project_id INT,
    report_id INT,
    
    -- Issue details
    issue_title VARCHAR(200) NOT NULL,
    issue_description TEXT NOT NULL,
    issue_type ENUM('technical', 'resource', 'clarification', 'dependency', 'personal', 'other') DEFAULT 'technical',
    severity ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    
    -- Status tracking
    status ENUM('reported', 'acknowledged', 'investigating', 'resolved', 'cancelled') DEFAULT 'reported',
    
    -- Time management
    original_deadline DATETIME,
    extended_deadline DATETIME,
    time_extension_minutes INT DEFAULT 0,
    auto_extension_applied TINYINT(1) DEFAULT 0,
    
    -- Resolution tracking
    resolution_description TEXT,
    resolution_steps TEXT,
    lessons_learned TEXT,
    resolved_at DATETIME,
    resolved_by INT,
    
    -- AI insights
    ai_suggested_solution TEXT,
    ai_similar_issues TEXT,
    ai_estimated_resolution_time INT,
    
    -- Timestamps
    reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    acknowledged_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
    FOREIGN KEY (report_id) REFERENCES ai_employee_reports(id) ON DELETE SET NULL,
    FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user (user_id),
    INDEX idx_status (status),
    INDEX idx_severity (severity),
    INDEX idx_task (task_id),
    INDEX idx_reported_date (reported_at)
) ENGINE=InnoDB;

-- =============================================
-- AI BOT CONVERSATIONS TABLE
-- Tracks all bot interactions with employees
-- =============================================
CREATE TABLE IF NOT EXISTS ai_bot_conversations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    session_id VARCHAR(100) NOT NULL,
    
    -- Message details
    message_type ENUM('bot_prompt', 'employee_response', 'bot_response', 'system_notification') DEFAULT 'bot_prompt',
    message_text TEXT NOT NULL,
    
    -- Context
    context_type ENUM('report_request', 'issue_inquiry', 'resolution_inquiry', 'general_check', 'task_update') DEFAULT 'general_check',
    task_id INT,
    issue_id INT,
    report_id INT,
    
    -- AI metadata
    ai_intent VARCHAR(100),
    ai_confidence DECIMAL(5, 2),
    requires_action TINYINT(1) DEFAULT 0,
    action_taken VARCHAR(200),
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
    FOREIGN KEY (issue_id) REFERENCES ai_issue_tracking(id) ON DELETE SET NULL,
    FOREIGN KEY (report_id) REFERENCES ai_employee_reports(id) ON DELETE SET NULL,
    
    INDEX idx_user (user_id),
    INDEX idx_session (session_id),
    INDEX idx_date (created_at),
    INDEX idx_context (context_type)
) ENGINE=InnoDB;

-- =============================================
-- PROJECT AUTO ASSIGNMENT CONFIG TABLE
-- Stores rules for automatic team assignment
-- =============================================
CREATE TABLE IF NOT EXISTS project_auto_assignment_config (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    
    -- Assignment rules
    auto_assign_enabled TINYINT(1) DEFAULT 1,
    assign_by_department TINYINT(1) DEFAULT 1,
    assign_by_skills TINYINT(1) DEFAULT 0,
    assign_by_availability TINYINT(1) DEFAULT 1,
    
    -- Task distribution
    tasks_per_person_min INT DEFAULT 1,
    tasks_per_person_max INT DEFAULT 5,
    distribute_evenly TINYINT(1) DEFAULT 1,
    
    -- Scheduling
    auto_schedule_tasks TINYINT(1) DEFAULT 1,
    schedule_start_date DATE,
    buffer_days INT DEFAULT 1,
    
    -- AI optimization
    ai_optimize_assignment TINYINT(1) DEFAULT 1,
    consider_past_performance TINYINT(1) DEFAULT 1,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    
    UNIQUE KEY uk_project (project_id)
) ENGINE=InnoDB;

-- =============================================
-- TASK AUTO SCHEDULE TABLE
-- Stores automatically generated task schedule
-- =============================================
CREATE TABLE IF NOT EXISTS task_auto_schedule (
    id INT PRIMARY KEY AUTO_INCREMENT,
    task_id INT NOT NULL,
    user_id INT NOT NULL,
    project_id INT NOT NULL,
    
    -- Schedule details
    scheduled_date DATE NOT NULL,
    scheduled_start_time TIME,
    scheduled_end_time TIME,
    estimated_hours DECIMAL(5, 2),
    
    -- Dependencies
    depends_on_task_id INT,
    sequence_order INT DEFAULT 0,
    
    -- Status
    status ENUM('pending', 'notified', 'started', 'completed', 'rescheduled') DEFAULT 'pending',
    
    -- AI adjustments
    auto_generated TINYINT(1) DEFAULT 1,
    ai_priority_score DECIMAL(5, 2) DEFAULT 50,
    rescheduled_count INT DEFAULT 0,
    last_rescheduled_at DATETIME,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (depends_on_task_id) REFERENCES tasks(id) ON DELETE SET NULL,
    
    INDEX idx_task (task_id),
    INDEX idx_user_date (user_id, scheduled_date),
    INDEX idx_project (project_id),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- =============================================
-- AI PRODUCTIVITY INSIGHTS TABLE
-- Stores AI-generated insights about employee performance
-- =============================================
CREATE TABLE IF NOT EXISTS ai_productivity_insights (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    insight_type ENUM('daily_summary', 'weekly_summary', 'performance_alert', 'improvement_suggestion', 'achievement') DEFAULT 'daily_summary',
    
    -- Insight content
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    metrics JSON,
    
    -- Recommendations
    recommendations TEXT,
    action_items JSON,
    
    -- Severity for alerts
    severity ENUM('info', 'warning', 'critical') DEFAULT 'info',
    
    -- Status
    is_read TINYINT(1) DEFAULT 0,
    is_dismissed TINYINT(1) DEFAULT 0,
    
    -- Date range
    period_start DATE,
    period_end DATE,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_user (user_id),
    INDEX idx_type (insight_type),
    INDEX idx_unread (is_read),
    INDEX idx_date (created_at)
) ENGINE=InnoDB;

-- =============================================
-- VIEWS FOR REPORTING
-- =============================================

-- View: Active Issues by User
CREATE OR REPLACE VIEW vw_active_issues AS
SELECT 
    i.id,
    i.user_id,
    CONCAT(u.first_name, ' ', u.last_name) as employee_name,
    u.department_id,
    d.name as department_name,
    u.role,
    i.task_id,
    t.title as task_title,
    i.project_id,
    p.name as project_name,
    i.issue_title,
    i.severity,
    i.status,
    i.time_extension_minutes,
    TIMESTAMPDIFF(HOUR, i.reported_at, NOW()) as hours_since_reported,
    i.reported_at
FROM ai_issue_tracking i
JOIN users u ON i.user_id = u.id
LEFT JOIN departments d ON u.department_id = d.id
LEFT JOIN tasks t ON i.task_id = t.id
LEFT JOIN projects p ON i.project_id = p.id
WHERE i.status IN ('reported', 'acknowledged', 'investigating')
ORDER BY 
    FIELD(i.severity, 'critical', 'high', 'medium', 'low'),
    i.reported_at DESC;

-- View: Employee Report Summary (Today)
CREATE OR REPLACE VIEW vw_today_employee_reports AS
SELECT 
    u.id as user_id,
    CONCAT(u.first_name, ' ', u.last_name) as employee_name,
    u.department_id,
    d.name as department_name,
    COUNT(r.id) as reports_count,
    MAX(r.reported_at) as last_report_at,
    SUM(CASE WHEN r.has_issue = 1 THEN 1 ELSE 0 END) as issues_count,
    AVG(r.progress_percentage) as avg_progress
FROM users u
LEFT JOIN ai_employee_reports r ON u.id = r.user_id AND DATE(r.reported_at) = CURDATE()
LEFT JOIN departments d ON u.department_id = d.id
WHERE u.status = 'active'
GROUP BY u.id, u.first_name, u.last_name, u.department_id, d.name;

-- View: Project Task Schedule Overview
CREATE OR REPLACE VIEW vw_project_schedule_overview AS
SELECT 
    p.id as project_id,
    p.name as project_name,
    ts.scheduled_date,
    COUNT(DISTINCT ts.user_id) as employees_working,
    COUNT(ts.id) as tasks_scheduled,
    SUM(CASE WHEN ts.status = 'completed' THEN 1 ELSE 0 END) as tasks_completed,
    SUM(ts.estimated_hours) as total_estimated_hours
FROM projects p
JOIN task_auto_schedule ts ON p.id = ts.project_id
WHERE ts.scheduled_date >= CURDATE()
GROUP BY p.id, p.name, ts.scheduled_date
ORDER BY ts.scheduled_date, p.name;
