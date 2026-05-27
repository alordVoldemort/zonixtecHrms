<?php

class SettingsRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // Settings
    // -------------------------------------------------------------------------

    public function getAllSettings(): array
    {
        $stmt = $this->pdo->query('SELECT * FROM settings ORDER BY category, `key`');
        return $stmt->fetchAll();
    }

    public function updateSetting(string $key, mixed $value, int $updatedBy): void
    {
        $this->pdo->prepare('UPDATE settings SET value = ?, updated_at = NOW(), updated_by = ? WHERE `key` = ?')
                  ->execute([is_array($value) ? json_encode($value) : $value, $updatedBy, $key]);
    }

    public function logSettingsUpdate(array $data, int $userId): void
    {
        $this->pdo->prepare('INSERT INTO audit_logs (action, target_type, old_data, new_data, performed_by, created_at) VALUES ("settings_updated", "settings", NULL, ?, ?, NOW())')
                  ->execute([json_encode($data), $userId]);
    }

    // -------------------------------------------------------------------------
    // Admin stats
    // -------------------------------------------------------------------------

    public function getEmployeeStats(): array
    {
        $stmt = $this->pdo->query("
            SELECT COUNT(*) AS total,
                   SUM(CASE WHEN status = 'active'   THEN 1 ELSE 0 END) AS active,
                   SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) AS inactive,
                   SUM(CASE WHEN status = 'active' AND joining_date >= DATE_FORMAT(NOW(),'%Y-%m-01') THEN 1 ELSE 0 END) AS new_this_month,
                   SUM(CASE WHEN status = 'active' AND joining_date >= DATE_SUB(DATE_FORMAT(NOW(),'%Y-%m-01'), INTERVAL 1 MONTH) AND joining_date < DATE_FORMAT(NOW(),'%Y-%m-01') THEN 1 ELSE 0 END) AS new_last_month
            FROM users WHERE role != 'super_admin'
        ");
        return $stmt->fetch();
    }

    public function getRoleDistribution(): array
    {
        $stmt = $this->pdo->query("SELECT role, COUNT(*) AS count FROM users WHERE role != 'super_admin' AND status = 'active' GROUP BY role ORDER BY count DESC");
        return $stmt->fetchAll();
    }

    public function getDepartmentBreakdown(int $limit = 6): array
    {
        $stmt = $this->pdo->prepare("
            SELECT d.name AS department, COUNT(u.id) AS count
            FROM departments d
            LEFT JOIN users u ON u.department_id = d.id AND u.status = 'active' AND u.role != 'super_admin'
            GROUP BY d.id, d.name ORDER BY count DESC LIMIT ?
        ");
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }

    public function getDepartmentCount(): int
    {
        return (int) $this->pdo->query('SELECT COUNT(*) FROM departments')->fetchColumn();
    }

    public function getActiveSessions(): int
    {
        try {
            $col = $this->pdo->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'is_online'");
            if ((int) $col->fetchColumn() > 0) {
                return (int) $this->pdo->query('SELECT COUNT(*) FROM users WHERE is_online = 1')->fetchColumn();
            }
        } catch (\Exception $e) { /* ignore */ }
        return 0;
    }

    public function getAttendanceToday(string $today): array
    {
        $stmt = $this->pdo->prepare("
            SELECT SUM(CASE WHEN status IN ('present','half_day') THEN 1 ELSE 0 END) AS present,
                   SUM(CASE WHEN status = 'absent'   THEN 1 ELSE 0 END) AS absent,
                   SUM(CASE WHEN status = 'on_leave' THEN 1 ELSE 0 END) AS on_leave,
                   SUM(CASE WHEN status = 'half_day' THEN 1 ELSE 0 END) AS half_day
            FROM attendance WHERE date = ?
        ");
        $stmt->execute([$today]);
        return $stmt->fetch();
    }

    public function getLateCountToday(string $today): int
    {
        try {
            $col = $this->pdo->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance' AND COLUMN_NAME = 'is_late'");
            if ((int) $col->fetchColumn() > 0) {
                $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM attendance WHERE date = ? AND is_late = 1');
                $stmt->execute([$today]);
                return (int) $stmt->fetchColumn();
            }
        } catch (\Exception $e) { /* ignore */ }
        return 0;
    }

    public function getAttendanceTrend(string $today): array
    {
        $stmt = $this->pdo->prepare("
            SELECT date,
                   SUM(CASE WHEN status IN ('present','half_day') THEN 1 ELSE 0 END) AS present,
                   SUM(CASE WHEN status = 'absent'   THEN 1 ELSE 0 END) AS absent,
                   SUM(CASE WHEN status = 'on_leave' THEN 1 ELSE 0 END) AS on_leave
            FROM attendance WHERE date >= DATE_SUB(?, INTERVAL 6 DAY)
            GROUP BY date ORDER BY date ASC
        ");
        $stmt->execute([$today]);
        return $stmt->fetchAll();
    }

    public function getMonthlyAttendanceRate(string $today): float
    {
        $stmt = $this->pdo->prepare("
            SELECT COUNT(*) AS total_records,
                   SUM(CASE WHEN status IN ('present','half_day') THEN 1 ELSE 0 END) AS present_records
            FROM attendance WHERE date >= DATE_FORMAT(NOW(),'%Y-%m-01') AND date <= ?
        ");
        $stmt->execute([$today]);
        $r = $stmt->fetch();
        $total = (int) ($r['total_records'] ?? 0);
        return $total > 0 ? round(((int) $r['present_records'] / $total) * 100, 1) : 0.0;
    }

    public function getPendingLeaveCount(): int
    {
        return (int) $this->pdo->query("SELECT COUNT(*) FROM leave_requests WHERE status = 'pending'")->fetchColumn();
    }

    public function getLeaveByType(): array
    {
        $stmt = $this->pdo->query("SELECT leave_type, COUNT(*) AS count FROM leave_requests WHERE status = 'approved' AND YEAR(start_date) = YEAR(NOW()) GROUP BY leave_type ORDER BY count DESC");
        return $stmt->fetchAll();
    }

    public function getOpenTicketCount(): int
    {
        return (int) $this->pdo->query("SELECT COUNT(*) FROM tickets WHERE status IN ('open','in_progress')")->fetchColumn();
    }

    public function getTaskStats(): array
    {
        $stmt = $this->pdo->query("
            SELECT SUM(CASE WHEN status = 'pending'     THEN 1 ELSE 0 END) AS pending,
                   SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
                   SUM(CASE WHEN status = 'completed'   THEN 1 ELSE 0 END) AS completed
            FROM tasks
        ");
        return $stmt->fetch();
    }

    public function getRecentHires(int $limit = 5): array
    {
        $stmt = $this->pdo->prepare("
            SELECT u.id, u.first_name, u.last_name, u.role, u.joining_date, u.profile_photo,
                   COALESCE(d.name,'Unassigned') AS department
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.role != 'super_admin' AND u.status = 'active'
            ORDER BY u.joining_date DESC LIMIT ?
        ");
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }

    public function getRecentActivity(int $limit = 10): array
    {
        $stmt = $this->pdo->prepare("
            SELECT al.id, al.action, al.target_type, al.created_at, al.ip_address,
                   u.first_name, u.last_name, u.role AS user_role
            FROM audit_logs al
            LEFT JOIN users u ON al.performed_by = u.id
            ORDER BY al.created_at DESC LIMIT ?
        ");
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }

    public function getDeviceStats(): array
    {
        try {
            $col = $this->pdo->query("SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'device_locked'");
            if ((int) $col->fetchColumn() > 0) {
                $stmt = $this->pdo->query("
                    SELECT SUM(CASE WHEN device_locked = 1 THEN 1 ELSE 0 END) AS locked,
                           SUM(CASE WHEN device_locked = 0 OR device_locked IS NULL THEN 1 ELSE 0 END) AS unlocked
                    FROM users WHERE role != 'super_admin' AND status = 'active'
                ");
                return $stmt->fetch();
            }
        } catch (\Exception $e) { /* ignore */ }
        return ['locked' => 0, 'unlocked' => 0];
    }

    public function getActiveAnnouncementCount(): int
    {
        try {
            return (int) $this->pdo->query('SELECT COUNT(*) FROM announcements WHERE is_active = 1')->fetchColumn();
        } catch (\Exception $e) { return 0; }
    }

    // -------------------------------------------------------------------------
    // Audit logs
    // -------------------------------------------------------------------------

    public function countAuditLogs(array $conditions, array $params): int
    {
        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM audit_logs al LEFT JOIN users u ON al.performed_by = u.id $where");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function getAuditLogs(array $conditions, array $params, int $perPage, int $offset): array
    {
        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt = $this->pdo->prepare("
            SELECT al.id, al.action, al.target_type, al.target_id, al.old_data, al.new_data,
                   al.performed_by, al.ip_address, al.user_agent, al.created_at,
                   u.first_name, u.last_name, u.email, u.role AS user_role, u.profile_photo
            FROM audit_logs al
            LEFT JOIN users u ON al.performed_by = u.id
            $where ORDER BY al.created_at DESC LIMIT $perPage OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getDistinctAuditActions(): array
    {
        return $this->pdo->query('SELECT DISTINCT action FROM audit_logs ORDER BY action')->fetchAll(\PDO::FETCH_COLUMN);
    }

    public function getDistinctTargetTypes(): array
    {
        return $this->pdo->query('SELECT DISTINCT target_type FROM audit_logs WHERE target_type IS NOT NULL ORDER BY target_type')->fetchAll(\PDO::FETCH_COLUMN);
    }

    public function getTodayAuditCount(): int
    {
        return (int) $this->pdo->query('SELECT COUNT(*) FROM audit_logs WHERE DATE(created_at) = CURDATE()')->fetchColumn();
    }
}
