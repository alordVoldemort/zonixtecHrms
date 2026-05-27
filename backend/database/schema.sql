-- =============================================
-- ZONIXTEC HRMS Database Schema
-- Database: zonixtec_hrms
-- =============================================

-- Create database
CREATE DATABASE IF NOT EXISTS zonixtec_hrms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE zonixtec_hrms;

-- =============================================
-- DEPARTMENTS TABLE
-- =============================================
CREATE TABLE departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    head_id INT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code)
) ENGINE=InnoDB;

-- =============================================
-- USERS TABLE
-- =============================================
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone VARCHAR(15),
    date_of_birth DATE,
    gender ENUM('male', 'female', 'other'),
    address TEXT,
    
    -- Work details
    role ENUM('intern', 'employee', 'team_lead', 'manager', 'hr_admin', 'vp', 'super_admin') DEFAULT 'employee',
    department_id INT,
    designation VARCHAR(100),
    reporting_to INT,
    joining_date DATE,
    
    -- Emergency contact
    emergency_contact VARCHAR(15),
    emergency_contact_name VARCHAR(100),
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'),
    
    -- Profile
    profile_photo VARCHAR(255),
    
    -- Auth
    otp VARCHAR(10),
    otp_expires_at DATETIME,
    reset_token VARCHAR(100),
    reset_token_expires_at DATETIME,
    
    -- Status
    status ENUM('active', 'inactive', 'on_leave', 'terminated') DEFAULT 'active',
    last_login_at DATETIME,
    
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (reporting_to) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_email (email),
    INDEX idx_employee_id (employee_id),
    INDEX idx_department (department_id),
    INDEX idx_role (role),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- Add foreign key for department head after users table is created
ALTER TABLE departments ADD CONSTRAINT fk_dept_head FOREIGN KEY (head_id) REFERENCES users(id) ON DELETE SET NULL;

-- =============================================
-- USER DEVICES TABLE
-- =============================================
CREATE TABLE user_devices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    fingerprint VARCHAR(255) NOT NULL,
    device_name VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_used_at DATETIME,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_user_device (user_id, fingerprint),
    INDEX idx_active (is_active)
) ENGINE=InnoDB;

-- =============================================
-- USER SALARY TABLE
-- =============================================
CREATE TABLE user_salary (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    basic_salary DECIMAL(12, 2) NOT NULL,
    hra DECIMAL(12, 2) DEFAULT 0,
    special_allowance DECIMAL(12, 2) DEFAULT 0,
    other_allowance DECIMAL(12, 2) DEFAULT 0,
    effective_from DATE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by INT,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user_salary (user_id, effective_from)
) ENGINE=InnoDB;

-- =============================================
-- ATTENDANCE TABLE
-- =============================================
CREATE TABLE attendance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    punch_in TIME,
    punch_out TIME,
    working_hours DECIMAL(5, 2),
    status ENUM('present', 'absent', 'half_day', 'on_leave', 'holiday', 'weekend') DEFAULT 'absent',
    is_regularized TINYINT(1) DEFAULT 0,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    UNIQUE KEY uk_user_date (user_id, date),
    INDEX idx_date (date),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- =============================================
-- ATTENDANCE REGULARIZATION TABLE
-- =============================================
CREATE TABLE attendance_regularization (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    requested_punch_in TIME NOT NULL,
    requested_punch_out TIME NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    approved_by INT,
    approved_at DATETIME,
    rejection_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user_date (user_id, date),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- =============================================
-- LEAVE BALANCE TABLE
-- =============================================
CREATE TABLE leave_balance (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    year INT NOT NULL,
    casual_total DECIMAL(5, 1) DEFAULT 0,
    casual_used DECIMAL(5, 1) DEFAULT 0,
    sick_total DECIMAL(5, 1) DEFAULT 0,
    sick_used DECIMAL(5, 1) DEFAULT 0,
    earned_total DECIMAL(5, 1) DEFAULT 0,
    earned_used DECIMAL(5, 1) DEFAULT 0,
    unpaid_used DECIMAL(5, 1) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    UNIQUE KEY uk_user_year (user_id, year)
) ENGINE=InnoDB;

-- =============================================
-- LEAVE REQUESTS TABLE
-- =============================================
CREATE TABLE leave_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    leave_type ENUM('casual', 'sick', 'earned', 'unpaid') NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days DECIMAL(5, 1) NOT NULL,
    is_half_day TINYINT(1) DEFAULT 0,
    reason TEXT NOT NULL,
    status ENUM('pending', 'approved', 'rejected', 'cancelled') DEFAULT 'pending',
    approved_by INT,
    approved_at DATETIME,
    rejection_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user (user_id),
    INDEX idx_dates (start_date, end_date),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- =============================================
-- HOLIDAYS TABLE
-- =============================================
CREATE TABLE holidays (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    date DATE NOT NULL UNIQUE,
    type ENUM('national', 'regional', 'company', 'optional') DEFAULT 'company',
    description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_date (date),
    INDEX idx_year (date)
) ENGINE=InnoDB;

-- =============================================
-- TASKS TABLE
-- =============================================
CREATE TABLE tasks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    assigned_to INT NOT NULL,
    created_by INT NOT NULL,
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('pending', 'in_progress', 'completed', 'overdue') DEFAULT 'pending',
    due_date DATE,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_assigned (assigned_to),
    INDEX idx_created (created_by),
    INDEX idx_status (status),
    INDEX idx_due_date (due_date)
) ENGINE=InnoDB;

