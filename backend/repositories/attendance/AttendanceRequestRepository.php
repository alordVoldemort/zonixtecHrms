<?php
/**
 * AttendanceRequestRepository
 * All PDO queries for missed-punch requests, half-day requests, and their approvals.
 */
class AttendanceRequestRepository extends BaseRepository
{
    /** Only these two tables may be named dynamically. */
    private const ALLOWED_TABLES = ['missed_punch_requests', 'half_day_requests'];

    private function assertTable(string $table): void
    {
        if (!in_array($table, self::ALLOWED_TABLES, true)) {
            throw new \InvalidArgumentException("Invalid table: $table");
        }
    }

    // ─── HR Identifier ───────────────────────────────────────────────────────

    public function getHrId(): ?int
    {
        $stmt = $this->pdo->prepare(
            "SELECT id FROM users WHERE role = 'hr_admin' AND status = 'active' LIMIT 1"
        );
        $stmt->execute();
        $hr = $stmt->fetch();
        if ($hr) return (int) $hr['id'];

        $stmt = $this->pdo->prepare(
            "SELECT id FROM users WHERE role = 'super_admin' AND status = 'active' LIMIT 1"
        );
        $stmt->execute();
        $sa = $stmt->fetch();
        return $sa ? (int) $sa['id'] : null;
    }

    // ─── Notifications ────────────────────────────────────────────────────────

