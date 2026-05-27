<?php

/**
 * Intern Payroll Repository
 * Handles all DB operations for intern stipend payslips.
 */
class InternPayrollRepository extends BaseRepository
{
    // -------------------------------------------------------------------------
    // List all interns with their payslip for a given month/year
    // -------------------------------------------------------------------------

    public function getInternList(int $month, int $year, ?string $status): array
    {
        $sql = "
            SELECT
                u.id, u.employee_id, u.first_name, u.last_name, u.email,
                d.name  AS department_name, u.designation,
                ip.id           AS payslip_id,
                ip.stipend_amount AS saved_stipend,
                ip.working_days, ip.present_days, ip.lop_days,
                ip.deductions, ip.net_stipend,
                ip.notes, ip.status AS payslip_status,
                ip.generated_at, ip.paid_at
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN intern_payslips ip
                   ON u.id = ip.user_id AND ip.month = ? AND ip.year = ?
            WHERE u.status = 'active' AND u.role = 'intern'
        ";
        $params = [$month, $year];

        if ($status && $status !== 'all') {
            if ($status === 'pending') {
                $sql .= " AND (ip.status IS NULL OR ip.status = 'generated')";
            } elseif ($status === 'paid') {
                $sql .= " AND ip.status = 'paid'";
            }
        }

        $sql .= ' ORDER BY u.first_name, u.last_name';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Find helpers
    // -------------------------------------------------------------------------

    public function findById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM intern_payslips WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findWithEmployee(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT ip.*, u.first_name, u.last_name, u.email, u.employee_id,
                   d.name AS department_name, u.designation
            FROM intern_payslips ip
            JOIN users u ON ip.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE ip.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findByUserAndMonth(int $userId, int $month, int $year): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM intern_payslips WHERE user_id = ? AND month = ? AND year = ?');
        $stmt->execute([$userId, $month, $year]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Write operations
    // -------------------------------------------------------------------------

    public function insert(
        int $userId, int $generatedBy, int $month, int $year,
        float $stipendAmount, int $workingDays, int $presentDays,
        int $lopDays, float $deductions, float $netStipend, string $notes
    ): int {
        $stmt = $this->pdo->prepare('
            INSERT INTO intern_payslips
                (user_id, generated_by, month, year, stipend_amount, working_days,
                 present_days, lop_days, deductions, net_stipend, notes, status, generated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'generated\', NOW())
        ');
        $stmt->execute([$userId, $generatedBy, $month, $year, $stipendAmount, $workingDays, $presentDays, $lopDays, $deductions, $netStipend, $notes]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, float $stipendAmount, int $workingDays, int $presentDays, int $lopDays, float $deductions, float $netStipend, string $notes): void
    {
        $stmt = $this->pdo->prepare('
            UPDATE intern_payslips
            SET stipend_amount = ?, working_days = ?, present_days = ?, lop_days = ?,
                deductions = ?, net_stipend = ?, notes = ?
            WHERE id = ?
        ');
        $stmt->execute([$stipendAmount, $workingDays, $presentDays, $lopDays, $deductions, $netStipend, $notes, $id]);
    }

    public function deleteByUserAndMonth(int $userId, int $month, int $year): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM intern_payslips WHERE user_id = ? AND month = ? AND year = ?');
        $stmt->execute([$userId, $month, $year]);
    }

    public function markAsPaid(int $id): void
    {
        $stmt = $this->pdo->prepare("UPDATE intern_payslips SET status = 'paid', paid_at = NOW() WHERE id = ?");
        $stmt->execute([$id]);
    }

    // -------------------------------------------------------------------------
    // Attendance
    // -------------------------------------------------------------------------

    public function getAttendanceSummary(int $userId, int $month, int $year): array
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) AS total_days,
                SUM(status = 'present') AS present_days,
                SUM(status = 'absent')  AS absent_days,
                SUM(status = 'half_day') AS half_days,
                SUM(status = 'on_leave' OR status = 'leave') AS leave_days
            FROM attendance
            WHERE user_id = ? AND MONTH(date) = ? AND YEAR(date) = ?
        ");
        $stmt->execute([$userId, $month, $year]);
        return $stmt->fetch() ?: ['total_days' => 0, 'present_days' => 0, 'absent_days' => 0, 'half_days' => 0, 'leave_days' => 0];
    }

    public function findInternUser(int $userId): array|false
    {
        $stmt = $this->pdo->prepare("SELECT * FROM users WHERE id = ? AND role = 'intern' AND status = 'active'");
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }
}
