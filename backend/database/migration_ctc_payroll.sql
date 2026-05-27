-- =============================================
-- Migration: CTC-based Payroll Auto-calculation
-- Date: 2026-02-27
-- =============================================

-- 1. Add annual_ctc to user_salary (HR sets CTC; system derives all components)
ALTER TABLE user_salary
    ADD COLUMN IF NOT EXISTS annual_ctc DECIMAL(12, 2) DEFAULT 0 AFTER other_allowance;

-- 2. Add new allowance columns to payslips
ALTER TABLE payslips
    ADD COLUMN IF NOT EXISTS annual_ctc          DECIMAL(12, 2) DEFAULT 0  AFTER year,
    ADD COLUMN IF NOT EXISTS telephonic_allowance DECIMAL(12, 2) DEFAULT 0  AFTER hra,
    ADD COLUMN IF NOT EXISTS medical_allowance    DECIMAL(12, 2) DEFAULT 0  AFTER telephonic_allowance,
    ADD COLUMN IF NOT EXISTS conveyance_allowance DECIMAL(12, 2) DEFAULT 0  AFTER medical_allowance,
    ADD COLUMN IF NOT EXISTS per_day_salary       DECIMAL(10, 4) DEFAULT 0  AFTER gross_salary,
    ADD COLUMN IF NOT EXISTS casual_leaves_used   DECIMAL(5, 1)  DEFAULT 0  AFTER leave_days,
    ADD COLUMN IF NOT EXISTS lop_days             DECIMAL(5, 1)  DEFAULT 0  AFTER casual_leaves_used,
    ADD COLUMN IF NOT EXISTS leave_deduction      DECIMAL(12, 2) DEFAULT 0  AFTER other_deduction;