    public function insertNotification(
        int    $recipientId,
        string $type,
        string $title,
        string $message,
        string $refType,
        int    $refId
    ): void {
        $this->pdo->prepare('
            INSERT INTO notifications
            (user_id, type, title, message, reference_type, reference_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        ')->execute([$recipientId, $type, $title, $message, $refType, $refId]);
    }

    // ─── Employee: read ───────────────────────────────────────────────────────

    public function getOwnMissedPunchRequests(int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT mpr.*,
                   CONCAT(rv.first_name," ",rv.last_name) AS reviewer_name
            FROM missed_punch_requests mpr
            LEFT JOIN users rv ON mpr.reviewed_by = rv.id
            WHERE mpr.user_id = ?
            ORDER BY mpr.created_at DESC
            LIMIT 100
        ');
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public function getOwnHalfDayRequests(int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT hdr.*,
                   CONCAT(rv.first_name," ",rv.last_name) AS reviewer_name
            FROM half_day_requests hdr
            LEFT JOIN users rv ON hdr.reviewed_by = rv.id
            WHERE hdr.user_id = ?
            ORDER BY hdr.created_at DESC
            LIMIT 100
        ');
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public function findOwnRequest(string $table, int $id, int $userId): ?array
    {
        $this->assertTable($table);
        $stmt = $this->pdo->prepare("SELECT * FROM $table WHERE id = ? AND user_id = ?");
        $stmt->execute([$id, $userId]);
        return $stmt->fetch() ?: null;
    }

    // ─── Employee: write ──────────────────────────────────────────────────────

    public function hasPendingMissedPunch(int $userId, string $date, string $type): bool
    {
        $stmt = $this->pdo->prepare('
            SELECT id FROM missed_punch_requests
            WHERE user_id = ? AND request_date = ? AND request_type = ? AND status = "pending"
        ');
        $stmt->execute([$userId, $date, $type]);
        return (bool) $stmt->fetch();
    }

    public function insertMissedPunchRequest(
        int     $userId,
        string  $date,
        string  $type,
        ?string $expIn,
        ?string $expOut,
        string  $reason
    ): int {
        $this->pdo->prepare('
            INSERT INTO missed_punch_requests
            (user_id, request_date, request_type, expected_punch_in, expected_punch_out, reason, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, "pending", NOW())
        ')->execute([$userId, $date, $type, $expIn, $expOut, $reason]);
        return (int) $this->pdo->lastInsertId();
    }

    public function hasActiveHalfDayRequest(int $userId, string $date): bool
    {
        $stmt = $this->pdo->prepare('
            SELECT id FROM half_day_requests
            WHERE user_id = ? AND request_date = ? AND status != "rejected"
        ');
        $stmt->execute([$userId, $date]);
        return (bool) $stmt->fetch();
    }

    public function insertHalfDayRequest(int $userId, string $date, string $halfType, string $reason): int
    {
        $this->pdo->prepare('
            INSERT INTO half_day_requests
            (user_id, request_date, half_type, reason, status, created_at)
            VALUES (?, ?, ?, ?, "pending", NOW())
        ')->execute([$userId, $date, $halfType, $reason]);
        return (int) $this->pdo->lastInsertId();
    }

    public function deleteRequest(string $table, int $id): void
    {
        $this->assertTable($table);
        $this->pdo->prepare("DELETE FROM $table WHERE id = ?")->execute([$id]);
    }

    // ─── HR: list ─────────────────────────────────────────────────────────────

    public function getAllMissedPunchRequests(string $status): array
    {
        $params = [];
        $where  = '1=1';
        if ($status !== 'all') {
            $where    = 'mpr.status = ?';
            $params[] = $status;
        }
        $stmt = $this->pdo->prepare("
            SELECT mpr.*,
                   'missed_punch' AS request_category,
                   CONCAT(u.first_name,' ',u.last_name) AS employee_name,
                   u.employee_id, d.name AS department, u.designation,
                   CONCAT(rv.first_name,' ',rv.last_name) AS reviewer_name
            FROM missed_punch_requests mpr
            JOIN  users u ON mpr.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN users rv ON mpr.reviewed_by = rv.id
            WHERE $where
            ORDER BY mpr.created_at DESC
            LIMIT 200
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getAllHalfDayRequests(string $status): array
    {
        $params = [];
        $where  = '1=1';
        if ($status !== 'all') {
            $where    = 'hdr.status = ?';
            $params[] = $status;
        }
        $stmt = $this->pdo->prepare("
            SELECT hdr.*,
                   'half_day' AS request_category,
                   CONCAT(u.first_name,' ',u.last_name) AS employee_name,
                   u.employee_id, d.name AS department, u.designation,
                   CONCAT(rv.first_name,' ',rv.last_name) AS reviewer_name
            FROM half_day_requests hdr
            JOIN  users u ON hdr.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN users rv ON hdr.reviewed_by = rv.id
            WHERE $where
            ORDER BY hdr.created_at DESC
            LIMIT 200
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getStats(): array
    {
        $stats = [];
        $pairs = [
            'missed_punch' => 'missed_punch_requests',
            'half_day'     => 'half_day_requests',
        ];
        foreach ($pairs as $key => $table) {
            foreach (['pending', 'approved', 'rejected'] as $s) {
                $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM $table WHERE status = ?");
                $stmt->execute([$s]);
                $stats[$key][$s] = (int) $stmt->fetchColumn();
            }
        }
        return $stats;
    }

    // ─── Approval: pending lookups ────────────────────────────────────────────

    public function findPendingRequest(string $table, int $id): ?array
    {
        $this->assertTable($table);
        $stmt = $this->pdo->prepare("SELECT * FROM $table WHERE id = ? AND status = 'pending'");
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findPendingMissedPunch(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM missed_punch_requests WHERE id = ? AND status = "pending"');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findPendingHalfDay(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM half_day_requests WHERE id = ? AND status = "pending"');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    // ─── Approval: status updates ─────────────────────────────────────────────

    public function approveMissedPunchRequest(int $id, int $reviewerId, string $note): void
    {
        $this->pdo->prepare('
            UPDATE missed_punch_requests
            SET status = "approved", reviewed_by = ?, review_note = ?, reviewed_at = NOW()
            WHERE id = ?
        ')->execute([$reviewerId, $note, $id]);
    }

    public function approveHalfDayRequest(int $id, int $reviewerId, string $note, string $outcome, float $actualHours): void
    {
        $this->pdo->prepare('
            UPDATE half_day_requests
            SET status = "approved", reviewed_by = ?, review_note = ?,
                reviewed_at = NOW(), outcome = ?, actual_hours = ?
            WHERE id = ?
        ')->execute([$reviewerId, $note, $outcome, round($actualHours, 2), $id]);
    }

    public function rejectRequest(string $table, int $id, int $reviewerId, string $note): void
    {
        $this->assertTable($table);
        $this->pdo->prepare("
            UPDATE $table
            SET status = 'rejected', reviewed_by = ?, review_note = ?, reviewed_at = NOW()
            WHERE id = ?
        ")->execute([$reviewerId, $note, $id]);
    }

    // ─── Attendance record helpers ────────────────────────────────────────────

    public function findAttendance(int $userId, string $date): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM attendance WHERE user_id = ? AND date = ?');
        $stmt->execute([$userId, $date]);
        return $stmt->fetch() ?: null;
    }

    public function updateAttendanceForMissedPunch(int $id, ?string $punchIn, ?string $punchOut, string $status): void
    {
        $this->pdo->prepare('
            UPDATE attendance
            SET punch_in = ?, punch_out = ?, status = ?, is_regularized = 1,
                notes = "Punch time updated — Approved by HR", updated_at = NOW()
            WHERE id = ?
        ')->execute([$punchIn, $punchOut, $status, $id]);
    }

    public function insertAttendanceForMissedPunch(int $userId, string $date, ?string $punchIn, ?string $punchOut, string $status): void
    {
        $this->pdo->prepare('
            INSERT INTO attendance (user_id, date, punch_in, punch_out, status, is_regularized, notes, created_at)
            VALUES (?, ?, ?, ?, ?, 1, "Punch time added — Approved by HR", NOW())
        ')->execute([$userId, $date, $punchIn, $punchOut, $status]);
    }

    public function updateAttendanceStatus(int $id, string $status): void
    {
        $this->pdo->prepare('UPDATE attendance SET status = ?, updated_at = NOW() WHERE id = ?')
            ->execute([$status, $id]);
    }

    public function insertHalfDayAttendance(int $userId, string $date): void
    {
        $this->pdo->prepare('
            INSERT INTO attendance (user_id, date, status, created_at) VALUES (?, ?, "half_day", NOW())
        ')->execute([$userId, $date]);
    }

    public function deductUnpaidLeave(int $userId, int $year): void
    {
        $this->pdo->prepare('
            UPDATE leave_balance SET unpaid_used = unpaid_used + 1 WHERE user_id = ? AND year = ?
        ')->execute([$userId, $year]);
    }
}
