-- =============================================
-- PROJECT MANAGEMENT SCHEMA
-- Enhanced Task Management System with Projects,
-- Time Tracking, and Employee Progress Monitoring
-- =============================================

USE zonixtec_hrms;

-- =============================================
-- PROJECTS TABLE
-- =============================================
CREATE TABLE projects (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    code VARCHAR(20) NOT NULL UNIQUE,
    department_id INT,
    created_by INT NOT NULL,
    project_manager_id INT,
    
    -- Project details
    status ENUM('planning', 'active', 'on_hold', 'completed', 'cancelled') DEFAULT 'planning',
    priority ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
    
    -- Timeline
    start_date DATE NOT NULL,
    end_date DATE,
    estimated_hours DECIMAL(10, 2) DEFAULT 0,
    actual_hours DECIMAL(10, 2) DEFAULT 0,
    
    -- Progress tracking
    progress_percentage DECIMAL(5, 2) DEFAULT 0,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_manager_id) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_status (status),
    INDEX idx_department (department_id),
    INDEX idx_manager (project_manager_id),
    INDEX idx_dates (start_date, end_date)
) ENGINE=InnoDB;

-- =============================================
-- PROJECT TEAM MEMBERS TABLE
-- =============================================
CREATE TABLE project_members (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    user_id INT NOT NULL,
    role ENUM('owner', 'manager', 'lead', 'member', 'viewer') DEFAULT 'member',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    removed_at DATETIME,
    is_active TINYINT(1) DEFAULT 1,
    
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    UNIQUE KEY uk_project_user (project_id, user_id),
    INDEX idx_project (project_id),
    INDEX idx_user (user_id),
    INDEX idx_active (is_active)
) ENGINE=InnoDB;

-- =============================================
-- MODIFY TASKS TABLE - Add project_id and time tracking
-- =============================================
ALTER TABLE tasks 
    ADD COLUMN project_id INT AFTER id,
    ADD COLUMN estimated_hours DECIMAL(8, 2) DEFAULT NULL AFTER due_date,
    ADD COLUMN actual_hours DECIMAL(8, 2) DEFAULT 0 AFTER estimated_hours,
    ADD COLUMN started_at DATETIME AFTER actual_hours,
    ADD COLUMN time_spent_minutes INT DEFAULT 0 AFTER started_at,
    ADD COLUMN parent_task_id INT AFTER time_spent_minutes,
    ADD FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
    ADD FOREIGN KEY (parent_task_id) REFERENCES tasks(id) ON DELETE SET NULL,
    ADD INDEX idx_project (project_id);

-- =============================================
-- TASK TIME LOGS TABLE
-- Track time spent on tasks by employees
-- =============================================
CREATE TABLE task_time_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    task_id INT NOT NULL,
    user_id INT NOT NULL,
    
    -- Time tracking
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    duration_minutes INT DEFAULT 0,
    
    -- Description of work done
    description TEXT,
    
    -- Billing info (for future use)
    is_billable TINYINT(1) DEFAULT 1,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_task (task_id),
    INDEX idx_user (user_id),
    INDEX idx_date (start_time),
    INDEX idx_task_user (task_id, user_id)
) ENGINE=InnoDB;

-- =============================================
-- EMPLOYEE PROGRESS STATS TABLE
-- Aggregated progress data for faster reporting
-- =============================================
CREATE TABLE employee_progress_stats (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    period_type ENUM('daily', 'weekly', 'monthly') NOT NULL,
    period_date DATE NOT NULL,
    
    -- Task metrics
    tasks_assigned INT DEFAULT 0,
    tasks_completed INT DEFAULT 0,
    tasks_in_progress INT DEFAULT 0,
    tasks_overdue INT DEFAULT 0,
    
    -- Time metrics
    total_time_minutes INT DEFAULT 0,
    productive_time_minutes INT DEFAULT 0,
    
    -- Efficiency metrics
    on_time_completion_rate DECIMAL(5, 2) DEFAULT 0,
    avg_completion_time_hours DECIMAL(10, 2) DEFAULT 0,
    
    -- Performance score (0-100)
    performance_score DECIMAL(5, 2) DEFAULT 0,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    UNIQUE KEY uk_user_period (user_id, period_type, period_date),
    INDEX idx_user (user_id),
    INDEX idx_period (period_type, period_date)
) ENGINE=InnoDB;