-- =============================================
-- TASK COMMENTS TABLE
-- =============================================
CREATE TABLE task_comments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    task_id INT NOT NULL,
    user_id INT NOT NULL,
    comment TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_task (task_id)
) ENGINE=InnoDB;

-- =============================================
-- PAYSLIPS TABLE
-- =============================================
CREATE TABLE payslips (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    month TINYINT NOT NULL,
    year SMALLINT NOT NULL,
    
    -- Working info
    working_days INT DEFAULT 0,
    present_days DECIMAL(5, 1) DEFAULT 0,
    leave_days DECIMAL(5, 1) DEFAULT 0,
    
    -- Earnings
    basic_salary DECIMAL(12, 2) DEFAULT 0,
    hra DECIMAL(12, 2) DEFAULT 0,
    special_allowance DECIMAL(12, 2) DEFAULT 0,
    other_allowance DECIMAL(12, 2) DEFAULT 0,
    gross_salary DECIMAL(12, 2) DEFAULT 0,
    
    -- Deductions
    pf_deduction DECIMAL(12, 2) DEFAULT 0,
    esi_deduction DECIMAL(12, 2) DEFAULT 0,
    tax_deduction DECIMAL(12, 2) DEFAULT 0,
    other_deduction DECIMAL(12, 2) DEFAULT 0,
    total_deduction DECIMAL(12, 2) DEFAULT 0,
    
    -- Net
    net_salary DECIMAL(12, 2) DEFAULT 0,
    
    status ENUM('draft', 'generated', 'paid') DEFAULT 'draft',
    generated_by INT,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    paid_at DATETIME,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL,
    
    UNIQUE KEY uk_user_month_year (user_id, month, year),
    INDEX idx_period (month, year)
) ENGINE=InnoDB;

-- =============================================
-- DOCUMENTS TABLE
-- =============================================
CREATE TABLE documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,  -- NULL for company-wide policies/docs, employee_id for personal/employee docs
    document_type ENUM(
        'offer_letter', 'appointment_letter', 'increment_letter', 
        'experience_letter', 'relieving_letter', 'salary_slip',
        'tax_document', 'id_proof', 'address_proof', 'education_certificate', 'other'
    ) NOT NULL,
    name VARCHAR(200) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_size INT,
    mime_type VARCHAR(100),
    uploaded_by INT,
    is_policy TINYINT(1) DEFAULT 0 NOT NULL COMMENT '0 = company document, 1 = policy',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user (user_id),
    INDEX idx_type (document_type),
    INDEX idx_is_policy (is_policy),
    INDEX idx_documents_user_policy (user_id, is_policy)
) ENGINE=InnoDB;

-- =============================================
-- DOCUMENT READS TABLE
-- =============================================
CREATE TABLE document_reads (
    id INT PRIMARY KEY AUTO_INCREMENT,
    document_id INT NOT NULL,
    user_id INT NOT NULL,
    read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_document_user (document_id, user_id),
    
    INDEX idx_document (document_id),
    INDEX idx_user (user_id),
    INDEX idx_read_at (read_at)
) ENGINE=InnoDB;

-- =============================================
-- TICKETS TABLE
-- =============================================
CREATE TABLE tickets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_number VARCHAR(20) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    category ENUM('it_support', 'hr_query', 'payroll', 'leave', 'general', 'other') NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('open', 'in_progress', 'resolved', 'closed') DEFAULT 'open',
    assigned_to INT,
    closed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user (user_id),
    INDEX idx_status (status),
    INDEX idx_priority (priority)
) ENGINE=InnoDB;

