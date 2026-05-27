<?php

/**
 * Payroll Repository
 *
 * All SQL queries for payslips, salary records, attendance,
 * leave balances, and related payroll data.
 */
class PayrollRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // Payroll list overview (HR)
    // -------------------------------------------------------------------------

    /**
     * Returns all active employees with their latest salary and payslip row
     * for the given month/year.
     */
    public function getPayrollList(int $month, int $year, ?int $department, ?string $status): array
    {
        $sql = "
            SELECT
                u.id, u.employee_id, u.first_name, u.last_name, u.email,
                d.name as department_name, u.designation,
                COALESCE(p.basic_salary, us.basic_salary)              AS basic_salary,
                COALESCE(p.hra, us.hra)                                AS hra,
                COALESCE(p.telephonic_allowance, 0)                    AS telephonic_allowance,
                COALESCE(p.medical_allowance, 0)                       AS medical_allowance,
                COALESCE(p.conveyance_allowance, 0)                    AS conveyance_allowance,
                COALESCE(p.special_allowance, us.special_allowance, 0) AS special_allowance,
                COALESCE(p.annual_ctc, us.annual_ctc, 0)               AS annual_ctc,
                p.id as payslip_id, p.gross_salary, p.net_salary, p.status as payslip_status,
                p.per_day_salary,
                p.pf_deduction,
                COALESCE(p.esi_deduction, 0)                           AS employer_pf,
                p.tax_deduction                                        AS professional_tax,
                COALESCE(p.leave_deduction, p.other_deduction, 0)      AS leave_deduction,
                p.working_days, p.present_days,
                p.leave_days, p.casual_leaves_used,
                p.lop_days,
                p.generated_at, p.paid_at as sent_at
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN (
                SELECT us1.* FROM user_salary us1
                INNER JOIN (
                    SELECT user_id, MAX(effective_from) as max_effective
                    FROM user_salary
                    GROUP BY user_id
                ) us2 ON us1.user_id = us2.user_id AND us1.effective_from = us2.max_effective
            ) us ON u.id = us.user_id
            LEFT JOIN payslips p ON u.id = p.user_id AND p.month = ? AND p.year = ?
            WHERE u.status = 'active' AND u.role != 'super_admin' AND u.role != 'intern'
        ";
        $params = [$month, $year];

        if ($department) {
            $sql .= ' AND u.department_id = ?';
            $params[] = $department;
        }

        if ($status && $status !== 'all') {
            if ($status === 'pending') {
                $sql .= " AND (p.status IS NULL OR p.status = 'draft')";
            } elseif ($status === 'sent') {
                $sql .= " AND p.status = 'paid'";
            } else {
                $sql .= ' AND p.status = ?';
                $params[] = $status;
            }
        }

        $sql .= ' ORDER BY u.first_name, u.last_name';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Find payslips
    // -------------------------------------------------------------------------

    public function findPayslipByUserAndMonth(int $userId, int $month, int $year): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM payslips WHERE user_id = ? AND month = ? AND year = ?');
        $stmt->execute([$userId, $month, $year]);
        return $stmt->fetch();
    }

    public function findPayslipById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM payslips WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findPayslipByIdAndUser(int $id, int $userId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM payslips WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        return $stmt->fetch();
    }

    /**
     * Fetch payslip with joined employee + department info in one query.
     */
    public function findPayslipWithEmployee(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT p.*, u.first_name, u.last_name, u.email, u.employee_id,
                   d.name as department_name, u.designation,
                   u.date_of_joining, u.uan, u.bank_name, u.bank_account
            FROM payslips p
            JOIN users u ON p.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE p.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findPayslipsByMonthYearAndStatus(int $month, int $year, string $status): array
    {
        $stmt = $this->pdo->prepare('
            SELECT p.*, u.first_name, u.last_name, u.email, u.employee_id,
                   d.name as department_name, u.designation
            FROM payslips p
            JOIN users u ON p.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE p.month = ? AND p.year = ? AND p.status = ?
        ');
        $stmt->execute([$month, $year, $status]);
        return $stmt->fetchAll();
    }

    public function getPayslipHistory(int $userId, int $year): array
    {
        $stmt = $this->pdo->prepare('
            SELECT id, month, year,
                   annual_ctc, basic_salary, hra,
                   telephonic_allowance, medical_allowance, conveyance_allowance,
                   special_allowance, gross_salary,
                   per_day_salary, pf_deduction, tax_deduction,
                   leave_deduction, other_deduction, total_deduction,
                   net_salary, working_days, present_days, leave_days,
                   casual_leaves_used, lop_days,
                   status, generated_at
            FROM payslips
            WHERE user_id = ? AND year = ?
            ORDER BY month DESC
        ');
        $stmt->execute([$userId, $year]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Employee queries
    // -------------------------------------------------------------------------

    public function findEmployeeWithDepartment(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT u.*, d.name as department_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    /**
     * All active non-super_admin employees, optionally filtered by department.
     * Used by bulkGenerate.
     */
    public function findActiveEmployees(?int $departmentId): array
    {
        $sql    = 'SELECT u.*, d.name as department_name FROM users u LEFT JOIN departments d ON u.department_id = d.id WHERE u.status = "active" AND u.role = "employee"';
        $params = [];

        if ($departmentId !== null) {
            $sql .= ' AND u.department_id = ?';
            $params[] = $departmentId;
        }

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Insert / update / delete payslips
    // -------------------------------------------------------------------------

    public function deletePayslip(int $userId, int $month, int $year): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM payslips WHERE user_id = ? AND month = ? AND year = ?');
        $stmt->execute([$userId, $month, $year]);
    }

    public function deleteBulkPayslips(array $userIds, int $month, int $year): void
    {
        $placeholders = implode(',', array_fill(0, count($userIds), '?'));
        $stmt = $this->pdo->prepare("DELETE FROM payslips WHERE month = ? AND year = ? AND user_id IN ($placeholders)");
        $stmt->execute(array_merge([$month, $year], $userIds));
    }

    public function insertPayslip(int $userId, int $generatedBy, int $month, int $year, array $d): int
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO payslips
            (user_id, month, year, annual_ctc, working_days, present_days, leave_days,
             casual_leaves_used, lop_days,
             basic_salary, hra, telephonic_allowance, medical_allowance,
             conveyance_allowance, special_allowance, other_allowance,
             gross_salary, per_day_salary,
             pf_deduction, esi_deduction, tax_deduction,
             other_deduction, leave_deduction, total_deduction,
             net_salary, status, generated_by, generated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                    "' . PAYSLIP_STATUS_GENERATED . '", ?, NOW())
        ');
        $stmt->execute([
            $userId, $month, $year,
            $d['annual_ctc'],
            $d['working_days'],
            $d['present_days'],
            $d['leave_days'],
            $d['casual_leaves'],
            $d['lop_days'],
            $d['earnings']['basic'],
            $d['earnings']['hra'],
            $d['earnings']['telephonic'],
            $d['earnings']['medical'],
            $d['earnings']['conveyance'],
            $d['earnings']['special'],
            0,                                 // other_allowance — legacy column
            $d['earnings']['gross'],
            $d['per_day_salary'],
            $d['deductions']['employee_pf'],
            0,                                 // esi_deduction
            $d['deductions']['professional_tax'],
            $d['deductions']['leave_deduction'], // other_deduction alias
            $d['deductions']['leave_deduction'],
            $d['deductions']['total'],
            $d['net_salary'],
            $generatedBy,
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    /**
     * Update payslip fields that have already been mapped to DB column names.
     * $fields is an associative array of [ db_column => value ].
     */
    public function updatePayslip(int $id, array $fields): void
    {
        $sets   = array_map(fn($col) => "$col = ?", array_keys($fields));
        $sets[] = 'updated_at = NOW()';
        $params = array_values($fields);
        $params[] = $id;

        $stmt = $this->pdo->prepare('UPDATE payslips SET ' . implode(', ', $sets) . ' WHERE id = ?');
        $stmt->execute($params);
    }

    public function markPayslipAsPaid(int $id): void
    {
        $stmt = $this->pdo->prepare('UPDATE payslips SET status = "' . PAYSLIP_STATUS_PAID . '", paid_at = NOW() WHERE id = ?');
        $stmt->execute([$id]);
    }

    /**
     * Mark multiple payslips as paid in a single UPDATE.
     * Used by bulkSend to avoid N individual UPDATEs.
     */
    public function markPayslipsBatchPaid(array $ids): void
    {
        if (empty($ids)) return;
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $this->pdo->prepare(
            'UPDATE payslips SET status = "' . PAYSLIP_STATUS_PAID . '", paid_at = NOW() WHERE id IN (' . $placeholders . ')'
        )->execute($ids);
    }

    // -------------------------------------------------------------------------
    // Notifications
    // -------------------------------------------------------------------------

    public function createPayslipNotification(int $userId, int $payslipId, string $monthName, float $netSalary): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id, created_at)
            VALUES (?, ?, ?, "payslip", "payslip", ?, NOW())
        ');
        $stmt->execute([
            $userId,
            "Payslip for $monthName",
            "Your payslip for $monthName has been sent to your email. Net Salary: ₹" . number_format($netSalary, 0),
            $payslipId,
        ]);
    }

    /**
     * Insert multiple payslip notifications in a single batch INSERT.
     * Each item: ['user_id', 'payslip_id', 'title', 'message']
     */
    public function createPayslipNotificationsBatch(array $rows): void
    {
        if (empty($rows)) return;
        $placeholders = implode(',', array_fill(0, count($rows), '(?, ?, ?, "payslip", "payslip", ?, NOW())'));
        $params = [];
        foreach ($rows as $r) {
            $params[] = $r['user_id'];
            $params[] = $r['title'];
            $params[] = $r['message'];
            $params[] = $r['payslip_id'];
        }
        $this->pdo->prepare(
            'INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id, created_at) VALUES ' . $placeholders
        )->execute($params);
    }

    // -------------------------------------------------------------------------
    // Salary
    // -------------------------------------------------------------------------

    public function getLatestSalaryRecord(int $userId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM user_salary WHERE user_id = ? ORDER BY effective_from DESC LIMIT 1');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public function updateSalaryRecord(int $salaryId, float $annualCtc, float $basic, float $hra, float $special, float $other): void
    {
        $stmt = $this->pdo->prepare('
            UPDATE user_salary
            SET annual_ctc = ?, basic_salary = ?, hra = ?, special_allowance = ?, other_allowance = ?, effective_from = ?
            WHERE id = ?
        ');
        $stmt->execute([$annualCtc, $basic, $hra, $special, $other, date('Y-m-d'), $salaryId]);
    }

    public function createSalaryRecord(int $userId, float $annualCtc, float $basic, float $hra, float $special, float $other): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO user_salary (user_id, annual_ctc, basic_salary, hra, special_allowance, other_allowance, effective_from, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
        ');
        $stmt->execute([$userId, $annualCtc, $basic, $hra, $special, $other, date('Y-m-d')]);
    }

    // -------------------------------------------------------------------------
    // Attendance queries
    // -------------------------------------------------------------------------

    public function getAttendanceSummary(int $userId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT
                COUNT(CASE WHEN status = "' . ATT_PRESENT  . '"  THEN 1 END) AS present,
                COUNT(CASE WHEN status = "' . ATT_HALF_DAY . '" THEN 1 END) AS half_days,
                COUNT(CASE WHEN status = "' . ATT_WFH      . '"  THEN 1 END) AS wfh,
                COUNT(CASE WHEN status = "' . ATT_ABSENT   . '"  THEN 1 END) AS absent_count,
                SUM(CASE WHEN is_late = 1 THEN 1 ELSE 0 END)                 AS late_marks,
                COUNT(a.id)                                                   AS total_records
            FROM attendance a
            WHERE user_id = ? AND date BETWEEN ? AND ?
        ');
        $stmt->execute([$userId, $start, $end]);
        return $stmt->fetch() ?: [];
    }

    public function getHolidays(string $start, string $cutoff): array
    {
        $stmt = $this->pdo->prepare('SELECT date FROM holidays WHERE date BETWEEN ? AND ? AND is_active = 1');
        $stmt->execute([$start, $cutoff]);
        $set = [];
        foreach ($stmt->fetchAll() as $h) {
            $set[$h['date']] = true;
        }
        return $set;
    }

    public function countAttendanceRecords(int $userId, string $start, string $cutoff): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM attendance WHERE user_id = ? AND date BETWEEN ? AND ?');
        $stmt->execute([$userId, $start, $cutoff]);
        return (int) $stmt->fetchColumn();
    }

    public function getApprovedLeaves(int $userId, string $start, string $cutoff): array
    {
        $stmt = $this->pdo->prepare('
            SELECT start_date, end_date FROM leave_requests
            WHERE user_id = ? AND status = "approved" AND start_date <= ? AND end_date >= ?
        ');
        $stmt->execute([$userId, $cutoff, $start]);
        return $stmt->fetchAll();
    }

    public function countLeaveRecordsInAttendance(int $userId, string $start, string $cutoff): int
    {
        $stmt = $this->pdo->prepare('
            SELECT COUNT(*) FROM attendance
            WHERE user_id = ? AND status IN ("' . ATT_ON_LEAVE . '","' . ATT_LEAVE . '") AND date BETWEEN ? AND ?
        ');
        $stmt->execute([$userId, $start, $cutoff]);
        return (int) $stmt->fetchColumn();
    }

    public function countAbsentsNotCoveredByLeave(int $userId, string $start, string $end): int
    {
        $stmt = $this->pdo->prepare('
            SELECT COUNT(DISTINCT a.date)
            FROM attendance a
            INNER JOIN leave_requests lr
                ON lr.user_id = a.user_id
               AND a.date BETWEEN lr.start_date AND lr.end_date
               AND lr.status = "approved"
            WHERE a.user_id = ? AND a.status = "' . ATT_ABSENT . '"
              AND a.date BETWEEN ? AND ?
        ');
        $stmt->execute([$userId, $start, $end]);
        return (int) $stmt->fetchColumn();
    }

    public function getApprovedLeavesByType(int $userId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT leave_type, COALESCE(SUM(days), 0) AS total_days
            FROM leave_requests
            WHERE user_id = ? AND status = "approved"
              AND start_date <= ? AND end_date >= ?
            GROUP BY leave_type
        ');
        $stmt->execute([$userId, $end, $start]);
        return $stmt->fetchAll();
    }

    public function getLeaveBalance(int $userId, int $year): array|false
    {
        $stmt = $this->pdo->prepare('SELECT casual_total, casual_used, sick_total, sick_used FROM leave_balance WHERE user_id = ? AND year = ?');
        $stmt->execute([$userId, $year]);
        return $stmt->fetch();
    }

    public function countHalfDaysCoveredByLeave(int $userId, string $start, string $end): int
    {
        $stmt = $this->pdo->prepare('
            SELECT COUNT(DISTINCT a.date)
            FROM attendance a
            INNER JOIN leave_requests lr
                ON lr.user_id = a.user_id
               AND a.date BETWEEN lr.start_date AND lr.end_date
               AND lr.status = "approved"
            WHERE a.user_id = ? AND a.status = "' . ATT_HALF_DAY . '"
              AND a.date BETWEEN ? AND ?
        ');
        $stmt->execute([$userId, $start, $end]);
        return (int) $stmt->fetchColumn();
    }

    public function countHalfDayLopRequests(int $userId, string $start, string $end): int
    {
        try {
            $stmt = $this->pdo->prepare('
                SELECT COUNT(*) FROM half_day_requests
                WHERE user_id = ? AND outcome = "lop" AND status = "approved"
                  AND request_date BETWEEN ? AND ?
            ');
            $stmt->execute([$userId, $start, $end]);
            return (int) $stmt->fetchColumn();
        } catch (\Exception $e) {
            // Table may not exist on older setups
            return 0;
        }
    }
}
