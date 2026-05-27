-- ============================================================
-- Payroll Performance Indexes
-- Run once on the production database.
-- All indexes use IF NOT EXISTS so the script is safe to re-run.
-- ============================================================

-- ── attendance ───────────────────────────────────────────────
-- Used by: fetchAttendanceSummary(), calculateSyntheticAbsents(), calculateLOP()
-- Covers the WHERE user_id + date BETWEEN range pattern + status/is_late COUNTs
CREATE INDEX IF NOT EXISTS idx_att_user_date
    ON attendance (user_id, date);

CREATE INDEX IF NOT EXISTS idx_att_user_date_status_late
    ON attendance (user_id, date, status, is_late);

-- ── payslips ─────────────────────────────────────────────────
-- Used by: list() LEFT JOIN, generate() DELETE, bulkGenerate() batch DELETE, bulkSend()
CREATE INDEX IF NOT EXISTS idx_payslips_user_month_year
    ON payslips (user_id, month, year);

CREATE INDEX IF NOT EXISTS idx_payslips_month_year_status
    ON payslips (month, year, status);

-- ── leave_requests ───────────────────────────────────────────
-- Used by: calculateSyntheticAbsents(), calculateLOP() — both query on user_id + date ranges
CREATE INDEX IF NOT EXISTS idx_lr_user_status_dates
    ON leave_requests (user_id, status, start_date, end_date);

CREATE INDEX IF NOT EXISTS idx_lr_user_type_status
    ON leave_requests (user_id, leave_type, status);

-- ── leave_balance ────────────────────────────────────────────
-- Used by: calculateLOP() — WHERE user_id = ? AND year = ?
CREATE INDEX IF NOT EXISTS idx_lb_user_year
    ON leave_balance (user_id, year);

-- ── user_salary ──────────────────────────────────────────────
-- Used by: fetchLatestSalaryRecord() — ORDER BY effective_from DESC LIMIT 1
CREATE INDEX IF NOT EXISTS idx_us_user_effective
    ON user_salary (user_id, effective_from DESC);

-- ── holidays ─────────────────────────────────────────────────
-- Used by: calculateSyntheticAbsents() — date BETWEEN ? AND ? AND is_active = 1
CREATE INDEX IF NOT EXISTS idx_holidays_date_active
    ON holidays (date, is_active);

-- ── half_day_requests ────────────────────────────────────────
-- Used by: calculateLOP() — WHERE user_id + outcome + status + request_date range
CREATE INDEX IF NOT EXISTS idx_hdr_user_outcome_date
    ON half_day_requests (user_id, outcome, status, request_date);

-- ── users ────────────────────────────────────────────────────
-- Used by: list() and bulkGenerate() WHERE status = 'active' AND role = 'employee'
CREATE INDEX IF NOT EXISTS idx_users_status_role_dept
    ON users (status, role, department_id);

-- ── notifications ────────────────────────────────────────────
-- Used by: createPayslipNotification() inserts; employees read by user_id
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
    ON notifications (user_id, created_at DESC);
