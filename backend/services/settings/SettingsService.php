<?php

require_once __DIR__ . '/../../helpers/datetime.php';

class SettingsService
{
    private SettingsRepository $repo;

    public function __construct()
    {
        $this->repo = new SettingsRepository();
    }

    public function getAllSettings(): array
    {
        $grouped = [];
        foreach ($this->repo->getAllSettings() as $s) {
            $grouped[$s['category']][$s['key']] = [
                'value'       => $s['value'],
                'type'        => $s['type'],
                'description' => $s['description'],
            ];
        }
        return $grouped;
    }

    public function updateSettings(array $data, int $userId): void
    {
        foreach ($data as $key => $value) {
            $this->repo->updateSetting($key, $value, $userId);
        }
        $this->repo->logSettingsUpdate($data, $userId);
    }

    public function getAdminStats(): array
    {
        $today     = todayIST();
        $empStats  = $this->repo->getEmployeeStats();
        $attToday  = $this->repo->getAttendanceToday($today);
        $taskStats = $this->repo->getTaskStats();
        $devStats  = $this->repo->getDeviceStats();

        return [
            'employees' => [
                'total'          => (int) ($empStats['total']          ?? 0),
                'active'         => (int) ($empStats['active']         ?? 0),
                'inactive'       => (int) ($empStats['inactive']       ?? 0),
                'new_this_month' => (int) ($empStats['new_this_month'] ?? 0),
                'new_last_month' => (int) ($empStats['new_last_month'] ?? 0),
            ],
            'role_distribution'       => $this->repo->getRoleDistribution(),
            'department_breakdown'    => $this->repo->getDepartmentBreakdown(),
            'departments'             => $this->repo->getDepartmentCount(),
            'active_sessions'         => $this->repo->getActiveSessions(),
            'attendance_today' => [
                'present'  => (int) ($attToday['present']  ?? 0),
                'absent'   => (int) ($attToday['absent']   ?? 0),
                'on_leave' => (int) ($attToday['on_leave'] ?? 0),
                'half_day' => (int) ($attToday['half_day'] ?? 0),
                'late'     => $this->repo->getLateCountToday($today),
            ],
            'attendance_trend'         => $this->repo->getAttendanceTrend($today),
            'monthly_attendance_rate'  => $this->repo->getMonthlyAttendanceRate($today),
            'pending' => [
                'leaves'  => $this->repo->getPendingLeaveCount(),
                'tickets' => $this->repo->getOpenTicketCount(),
            ],
            'leave_by_type'    => $this->repo->getLeaveByType(),
            'tasks' => [
                'pending'     => (int) ($taskStats['pending']     ?? 0),
                'in_progress' => (int) ($taskStats['in_progress'] ?? 0),
                'completed'   => (int) ($taskStats['completed']   ?? 0),
            ],
            'recent_hires'         => $this->repo->getRecentHires(),
            'recent_activity'      => $this->repo->getRecentActivity(),
            'device_stats' => [
                'locked'   => (int) ($devStats['locked']   ?? 0),
                'unlocked' => (int) ($devStats['unlocked'] ?? 0),
            ],
            'announcements_active' => $this->repo->getActiveAnnouncementCount(),
        ];
    }

    public function getAuditLogs(array $filters, int $page, int $perPage): array
    {
        $conditions = [];
        $params     = [];

        if ($filters['action'])      { $conditions[] = 'al.action = ?';          $params[] = $filters['action']; }
        if ($filters['target_type']) { $conditions[] = 'al.target_type = ?';     $params[] = $filters['target_type']; }
        if ($filters['user_id'])     { $conditions[] = 'al.performed_by = ?';    $params[] = $filters['user_id']; }
        if ($filters['start_date'])  { $conditions[] = 'DATE(al.created_at) >= ?'; $params[] = $filters['start_date']; }
        if ($filters['end_date'])    { $conditions[] = 'DATE(al.created_at) <= ?'; $params[] = $filters['end_date']; }

        if ($filters['search']) {
            $conditions[] = '(u.first_name LIKE ? OR u.last_name LIKE ? OR al.action LIKE ? OR al.target_type LIKE ? OR CONCAT(u.first_name," ",u.last_name) LIKE ?)';
            $s = '%' . $filters['search'] . '%';
            $params = array_merge($params, [$s, $s, $s, $s, $s]);
        }

        $total  = $this->repo->countAuditLogs($conditions, $params);
        $offset = ($page - 1) * $perPage;
        $logs   = $this->repo->getAuditLogs($conditions, $params, $perPage, $offset);

        return [
            'items' => $logs,
            'pagination' => [
                'current_page' => $page,
                'per_page'     => $perPage,
                'total'        => $total,
                'total_pages'  => (int) ceil($total / max(1, $perPage)),
                'has_more'     => ($page * $perPage) < $total,
            ],
            'filters' => [
                'actions'      => $this->repo->getDistinctAuditActions(),
                'target_types' => $this->repo->getDistinctTargetTypes(),
            ],
            'today_count' => $this->repo->getTodayAuditCount(),
        ];
    }
}