-- =============================================
-- TICKET REPLIES TABLE
-- =============================================
CREATE TABLE ticket_replies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_id INT NOT NULL,
    user_id INT NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_ticket (ticket_id)
) ENGINE=InnoDB;

-- =============================================
-- NOTIFICATIONS TABLE
-- =============================================
CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT,
    reference_type VARCHAR(50),
    reference_id INT,
    is_read TINYINT(1) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    INDEX idx_user_read (user_id, is_read),
    INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- =============================================
-- SETTINGS TABLE
-- =============================================
CREATE TABLE settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category VARCHAR(50) NOT NULL,
    `key` VARCHAR(100) NOT NULL UNIQUE,
    value TEXT,
    type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    description TEXT,
    updated_by INT,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_category (category)
) ENGINE=InnoDB;

-- =============================================
-- AUDIT LOGS TABLE
-- =============================================
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    action VARCHAR(100) NOT NULL,
    target_type VARCHAR(50),
    target_id INT,
    old_data JSON,
    new_data JSON,
    performed_by INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_action (action),
    INDEX idx_target (target_type, target_id),
    INDEX idx_performer (performed_by),
    INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- =============================================
-- INSERT DEFAULT DATA
-- =============================================

-- Default departments
INSERT INTO departments (name, code, description) VALUES
('Human Resources', 'HR', 'Human Resources Department'),
('Engineering', 'ENG', 'Software Engineering Team'),
('Sales', 'SALES', 'Sales and Business Development'),
('Marketing', 'MKT', 'Marketing and Communications'),
('Finance', 'FIN', 'Finance and Accounting'),
('Operations', 'OPS', 'Operations and Administration');

-- Default Super Admin (password: Admin@123)
-- To generate new hash: php -r "echo password_hash('Admin@123', PASSWORD_BCRYPT);"
INSERT INTO users (employee_id, email, password, first_name, last_name, role, designation, joining_date, status) VALUES
('EMP001', 'admin@zonixtec.com', '$2y$10$tvkRhOuZUWH7uYbSwPyP8eXQKC9gAlM3GmqDYg9tIGfF9dP3EM0.2', 'Super', 'Admin', 'super_admin', 'System Administrator', CURDATE(), 'active');

-- Default settings
INSERT INTO settings (category, `key`, value, type, description) VALUES
('general', 'company_name', 'Zonixtec', 'string', 'Company name'),
('general', 'timezone', 'Asia/Kolkata', 'string', 'Default timezone'),
('attendance', 'full_day_cutoff', '10:15:00', 'string', 'Punch-in cutoff for full day'),
('attendance', 'half_day_cutoff', '11:30:00', 'string', 'Punch-in cutoff for half day'),
('attendance', 'min_working_hours', '8', 'number', 'Minimum working hours'),
('leave', 'casual_monthly', '1.5', 'number', 'Monthly casual leave entitlement'),
('leave', 'sick_monthly', '1', 'number', 'Monthly sick leave entitlement'),
('leave', 'earned_monthly', '1', 'number', 'Monthly earned leave entitlement'),
('payroll', 'pf_percentage', '12', 'number', 'PF deduction percentage'),
('payroll', 'esi_percentage', '1.75', 'number', 'ESI deduction percentage');

-- Sample holidays for current year
INSERT INTO holidays (name, date, type, description, is_active, created_by) VALUES
('New Year', CONCAT(YEAR(CURDATE()), '-01-01'), 'national', 'New Year Day', 1, 1),
('Republic Day', CONCAT(YEAR(CURDATE()), '-01-26'), 'national', 'Republic Day of India', 1, 1),
('Holi', CONCAT(YEAR(CURDATE()), '-03-14'), 'national', 'Festival of Colors', 1, 1),
('Good Friday', CONCAT(YEAR(CURDATE()), '-03-29'), 'national', 'Good Friday', 1, 1),
('Independence Day', CONCAT(YEAR(CURDATE()), '-08-15'), 'national', 'Independence Day of India', 1, 1),
('Gandhi Jayanti', CONCAT(YEAR(CURDATE()), '-10-02'), 'national', 'Gandhi Jayanti', 1, 1),
('Diwali', CONCAT(YEAR(CURDATE()), '-11-01'), 'national', 'Festival of Lights', 1, 1),
('Christmas', CONCAT(YEAR(CURDATE()), '-12-25'), 'national', 'Christmas Day', 1, 1);
