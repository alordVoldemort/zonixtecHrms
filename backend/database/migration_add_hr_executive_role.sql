-- =============================================
-- Migration: Add HR Executive role + Recruitment tables
-- Date: 2026-03-12
-- Description: 
--   1) Adds 'hr_executive' to the role ENUM
--   2) Creates candidates table for recruitment tracking
--   3) Creates candidate_documents table
-- =============================================

-- 1) Extend the role ENUM
ALTER TABLE users 
MODIFY COLUMN role ENUM('intern','employee','team_lead','manager','hr_admin','hr_executive','vp','super_admin') DEFAULT 'employee';

-- 2) Candidates (recruitment pipeline)
CREATE TABLE IF NOT EXISTS candidates (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    current_location VARCHAR(200),
    position VARCHAR(150) NOT NULL,
    department_id INT DEFAULT NULL,
    years_of_experience DECIMAL(4,1) DEFAULT 0,
    current_ctc VARCHAR(50),
    expected_ctc VARCHAR(50),
    notice_period VARCHAR(50),
    source VARCHAR(100) COMMENT 'LinkedIn, Naukri, Referral, etc.',
    resume_path VARCHAR(500),

    -- Interview stages
    l1_status ENUM('pending','selected','rejected','on_hold') DEFAULT 'pending',
    l1_date DATE DEFAULT NULL,
    l1_interviewer VARCHAR(150),
    l1_remarks TEXT,

    l2_status ENUM('pending','selected','rejected','on_hold','na') DEFAULT 'pending',
    l2_date DATE DEFAULT NULL,
    l2_interviewer VARCHAR(150),
    l2_remarks TEXT,

    l3_status ENUM('pending','selected','rejected','on_hold','na') DEFAULT 'pending',
    l3_date DATE DEFAULT NULL,
    l3_interviewer VARCHAR(150),
    l3_remarks TEXT,

    -- Overall
    overall_status ENUM('new','in_progress','selected','rejected','offer_sent','joined','withdrawn') DEFAULT 'new',
    offered_ctc VARCHAR(50),
    joining_date DATE DEFAULT NULL,
    joined TINYINT(1) DEFAULT 0,

    added_by INT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (added_by) REFERENCES users(id) ON DELETE SET NULL,

    INDEX idx_overall_status (overall_status),
    INDEX idx_position (position),
    INDEX idx_email (email)
) ENGINE=InnoDB;

-- 3) Candidate documents (certificates, ID proofs, etc.)
CREATE TABLE IF NOT EXISTS candidate_documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    candidate_id INT NOT NULL,
    doc_type ENUM('resume','id_proof','education','experience','offer_letter','other') DEFAULT 'other',
    doc_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    uploaded_by INT DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,

    INDEX idx_candidate (candidate_id)
) ENGINE=InnoDB;
