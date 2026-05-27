<?php

class LeaveRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // Leave balance
    // -------------------------------------------------------------------------

    public function getBalance(int $userId, int $year): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM leave_balance WHERE user_id = ? AND year = ?');
        $stmt->execute([$userId, $year]);
        return $stmt->fetch();
    }

    public function getPrevBalance(int $userId, int $year): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM leave_balance WHERE user_id = ? AND year = ?');
        $stmt->execute([$userId, $year]);
        return $stmt->fetch();
    }

    public function createBalance(int $userId, int $year, int $casualTotal, int $sickTotal): void
    {
        $this->pdo->prepare('
            INSERT INTO leave_balance (user_id, year, casual_total, sick_total, casual_used, sick_used, unpaid_used)
            VALUES (?, ?, ?, ?, 0, 0, 0)
        ')->execute([$userId, $year, $casualTotal, $sickTotal]);
    }

    public function updateBalanceCasualSync(int $userId, int $year, float $casualUsed): void
    {
        $this->pdo->prepare('UPDATE leave_balance SET casual_total = 1, casual_used = ? WHERE user_id = ? AND year = ?')
                  ->execute([$casualUsed, $userId, $year]);
    }

    public function updateBalanceSickTotal(int $userId, int $year, int $sickTotal): void
    {
        $this->pdo->prepare('UPDATE leave_balance SET sick_total = ? WHERE user_id = ? AND year = ?')
                  ->execute([$sickTotal, $userId, $year]);
    }

    public function incrementLeaveUsed(int $userId, int $year, string $type, float $days): void
    {
        $col = $type . '_used';
        $this->pdo->prepare("UPDATE leave_balance SET $col = $col + ? WHERE user_id = ? AND year = ?")
                  ->execute([$days, $userId, $year]);
    }

    // -------------------------------------------------------------------------
    // Leave requests — read
    // -------------------------------------------------------------------------

    public function getCasualUsedInMonth(int $userId, int $month, int $year): float
    {
        $stmt = $this->pdo->prepare('
            SELECT COALESCE(SUM(days), 0)
            FROM leave_requests
            WHERE user_id = ? AND leave_type = "casual"
              AND status IN ("approved", "pending")
              AND MONTH(start_date) = ? AND YEAR(start_date) = ?
        ');
        $stmt->execute([$userId, $month, $year]);
        return (float) $stmt->fetchColumn();
    }

    public function getPendingByType(int $userId): array
    {
        $stmt = $this->pdo->prepare('SELECT leave_type, SUM(days) AS pending_days FROM leave_requests WHERE user_id = ? AND status = "pending" GROUP BY leave_type');
        $stmt->execute([$userId]);
        $result = [];
        foreach ($stmt->fetchAll() as $row) {
            $result[$row['leave_type']] = $row['pending_days'];
        }
        return $result;
    }

    public function getHistory(int $userId, int $year, ?string $status): array
    {
        $sql    = 'SELECT * FROM leave_requests WHERE user_id = ? AND YEAR(start_date) = ?';
        $params = [$userId, $year];
        if ($status) { $sql .= ' AND status = ?'; $params[] = $status; }
        $sql .= ' ORDER BY start_date DESC';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findOne(int $id, int $userId): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT lr.*, u.first_name AS approver_first_name, u.last_name AS approver_last_name
            FROM leave_requests lr
            LEFT JOIN users u ON lr.approved_by = u.id
            WHERE lr.id = ? AND lr.user_id = ?
        ');
        $stmt->execute([$id, $userId]);
        return $stmt->fetch();
    }

    public function findPending(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM leave_requests WHERE id = ? AND status = "pending"');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findPendingWithUser(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT lr.*, u.first_name, u.last_name
            FROM leave_requests lr
            JOIN users u ON lr.user_id = u.id
            WHERE lr.id = ? AND lr.status = "pending"
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function hasOverlap(int $userId, string $startDate, string $endDate): bool
    {
        $stmt = $this->pdo->prepare('
            SELECT COUNT(*) FROM leave_requests
            WHERE user_id = ? AND status IN ("pending","approved")
            AND ((start_date <= ? AND end_date >= ?) OR (start_date <= ? AND end_date >= ?))
        ');
        $stmt->execute([$userId, $endDate, $startDate, $startDate, $endDate]);
        return (bool) $stmt->fetchColumn();
    }

    // -------------------------------------------------------------------------
    // Leave requests — write
    // -------------------------------------------------------------------------

    public function createLeaveRequest(int $userId, array $data, float $days): int
    {
        $this->pdo->prepare('
            INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, days, is_half_day, reason, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, "pending", NOW())
        ')->execute([
            $userId, $data['leave_type'], $data['start_date'], $data['end_date'],
            $days, ($data['is_half_day'] ?? false) ? 1 : 0, $data['reason'],
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function cancelLeave(int $id): void
    {
        $this->pdo->prepare('UPDATE leave_requests SET status = "cancelled" WHERE id = ?')->execute([$id]);
    }

    public function approve(int $id, int $approverId): void
    {
        $this->pdo->prepare('UPDATE leave_requests SET status = "approved", approved_by = ?, approved_at = NOW() WHERE id = ?')
                  ->execute([$approverId, $id]);
    }

    public function reject(int $id, int $approverId, string $reason): void
    {
        $this->pdo->prepare('UPDATE leave_requests SET status = "rejected", rejection_reason = ?, approved_by = ?, approved_at = NOW() WHERE id = ?')
                  ->execute([$reason, $approverId, $id]);
    }

    // -------------------------------------------------------------------------
    // Approver views
    // -------------------------------------------------------------------------

    public function getPendingForApprover(string $role, ?int $scopeId): array
    {
        $condition = '';
        $params    = ['pending'];

        if ($role === 'team_lead') {
            $condition = 'AND u.reporting_to = ?';
            $params[]  = $scopeId;
        } elseif ($role === 'manager') {
            $condition = 'AND u.department_id = ?';
            $params[]  = $scopeId;
        }

        $stmt = $this->pdo->prepare("
            SELECT lr.*, u.first_name, u.last_name, u.employee_id, u.email, u.profile_photo
            FROM leave_requests lr
            JOIN users u ON lr.user_id = u.id
            WHERE lr.status = ? $condition
            ORDER BY lr.created_at DESC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getAllLeaves(int $excludeUserId): array
    {
        $stmt = $this->pdo->prepare("
            SELECT lr.*, u.first_name, u.last_name, u.employee_id, u.email, u.profile_photo, d.name AS department_name
            FROM leave_requests lr
            JOIN users u ON lr.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE lr.user_id != ?
            ORDER BY lr.created_at DESC
        ");
        $stmt->execute([$excludeUserId]);
        return $stmt->fetchAll();
    }

    public function getTeamLeaves(string $role, ?int $scopeId, string $startDate, string $endDate): array
    {
        $condition = '';
        $params    = ['approved', $startDate, $endDate, $startDate, $endDate];

        if ($role === 'team_lead') {
            $condition = 'AND u.reporting_to = ?';
            $params[]  = $scopeId;
        } elseif ($role === 'manager') {
            $condition = 'AND u.department_id = ?';
            $params[]  = $scopeId;
        }

        $stmt = $this->pdo->prepare("
            SELECT lr.*, u.first_name, u.last_name, u.employee_id, u.profile_photo
            FROM leave_requests lr
            JOIN users u ON lr.user_id = u.id
            WHERE lr.status = ?
            AND ((lr.start_date BETWEEN ? AND ?) OR (lr.end_date BETWEEN ? AND ?))
            $condition
            ORDER BY lr.start_date
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Recalculate
    // -------------------------------------------------------------------------

    public function getAllActiveUserIds(): array
    {
        $stmt = $this->pdo->prepare('SELECT id FROM users WHERE is_active = 1');
        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_COLUMN);
    }

    public function upsertBalance(int $userId, int $year, float $casualUsed, int $earnedMonths): void
    {
        $existing = $this->getBalance($userId, $year);
        if ($existing) {
            $this->pdo->prepare('UPDATE leave_balance SET casual_total = 1, casual_used = ?, sick_total = ? WHERE user_id = ? AND year = ?')
                      ->execute([$casualUsed, $earnedMonths, $userId, $year]);
        } else {
            $this->pdo->prepare('INSERT INTO leave_balance (user_id, year, casual_total, sick_total, casual_used, sick_used, unpaid_used) VALUES (?, ?, 1, ?, 0, 0, 0)')
                      ->execute([$userId, $year, $earnedMonths]);
        }
    }

    // -------------------------------------------------------------------------
    // Calendar
    // -------------------------------------------------------------------------

    public function getCalendarLeaves(int $userId, string $startDate, string $endDate): array
    {
        $stmt = $this->pdo->prepare('
            SELECT start_date, end_date, leave_type, status, days
            FROM leave_requests
            WHERE user_id = ? AND status IN ("pending","approved")
            AND ((start_date BETWEEN ? AND ?) OR (end_date BETWEEN ? AND ?))
        ');
        $stmt->execute([$userId, $startDate, $endDate, $startDate, $endDate]);
        return $stmt->fetchAll();
    }

    public function getHolidays(string $startDate, string $endDate): array
    {
        $stmt = $this->pdo->prepare('SELECT date, name FROM holidays WHERE date BETWEEN ? AND ? AND is_active = 1');
        $stmt->execute([$startDate, $endDate]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Notifications
    // -------------------------------------------------------------------------

    public function createNotification(int $userId, string $type, string $title, string $message, int $leaveId): void
    {
        $this->pdo->prepare('
            INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id, created_at)
            VALUES (?, ?, ?, ?, "leave", ?, NOW())
        ')->execute([$userId, $type, $title, $message, $leaveId]);
    }

    public function getSuperAdminId(): ?int
    {
        $stmt = $this->pdo->prepare("SELECT id FROM users WHERE role = 'super_admin' AND status = 'active' LIMIT 1");
        $stmt->execute();
        $row = $stmt->fetch();
        return $row ? (int) $row['id'] : null;
    }

    // -------------------------------------------------------------------------
    // Audit log
    // -------------------------------------------------------------------------

    public function auditLog(string $action, int $leaveId, array $data, int $performedBy): void
    {
        $this->pdo->prepare('
            INSERT INTO audit_logs (action, target_type, target_id, new_data, performed_by, ip_address, user_agent, created_at)
            VALUES (?, "leave", ?, ?, ?, ?, ?, NOW())
        ')->execute([
            $action, $leaveId, json_encode($data), $performedBy,
            $_SERVER['REMOTE_ADDR'] ?? null, $_SERVER['HTTP_USER_AGENT'] ?? null,
        ]);
    }
}
