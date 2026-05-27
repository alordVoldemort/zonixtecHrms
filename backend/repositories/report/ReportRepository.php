<?php

class ReportRepository extends BaseRepository
{

    public function getAttendanceAggregate(string $startDate, string $endDate, ?string $departmentId): array
    {
        $deptWhere = $departmentId ? 'AND u.department_id = ?' : '';
        $params    = [$startDate, $endDate];
        if ($departmentId) $params[] = $departmentId;

        $stmt = $this->pdo->prepare("
            SELECT COUNT(CASE WHEN a.status = 'present'  THEN 1 END) AS total_present,
                   COUNT(CASE WHEN a.status = 'absent'   THEN 1 END) AS total_absent,
                   COUNT(CASE WHEN a.status = 'half_day' THEN 1 END) AS total_half_days
            FROM attendance a
            JOIN users u ON a.user_id = u.id
            WHERE a.date BETWEEN ? AND ? $deptWhere
        ");
        $stmt->execute($params);
        return $stmt->fetch();
    }

    public function getApprovedLeaveDaysInRange(string $endDate, string $startDate, ?string $departmentId): float
    {
        $deptWhere = $departmentId
            ? 'AND lr.user_id IN (SELECT id FROM users WHERE department_id = ?)'
            : '';
        $params = [$endDate, $startDate];
        if ($departmentId) $params[] = $departmentId;

        $stmt = $this->pdo->prepare("
            SELECT COALESCE(SUM(lr.days), 0) AS total_leave_days
            FROM leave_requests lr
            WHERE lr.status = 'approved' AND lr.start_date <= ? AND lr.end_date >= ? $deptWhere
        ");
        $stmt->execute($params);
        return (float) $stmt->fetchColumn();
    }

    public function getLeaveRequestCounts(string $endDate, string $startDate, ?string $departmentId): array
    {
        $deptWhere = $departmentId
            ? 'AND lr.user_id IN (SELECT id FROM users WHERE department_id = ?)'
            : '';
        // Include requests that overlap the period  OR  pending/rejected requests starting after the period
        // (so future-dated leaves are always visible in the report)
        $params = [$endDate, $startDate, $endDate, $endDate];
        if ($departmentId) $params[] = $departmentId;

        $stmt = $this->pdo->prepare("
            SELECT COUNT(CASE WHEN lr.status = 'approved' THEN 1 END) AS total_approved,
                   COUNT(CASE WHEN lr.status = 'rejected' THEN 1 END) AS total_rejected,
                   COUNT(CASE WHEN lr.status = 'pending'  THEN 1 END) AS total_pending
            FROM leave_requests lr
            WHERE (
                (lr.start_date <= ? AND lr.end_date >= ?)
                OR (lr.status = 'pending'  AND lr.start_date > ?)
                OR (lr.status = 'rejected' AND lr.start_date > ?)
            ) $deptWhere
        ");
        $stmt->execute($params);
        return $stmt->fetch();
    }

    /**
     * Returns per-leave-type breakdown for the given date range.
     * Each row: leave_type, total_requests, approved_count, approved_days
     */
    public function getLeaveTypeBreakdown(string $endDate, string $startDate, ?string $departmentId): array
    {
        $deptWhere = $departmentId
            ? 'AND lr.user_id IN (SELECT id FROM users WHERE department_id = ?)'
            : '';
        // Same inclusive logic: overlap the period OR pending/rejected with future start date
        $params = [$endDate, $startDate, $endDate, $endDate];
        if ($departmentId) $params[] = $departmentId;

        $stmt = $this->pdo->prepare("
            SELECT lr.leave_type,
                   COUNT(*)                                                             AS total_requests,
                   COUNT(CASE WHEN lr.status = 'approved' THEN 1 END)                  AS approved_count,
                   COUNT(CASE WHEN lr.status = 'pending'  THEN 1 END)                  AS pending_count,
                   COUNT(CASE WHEN lr.status = 'rejected' THEN 1 END)                  AS rejected_count,
                   COALESCE(SUM(CASE WHEN lr.status = 'approved' THEN lr.days END), 0) AS approved_days
            FROM leave_requests lr
            WHERE (
                (lr.start_date <= ? AND lr.end_date >= ?)
                OR (lr.status = 'pending'  AND lr.start_date > ?)
                OR (lr.status = 'rejected' AND lr.start_date > ?)
            ) $deptWhere
            GROUP BY lr.leave_type
            ORDER BY total_requests DESC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getActiveEmployeeCount(?string $departmentId): int
    {
        $empWhere = $departmentId ? 'AND department_id = ?' : '';
        $params   = [];
        if ($departmentId) $params[] = $departmentId;

        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM users WHERE status = 'active' $empWhere");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function getPayrollSummary(int $month, int $year, ?string $departmentId): array
    {
        $conditions = ['p.month = ?', 'p.year = ?'];
        $params     = [$month, $year];
        if ($departmentId) { $conditions[] = 'u.department_id = ?'; $params[] = $departmentId; }

        $where = 'WHERE ' . implode(' AND ', $conditions);

        $stmt = $this->pdo->prepare("
            SELECT COALESCE(SUM(p.net_salary), 0) AS total_payout,
                   COALESCE(SUM(p.total_deduction), 0) AS total_deductions,
                   COALESCE(AVG(p.net_salary), 0) AS avg_salary,
                   COALESCE(MAX(p.net_salary), 0) AS highest_salary,
                   COALESCE(MIN(p.net_salary), 0) AS lowest_salary
            FROM payslips p JOIN users u ON p.user_id = u.id $where
        ");
        $stmt->execute($params);
        return $stmt->fetch();
    }

    public function getEmployeeOverallStats(): array
    {
        $stmt = $this->pdo->query("
            SELECT COUNT(*) AS total,
                   COUNT(CASE WHEN status = 'active'   THEN 1 END) AS active,
                   COUNT(CASE WHEN status = 'inactive' THEN 1 END) AS inactive,
                   COUNT(CASE WHEN status = 'on_leave' THEN 1 END) AS on_leave
            FROM users
        ");
        return $stmt->fetch();
    }

    public function getNewJoiners(string $startDate, string $endDate): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM users WHERE joining_date BETWEEN ? AND ?');
        $stmt->execute([$startDate, $endDate]);
        return (int) $stmt->fetchColumn();
    }

    public function getExits(string $startDate, string $endDate): int
    {
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM users WHERE status = 'inactive' AND updated_at BETWEEN ? AND ?");
        $stmt->execute([$startDate, $endDate]);
        return (int) $stmt->fetchColumn();
    }

    public function getEmployeesByDepartment(): array
    {
        $stmt = $this->pdo->query("
            SELECT d.name AS department, COUNT(u.id) AS count
            FROM departments d
            LEFT JOIN users u ON d.id = u.department_id AND u.status = 'active'
            GROUP BY d.id ORDER BY count DESC
        ");
        return $stmt->fetchAll();
    }

    public function getRecentJoins(int $limit = 10): array
    {
        $stmt = $this->pdo->prepare("
            SELECT u.employee_id, u.first_name, u.last_name, u.designation, d.name AS department, u.joining_date
            FROM users u LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.status = 'active' ORDER BY u.joining_date DESC LIMIT ?
        ");
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }

    public function getTaskStats(): array
    {
        $stmt = $this->pdo->query("
            SELECT COUNT(*) AS total,
                   COUNT(CASE WHEN status = 'pending'     THEN 1 END) AS pending,
                   COUNT(CASE WHEN status = 'in_progress' THEN 1 END) AS in_progress,
                   COUNT(CASE WHEN status = 'completed'   THEN 1 END) AS completed,
                   COUNT(CASE WHEN due_date < CURDATE() AND status NOT IN ('completed','cancelled') THEN 1 END) AS overdue
            FROM tasks
        ");
        return $stmt->fetch();
    }

    public function getTaskCreatedByDay(int $days): array
    {
        $stmt = $this->pdo->prepare("
            SELECT DATE(created_at) AS d, COUNT(*) AS created FROM tasks
            WHERE DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY DATE(created_at)
        ");
        $stmt->execute([$days]);
        $map = [];
        foreach ($stmt->fetchAll() as $r) $map[$r['d']] = (int) $r['created'];
        return $map;
    }

    public function getTaskCompletedByDay(int $days): array
    {
        $stmt = $this->pdo->prepare("
            SELECT DATE(updated_at) AS d, COUNT(*) AS completed FROM tasks
            WHERE status = 'completed' AND DATE(updated_at) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY DATE(updated_at)
        ");
        $stmt->execute([$days]);
        $map = [];
        foreach ($stmt->fetchAll() as $r) $map[$r['d']] = (int) $r['completed'];
        return $map;
    }

    public function getAttendanceByDay(int $days): array
    {
        $stmt = $this->pdo->prepare("
            SELECT `date`,
                   COUNT(CASE WHEN status = 'present' AND (check_in_time IS NULL OR TIME(check_in_time) <= '09:15:00') THEN 1 END) AS present,
                   COUNT(CASE WHEN status = 'absent'  THEN 1 END) AS absent,
                   COUNT(CASE WHEN status = 'present' AND check_in_time IS NOT NULL AND TIME(check_in_time) > '09:15:00' THEN 1 END) AS late
            FROM attendance
            WHERE `date` >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY `date` ORDER BY `date` ASC
        ");
        $stmt->execute([$days]);
        $map = [];
        foreach ($stmt->fetchAll() as $r) $map[$r['date']] = $r;
        return $map;
    }

    public function getDeptStats(): array
    {
        $stmt = $this->pdo->query("
            SELECT d.id, d.name,
                   COUNT(DISTINCT u.id) AS employees,
                   COUNT(t.id) AS tasks,
                   COUNT(CASE WHEN t.status = 'completed' THEN 1 END) AS completed,
                   ROUND(COALESCE((
                       SELECT COUNT(CASE WHEN a2.status IN ('present','half_day','on_leave') THEN 1 END) * 100.0
                              / NULLIF(COUNT(a2.id), 0)
                       FROM attendance a2 JOIN users u2 ON a2.user_id = u2.id
                       WHERE u2.department_id = d.id AND a2.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
                   ), 0), 1) AS attendance_rate
            FROM departments d
            LEFT JOIN users u ON u.department_id = d.id AND u.status = 'active'
            LEFT JOIN tasks  t ON t.assigned_to = u.id
            GROUP BY d.id, d.name ORDER BY d.name
        ");
        return $stmt->fetchAll();
    }
}