-- =============================================
-- PROJECT MILESTONES TABLE
-- =============================================
CREATE TABLE project_milestones (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    due_date DATE NOT NULL,
    completed_at DATETIME,
    status ENUM('pending', 'in_progress', 'completed', 'overdue') DEFAULT 'pending',
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    
    INDEX idx_project (project_id),
    INDEX idx_status (status),
    INDEX idx_due_date (due_date)
) ENGINE=InnoDB;

-- =============================================
-- TASK ACTIVITY LOG TABLE
-- Track all task activities for monitoring
-- =============================================
CREATE TABLE task_activity_log (
    id INT PRIMARY KEY AUTO_INCREMENT,
    task_id INT NOT NULL,
    user_id INT NOT NULL,
    action ENUM('created', 'updated', 'status_changed', 'assigned', 'commented', 'time_logged', 'completed') NOT NULL,
    old_value TEXT,
    new_value TEXT,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_task (task_id),
    INDEX idx_user (user_id),
    INDEX idx_action (action),
    INDEX idx_date (created_at)
) ENGINE=InnoDB;

-- =============================================
-- VIEW: Employee Task Summary
-- =============================================
CREATE OR REPLACE VIEW vw_employee_task_summary AS
SELECT 
    u.id as user_id,
    u.employee_id,
    CONCAT(u.first_name, ' ', u.last_name) as employee_name,
    u.department_id,
    d.name as department_name,
    u.designation,
    u.reporting_to,
    
    -- Task counts
    COUNT(t.id) as total_tasks,
    COUNT(CASE WHEN t.status = 'pending' THEN 1 END) as pending_tasks,
    COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as in_progress_tasks,
    COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks,
    COUNT(CASE WHEN t.status = 'overdue' OR (t.due_date < CURDATE() AND t.status NOT IN ('completed')) THEN 1 END) as overdue_tasks,
    
    -- Time metrics
    COALESCE(SUM(t.time_spent_minutes), 0) as total_time_spent_minutes,
    COALESCE(SUM(t.estimated_hours) * 60, 0) as total_estimated_minutes,
    
    -- Completion rate
    ROUND(
        CASE 
            WHEN COUNT(t.id) > 0 
            THEN (COUNT(CASE WHEN t.status = 'completed' THEN 1 END) * 100.0 / COUNT(t.id))
            ELSE 0 
        END, 2
    ) as completion_rate,
    
    -- Average completion time (in hours)
    ROUND(
        AVG(
            CASE 
                WHEN t.status = 'completed' AND t.completed_at IS NOT NULL AND t.created_at IS NOT NULL
                THEN TIMESTAMPDIFF(HOUR, t.created_at, t.completed_at)
                ELSE NULL 
            END
        ), 2
    ) as avg_completion_hours

FROM users u
LEFT JOIN departments d ON u.department_id = d.id
LEFT JOIN tasks t ON t.assigned_to = u.id
WHERE u.status = 'active'
GROUP BY u.id, u.employee_id, u.first_name, u.last_name, u.department_id, d.name, u.designation, u.reporting_to;

-- =============================================
-- VIEW: Project Progress Summary
-- =============================================
CREATE OR REPLACE VIEW vw_project_progress AS
SELECT 
    p.id as project_id,
    p.name as project_name,
    p.code as project_code,
    p.status,
    p.priority,
    p.start_date,
    p.end_date,
    p.estimated_hours,
    
    -- Task metrics
    COUNT(t.id) as total_tasks,
    COUNT(CASE WHEN t.status = 'completed' THEN 1 END) as completed_tasks,
    COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as in_progress_tasks,
    COUNT(CASE WHEN t.status = 'pending' THEN 1 END) as pending_tasks,
    
    -- Time metrics
    COALESCE(SUM(t.time_spent_minutes) / 60, 0) as actual_hours,
    
    -- Progress
    ROUND(
        CASE 
            WHEN COUNT(t.id) > 0 
            THEN (COUNT(CASE WHEN t.status = 'completed' THEN 1 END) * 100.0 / COUNT(t.id))
            ELSE 0 
        END, 2
    ) as progress_percentage,
    
    -- Team count
    (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id AND pm.is_active = 1) as team_count

FROM projects p
LEFT JOIN tasks t ON t.project_id = p.id
GROUP BY p.id, p.name, p.code, p.status, p.priority, p.start_date, p.end_date, p.estimated_hours;
