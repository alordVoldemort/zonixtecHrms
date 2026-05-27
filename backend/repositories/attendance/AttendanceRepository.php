<?php
/**
 * AttendanceRepository
 * All PDO queries for attendance, regularisation, and related reference data.
 */
class AttendanceRepository extends BaseRepository
{
    // ─── Punch Records ────────────────────────────────────────────────────────

    public function findRecord(int $userId, string $date): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT * FROM attendance WHERE user_id = ? AND date = ?'
        );
        $stmt->execute([$userId, $date]);
        return $stmt->fetch() ?: null;
    }

    public function insertPunchIn(int $userId, string $date, string $punchIn, string $status, bool $isLate): void
    {
        $this->pdo->prepare(
            'INSERT INTO attendance (user_id, date, punch_in, status, is_late, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NOW(), NOW())'
        )->execute([$userId, $date, $punchIn, $status, $isLate ? 1 : 0]);
    }

    public function updatePunchIn(int $id, string $punchIn, string $status, bool $isLate): void
    {
        $this->pdo->prepare(
            'UPDATE attendance SET punch_in = ?, status = ?, is_late = ?, updated_at = NOW() WHERE id = ?'
        )->execute([$punchIn, $status, $isLate ? 1 : 0, $id]);
    }

    public function setPunchOut(int $id, string $punchOut, float $hours): void
    {
        $this->pdo->prepare(
            'UPDATE attendance SET punch_out = ?, working_hours = ?, updated_at = NOW() WHERE id = ?'
        )->execute([$punchOut, $hours, $id]);
    }

    /** Cron version — no notes column update. */
    public function autoPunchOut(int $id, string $punchOut, float $hours): void
    {
        $this->pdo->prepare(
            'UPDATE attendance SET punch_out = ?, working_hours = ?, updated_at = NOW() WHERE id = ?'
        )->execute([$punchOut, $hours, $id]);
    }

    /** HR-triggered / getPunchState version — appends note. */
    public function autoPunchOutWithNotes(int $id, string $punchOut, float $hours): void
    {
        $this->pdo->prepare(
            "UPDATE attendance
             SET punch_out = ?, working_hours = ?,
                 notes = CONCAT(COALESCE(notes, ''), ' [Auto punch-out at 6:30 PM]'),
                 updated_at = NOW()
             WHERE id = ?"
        )->execute([$punchOut, $hours, $id]);
    }

    // ─── Late Marks ───────────────────────────────────────────────────────────

    /**
     * Count late marks in a month range.
     * Pass $beforeDate to exclude today (used when recording punch-in).
     */
    public function countLateMark(int $userId, string $start, string $end, ?string $beforeDate = null): int
    {
        if ($beforeDate !== null) {
            $stmt = $this->pdo->prepare(
                'SELECT COUNT(*) FROM attendance
                 WHERE user_id = ? AND is_late = 1 AND date BETWEEN ? AND ? AND date < ?'
            );
            $stmt->execute([$userId, $start, $end, $beforeDate]);
        } else {
            $stmt = $this->pdo->prepare(
                'SELECT COUNT(*) FROM attendance
                 WHERE user_id = ? AND is_late = 1 AND date BETWEEN ? AND ?'
            );
            $stmt->execute([$userId, $start, $end]);
        }
        return (int) $stmt->fetchColumn();
    }

    // ─── Holidays ─────────────────────────────────────────────────────────────

    public function findHoliday(string $date): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM holidays WHERE date = ? AND is_active = 1');
        $stmt->execute([$date]);
        return $stmt->fetch() ?: null;
    }

    public function getHolidaysInRange(string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM holidays WHERE date BETWEEN ? AND ? AND is_active = 1');
        $stmt->execute([$start, $end]);
        return $stmt->fetchAll();
    }

    public function getHolidayCount(string $start, string $end): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM holidays WHERE date BETWEEN ? AND ? AND is_active = 1');
        $stmt->execute([$start, $end]);
        return (int) $stmt->fetchColumn();
    }

    // ─── Records / History ────────────────────────────────────────────────────

    public function getRecords(int $userId, string $start, string $end, string $order = 'DESC'): array
    {
        $order = strtoupper($order) === 'ASC' ? 'ASC' : 'DESC';
        $stmt  = $this->pdo->prepare(
            "SELECT * FROM attendance WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date $order"
        );
        $stmt->execute([$userId, $start, $end]);
        return $stmt->fetchAll();
    }

    public function getLeavesInRange(int $userId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT * FROM leave_requests
            WHERE user_id = ? AND status = "approved"
              AND ((start_date BETWEEN ? AND ?) OR (end_date BETWEEN ? AND ?))
        ');
        $stmt->execute([$userId, $start, $end, $start, $end]);
        return $stmt->fetchAll();
    }

    /** Approved leaves overlapping the period — includes leave_type. */
    public function getApprovedLeaves(int $userId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT start_date, end_date, leave_type
            FROM leave_requests
            WHERE user_id = ? AND status = "approved"
              AND start_date <= ? AND end_date >= ?
        ');
        $stmt->execute([$userId, $end, $start]);
        return $stmt->fetchAll();
    }

    public function getApprovedLeaveDays(int $userId, string $start, string $end): float
    {
        $stmt = $this->pdo->prepare('
            SELECT SUM(DATEDIFF(LEAST(end_date, ?), GREATEST(start_date, ?)) + 1) as days
            FROM leave_requests
            WHERE user_id = ? AND status = "approved"
              AND start_date <= ? AND end_date >= ?
        ');
        $stmt->execute([$end, $start, $userId, $end, $start]);
        return (float) ($stmt->fetchColumn() ?: 0);
    }

    public function getStatusCounts(int $userId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT status, COUNT(*) as count FROM attendance
            WHERE user_id = ? AND date BETWEEN ? AND ?
            GROUP BY status
        ');
        $stmt->execute([$userId, $start, $end]);
        return $stmt->fetchAll();
    }

    public function getTotalHours(int $userId, string $start, string $end): float
    {
        $stmt = $this->pdo->prepare('
            SELECT SUM(working_hours) FROM attendance WHERE user_id = ? AND date BETWEEN ? AND ?
        ');
        $stmt->execute([$userId, $start, $end]);
        return (float) ($stmt->fetchColumn() ?: 0);
    }

    // ─── Stats / Streak ───────────────────────────────────────────────────────

    public function getMonthlyStats(int $userId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT
                COUNT(CASE WHEN status = "present"  THEN 1 END) as present,
                COUNT(CASE WHEN status = "half_day" THEN 1 END) as half_days,
                COUNT(CASE WHEN status = "absent"   THEN 1 END) as absent,
                COUNT(CASE WHEN is_late = 1         THEN 1 END) as late_marks,
                AVG(working_hours) as avg_hours
            FROM attendance WHERE user_id = ? AND date BETWEEN ? AND ?
        ');
        $stmt->execute([$userId, $start, $end]);
        return $stmt->fetch();
    }

    public function getStreakRecords(int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT date, status FROM attendance
            WHERE user_id = ? AND status IN ("present", "half_day")
            ORDER BY date DESC LIMIT 30
        ');
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    // ─── Team Attendance ─────────────────────────────────────────────────────

    public function getTeamAttendance(string $date, string $role, ?int $userId, ?int $deptId): array
    {
        $params = [$date];
        $where  = '';

        if ($role === 'team_lead' && $userId) {
            $where    = 'WHERE u.reporting_to = ?';
            $params[] = $userId;
        } elseif ($role === 'manager' && $deptId) {
            $where    = 'WHERE u.department_id = ?';
            $params[] = $deptId;
        }

        $stmt = $this->pdo->prepare("
            SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.profile_photo,
                   a.punch_in, a.punch_out, a.status, a.working_hours
            FROM users u
            LEFT JOIN attendance a ON u.id = a.user_id AND a.date = ?
            $where
            ORDER BY u.first_name, u.last_name
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // ─── HR Overview ──────────────────────────────────────────────────────────

    public function getActiveEmployeeCount(): int
    {
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM users WHERE status = 'active'");
        $stmt->execute();
        return (int) $stmt->fetchColumn();
    }

    public function getDateAttendanceStats(string $date): array
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(CASE WHEN a.status = 'present'  THEN 1 END) as present,
                COUNT(CASE WHEN a.status = 'half_day' THEN 1 END) as half_day,
                COUNT(CASE WHEN a.status = 'absent'   THEN 1 END) as absent,
                COUNT(CASE WHEN a.status = 'wfh'      THEN 1 END) as wfh,
                COUNT(CASE WHEN a.punch_in IS NOT NULL AND TIME(a.punch_in) > ? THEN 1 END) as late
            FROM users u
            LEFT JOIN attendance a ON u.id = a.user_id AND a.date = ?
            WHERE u.status = 'active'
        ");
        $stmt->execute([PUNCH_FULL_DAY_CUTOFF, $date]);
        return $stmt->fetch();
    }

    public function getOnLeaveCount(string $date): int
    {
        $stmt = $this->pdo->prepare("
            SELECT COUNT(DISTINCT user_id) FROM leave_requests
            WHERE status = 'approved' AND ? BETWEEN start_date AND end_date
        ");
        $stmt->execute([$date]);
        return (int) ($stmt->fetchColumn() ?: 0);
    }

    /** Returns [user_id => true] set for employees on approved leave on that date. */
    public function getOnLeaveUsers(string $date): array
    {
        $stmt = $this->pdo->prepare("
            SELECT DISTINCT user_id FROM leave_requests
            WHERE status = 'approved' AND ? BETWEEN start_date AND end_date
        ");
        $stmt->execute([$date]);
        $set = [];
        foreach ($stmt->fetchAll() as $row) {
            $set[(int) $row['user_id']] = true;
        }
        return $set;
    }

    // ─── All Employees Attendance ─────────────────────────────────────────────

    public function getAllEmployees(string $date, ?string $dept, ?string $status, ?string $search): array
    {
        $sql    = "
            SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.profile_photo,
                   d.name as department_name, u.designation, u.role,
                   a.punch_in, a.punch_out, a.status, a.working_hours, a.notes, a.is_late,
                   u.created_at as joined_date, u.is_online, u.last_seen
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN attendance a ON u.id = a.user_id AND a.date = ?
            WHERE u.status = 'active'
        ";
        $params = [$date];

        if ($dept) {
            $sql .= ' AND u.department_id = ?';
            $params[] = $dept;
        }
        if ($status) {
            if ($status === 'not_punched') {
                $sql .= ' AND a.punch_in IS NULL';
            } else {
                $sql .= ' AND a.status = ?';
                $params[] = $status;
            }
        }
        if ($search) {
            $sql     .= ' AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.employee_id LIKE ? OR u.email LIKE ?)';
            $term     = "%$search%";
            $params   = array_merge($params, [$term, $term, $term, $term]);
        }

        $sql .= ' ORDER BY u.first_name, u.last_name';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // ─── Monthly All Employees 

    public function getMonthlyByEmployee(string $start, string $end, ?string $dept, ?string $search): array
    {
        $where  = "WHERE u.status = 'active'";
        $params = [$start, $end];

        if ($dept) {
            $where .= ' AND u.department_id = ?';
            $params[] = $dept;
        }
        if ($search) {
            $where .= ' AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.employee_id LIKE ?)';
            $term     = "%$search%";
            $params[] = $term;
            $params[] = $term;
            $params[] = $term;
        }

        $stmt = $this->pdo->prepare("
            SELECT
                u.id, u.employee_id, u.first_name, u.last_name, u.email,
                d.name AS department_name, u.designation, u.role,
                COUNT(a.id)                                                  AS total_records,
                SUM(CASE WHEN a.status = 'present'  THEN 1 ELSE 0 END)      AS present,
                SUM(CASE WHEN a.status = 'half_day' THEN 1 ELSE 0 END)      AS half_day,
                SUM(CASE WHEN a.status = 'absent'   THEN 1 ELSE 0 END)      AS absent,
                SUM(CASE WHEN a.status = 'wfh'      THEN 1 ELSE 0 END)      AS wfh,
                SUM(CASE WHEN a.status = 'leave'    THEN 1 ELSE 0 END)      AS `leave`,
                SUM(CASE WHEN a.is_late = 1         THEN 1 ELSE 0 END)      AS late,
                ROUND(SUM(COALESCE(a.working_hours, 0)), 2)                 AS total_hours,
                ROUND(AVG(NULLIF(a.working_hours, 0)), 2)                   AS avg_hours
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN attendance  a ON u.id = a.user_id AND a.date BETWEEN ? AND ?
            $where
            GROUP BY u.id, u.employee_id, u.first_name, u.last_name, u.email,
                     d.name, u.designation, u.role
            ORDER BY u.first_name, u.last_name
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /** Returns [user_id => count] for records up to cutoff. */
    public function getRecordCountUpToCutoff(string $start, string $cutoff): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT user_id, COUNT(*) AS cnt FROM attendance WHERE date BETWEEN ? AND ? GROUP BY user_id'
        );
        $stmt->execute([$start, $cutoff]);
        $map = [];
        foreach ($stmt->fetchAll() as $r) { $map[(int) $r['user_id']] = (int) $r['cnt']; }
        return $map;
    }

    /** Returns [user_id => count] of leave-status rows up to cutoff. */
    public function getLeaveInAttUpToCutoff(string $start, string $cutoff): array
    {
        $stmt = $this->pdo->prepare(
            "SELECT user_id, COUNT(*) AS cnt FROM attendance
             WHERE status IN ('on_leave','leave') AND date BETWEEN ? AND ? GROUP BY user_id"
        );
        $stmt->execute([$start, $cutoff]);
        $map = [];
        foreach ($stmt->fetchAll() as $r) { $map[(int) $r['user_id']] = (int) $r['cnt']; }
        return $map;
    }

    /** Returns [user_id => count] of absent rows covered by approved leave. */
    public function getAbsentCoveredByLeave(string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT a.user_id, COUNT(DISTINCT a.date) AS cnt
            FROM attendance a
            INNER JOIN leave_requests lr
                ON lr.user_id = a.user_id
               AND a.date BETWEEN lr.start_date AND lr.end_date
               AND lr.status = "approved"
            WHERE a.status = "absent" AND a.date BETWEEN ? AND ?
            GROUP BY a.user_id
        ');
        $stmt->execute([$start, $end]);
        $map = [];
        foreach ($stmt->fetchAll() as $r) { $map[(int) $r['user_id']] = (int) $r['cnt']; }
        return $map;
    }

    /** Returns leave request rows overlapping [start..cutoff] for all users. */
    public function getLeaveDaysByUser(string $start, string $cutoff): array
    {
        $stmt = $this->pdo->prepare('
            SELECT user_id, start_date, end_date FROM leave_requests
            WHERE status = "approved" AND start_date <= ? AND end_date >= ?
        ');
        $stmt->execute([$cutoff, $start]);
        return $stmt->fetchAll();
    }

    // ─── Employee Monthly ─────────────────────────────────────────────────────

    public function getEmployee(int $id): ?array
    {
        $stmt = $this->pdo->prepare(
            "SELECT id, first_name, last_name, employee_id FROM users WHERE id = ? AND status = 'active'"
        );
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function getEmployeeMonthly(int $empId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT * FROM attendance WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date ASC'
        );
        $stmt->execute([$empId, $start, $end]);
        return $stmt->fetchAll();
    }

    public function getApprovedLeavesForEmployee(int $empId, string $start, string $end): array
    {
        $stmt = $this->pdo->prepare('
            SELECT start_date, end_date, leave_type FROM leave_requests
            WHERE user_id = ? AND status = "approved"
              AND start_date <= ? AND end_date >= ?
        ');
        $stmt->execute([$empId, $end, $start]);
        return $stmt->fetchAll();
    }

    // ─── Regularisation ───────────────────────────────────────────────────────

    public function hasPendingRegularization(int $userId, string $date): bool
    {
        $stmt = $this->pdo->prepare('
            SELECT COUNT(*) FROM attendance_regularization
            WHERE user_id = ? AND date = ? AND status = "pending"
        ');
        $stmt->execute([$userId, $date]);
        return (int) $stmt->fetchColumn() > 0;
    }

    public function createRegularization(int $userId, string $date, string $punchIn, string $punchOut, string $reason): int
    {
        $this->pdo->prepare('
            INSERT INTO attendance_regularization
            (user_id, date, requested_punch_in, requested_punch_out, reason, status, created_at)
            VALUES (?, ?, ?, ?, ?, "pending", NOW())
        ')->execute([$userId, $date, $punchIn, $punchOut, $reason]);
        return (int) $this->pdo->lastInsertId();
    }

    public function getRegularizations(string $status, string $role, ?int $userId, ?int $deptId): array
    {
        $cond   = '';
        $params = [$status];

        if ($role === 'team_lead' && $userId) {
            $cond     = 'AND u.reporting_to = ?';
            $params[] = $userId;
        } elseif ($role === 'manager' && $deptId) {
            $cond     = 'AND u.department_id = ?';
            $params[] = $deptId;
        }

        $stmt = $this->pdo->prepare("
            SELECT ar.*, u.first_name, u.last_name, u.employee_id, u.profile_photo
            FROM attendance_regularization ar
            JOIN users u ON ar.user_id = u.id
            WHERE ar.status = ? $cond
            ORDER BY ar.created_at DESC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function findRegularization(int $id): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT * FROM attendance_regularization WHERE id = ? AND status = "pending"'
        );
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function approveRegularization(int $id, int $approverId): void
    {
        $this->pdo->prepare('
            UPDATE attendance_regularization
            SET status = "approved", approved_by = ?, approved_at = NOW()
            WHERE id = ?
        ')->execute([$approverId, $id]);
    }

    public function rejectRegularization(int $id, int $approverId, string $reason): void
    {
        $this->pdo->prepare('
            UPDATE attendance_regularization
            SET status = "rejected", rejection_reason = ?, approved_by = ?, approved_at = NOW()
            WHERE id = ?
        ')->execute([$reason, $approverId, $id]);
    }

    public function upsertFromRegularization(array $req): void
    {
        $hours  = calculateWorkingHours($req['requested_punch_in'], $req['requested_punch_out']);
        $isLate = !isFullDayPunch($req['requested_punch_in']) ? 1 : 0;
        $status = isFullDayPunch($req['requested_punch_in']) ? 'present' : 'half_day';

        $stmt = $this->pdo->prepare('SELECT id FROM attendance WHERE user_id = ? AND date = ?');
        $stmt->execute([$req['user_id'], $req['date']]);
        $existing = $stmt->fetch();

        if ($existing) {
            $this->pdo->prepare('
                UPDATE attendance
                SET punch_in = ?, punch_out = ?, working_hours = ?, status = ?,
                    is_late = ?, is_regularized = 1, updated_at = NOW()
                WHERE id = ?
            ')->execute([
                $req['requested_punch_in'], $req['requested_punch_out'],
                $hours, $status, $isLate, $existing['id'],
            ]);
        } else {
            $this->pdo->prepare('
                INSERT INTO attendance
                (user_id, date, punch_in, punch_out, working_hours, status,
                 is_late, is_regularized, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())
            ')->execute([
                $req['user_id'], $req['date'],
                $req['requested_punch_in'], $req['requested_punch_out'],
                $hours, $status, $isLate,
            ]);
        }
    }

    // ─── Signaling Broadcast ──────────────────────────────────────────────────

    public function getAttendanceForBroadcast(int $userId, string $date): ?array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.id, u.employee_id, u.first_name, u.last_name,
                   u.designation, d.name as department_name,
                   a.punch_in, a.punch_out, a.status, a.working_hours
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN attendance a ON a.user_id = u.id AND a.date = ?
            WHERE u.id = ?
        ');
        $stmt->execute([$date, $userId]);
        return $stmt->fetch() ?: null;
    }

    // ─── Auto Punch-Out ───────────────────────────────────────────────────────

    /** Plain rows for cron — no user join needed. */
    public function getUnpunchedOut(string $date): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, user_id, punch_in FROM attendance
             WHERE date = ? AND punch_in IS NOT NULL AND punch_out IS NULL'
        );
        $stmt->execute([$date]);
        return $stmt->fetchAll();
    }

    /** Rows with user email/name for HR-triggered punch-out + warning emails. */
    public function getUnpunchedOutWithUsers(string $date): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT a.id, a.user_id, a.punch_in,
                    u.email, u.first_name, u.last_name, u.employee_id
             FROM attendance a
             JOIN users u ON u.id = a.user_id
             WHERE a.date = ? AND a.punch_in IS NOT NULL AND a.punch_out IS NULL'
        );
        $stmt->execute([$date]);
        return $stmt->fetchAll();
    }
}
