<?php

class TaskRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // List / count
    // -------------------------------------------------------------------------

    public function countTasks(array $conditions, array $params): int
    {
        $where = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt  = $this->pdo->prepare("SELECT COUNT(*) FROM tasks t LEFT JOIN users u ON t.assigned_to = u.id $where");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function listTasks(array $conditions, array $params, int $page, int $perPage): array
    {
        $where  = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $offset = ($page - 1) * $perPage;
        $stmt   = $this->pdo->prepare("
            SELECT t.*,
                   ua.first_name AS assigned_first_name, ua.last_name AS assigned_last_name,
                   uc.first_name AS creator_first_name,  uc.last_name AS creator_last_name
            FROM tasks t
            LEFT JOIN users ua ON t.assigned_to = ua.id
            LEFT JOIN users uc ON t.created_by  = uc.id
            LEFT JOIN users u  ON t.assigned_to = u.id
            $where
            ORDER BY t.due_date ASC, t.priority DESC
            LIMIT $perPage OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Single task
    // -------------------------------------------------------------------------

    public function findById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM tasks WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findWithUsers(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT t.*,
                   ua.first_name AS assigned_first_name, ua.last_name AS assigned_last_name, ua.email AS assigned_email,
                   uc.first_name AS creator_first_name,  uc.last_name AS creator_last_name
            FROM tasks t
            LEFT JOIN users ua ON t.assigned_to = ua.id
            LEFT JOIN users uc ON t.created_by  = uc.id
            WHERE t.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Create / update / delete
    // -------------------------------------------------------------------------

    public function createTask(array $data): int
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO tasks
            (project_id, title, description, assigned_to, created_by, priority,
             due_date, estimated_hours, parent_task_id, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "pending", NOW(), NOW())
        ');
        $stmt->execute([
            $data['project_id']      ?? null,
            $data['title'],
            $data['description'],
            $data['assigned_to'],
            $data['created_by'],
            $data['priority'],
            $data['due_date'],
            $data['estimated_hours'] ?? null,
            $data['parent_task_id']  ?? null,
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function updateTask(int $id, array $data): void
    {
        $updates = [];
        $params  = [];
        foreach ($data as $field => $value) {
            $updates[] = "$field = ?";
            $params[]  = $value;
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $id;

        $this->pdo->prepare('UPDATE tasks SET ' . implode(', ', $updates) . ' WHERE id = ?')
                  ->execute($params);
    }

    public function deleteTask(int $id): void
    {
        $this->pdo->prepare('DELETE FROM task_comments WHERE task_id = ?')->execute([$id]);
        $this->pdo->prepare('DELETE FROM tasks WHERE id = ?')->execute([$id]);
    }

    public function updateTaskStatus(int $id, string $status, bool $setStarted = false, bool $setCompleted = false, ?string $remarks = null): void
    {
        $updates = ['status = ?', 'updated_at = NOW()'];
        $params  = [$status];

        if ($setStarted)             { $updates[] = 'started_at = NOW()'; }
        if ($setCompleted)           { $updates[] = 'completed_at = NOW()'; }
        if ($remarks !== null)       { $updates[] = 'remarks = ?'; $params[] = $remarks; }

        $params[] = $id;
        $this->pdo->prepare('UPDATE tasks SET ' . implode(', ', $updates) . ' WHERE id = ?')
                  ->execute($params);
    }

    public function markStarted(int $id): void
    {
        $this->pdo->prepare('UPDATE tasks SET started_at = NOW(), status = "in_progress", updated_at = NOW() WHERE id = ?')
                  ->execute([$id]);
    }

    public function markCompleted(int $id): void
    {
        $this->pdo->prepare('UPDATE tasks SET completed_at = NOW(), updated_at = NOW() WHERE id = ?')
                  ->execute([$id]);
    }

    public function addTimeSpent(int $id, int $minutes): void
    {
        $this->pdo->prepare('UPDATE tasks SET time_spent_minutes = time_spent_minutes + ?, updated_at = NOW() WHERE id = ?')
                  ->execute([$minutes, $id]);
    }

    // -------------------------------------------------------------------------
    // Project / team member helpers
    // -------------------------------------------------------------------------

    public function isReportee(int $userId, int $teamLeadId): bool
    {
        $stmt = $this->pdo->prepare('SELECT id FROM users WHERE id = ? AND reporting_to = ?');
        $stmt->execute([$userId, $teamLeadId]);
        return (bool) $stmt->fetch();
    }

    public function ensureProjectMember(int $projectId, int $userId): void
    {
        $stmt = $this->pdo->prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ? AND is_active = 1');
        $stmt->execute([$projectId, $userId]);
        if (!$stmt->fetch()) {
            $this->pdo->prepare('
                INSERT INTO project_members (project_id, user_id, role, joined_at)
                VALUES (?, ?, "member", NOW())
                ON DUPLICATE KEY UPDATE is_active = 1, removed_at = NULL
            ')->execute([$projectId, $userId]);
        }
    }

    public function getProjectName(int $projectId): string
    {
        $stmt = $this->pdo->prepare('SELECT name FROM projects WHERE id = ?');
        $stmt->execute([$projectId]);
        return (string) ($stmt->fetchColumn() ?: '');
    }

    public function findUserById(int $userId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT first_name, last_name, email FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Comments
    // -------------------------------------------------------------------------

    public function addComment(int $taskId, int $userId, string $comment): int
    {
        $stmt = $this->pdo->prepare('INSERT INTO task_comments (task_id, user_id, comment, created_at) VALUES (?, ?, ?, NOW())');
        $stmt->execute([$taskId, $userId, $comment]);
        return (int) $this->pdo->lastInsertId();
    }

    public function getComments(int $taskId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT tc.*, u.first_name, u.last_name
            FROM task_comments tc
            JOIN users u ON tc.user_id = u.id
            WHERE tc.task_id = ?
            ORDER BY tc.created_at ASC
        ');
        $stmt->execute([$taskId]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Assigned / created lists
    // -------------------------------------------------------------------------

    public function getAssignedTasks(int $userId, ?string $status): array
    {
        $sql    = 'SELECT t.*, uc.first_name AS creator_first_name, uc.last_name AS creator_last_name
                   FROM tasks t LEFT JOIN users uc ON t.created_by = uc.id WHERE t.assigned_to = ?';
        $params = [$userId];
        if ($status) { $sql .= ' AND t.status = ?'; $params[] = $status; }
        $sql .= ' ORDER BY t.due_date ASC, t.priority DESC';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getCreatedTasks(int $userId, ?string $status): array
    {
        $sql    = 'SELECT t.*, ua.first_name AS assigned_first_name, ua.last_name AS assigned_last_name, ua.profile_photo AS assigned_profile_photo
                   FROM tasks t LEFT JOIN users ua ON t.assigned_to = ua.id WHERE t.created_by = ?';
        $params = [$userId];
        if ($status) { $sql .= ' AND t.status = ?'; $params[] = $status; }
        $sql .= ' ORDER BY t.due_date ASC';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Stats
    // -------------------------------------------------------------------------

    public function getAssignedStats(int $userId): array
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'pending'    THEN 1 END) AS pending,
                COUNT(CASE WHEN status = 'in_progress' THEN 1 END) AS in_progress,
                COUNT(CASE WHEN status = 'completed'  THEN 1 END) AS completed,
                COUNT(CASE WHEN status = 'overdue'    THEN 1 END) AS overdue,
                COUNT(CASE WHEN due_date < CURDATE() AND status NOT IN ('completed') THEN 1 END) AS past_due
            FROM tasks WHERE assigned_to = ?
        ");
        $stmt->execute([$userId]);
        return $stmt->fetch() ?: [];
    }

    public function getCreatedStats(int $userId): array
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'pending'    THEN 1 END) AS pending,
                COUNT(CASE WHEN status = 'in_progress' THEN 1 END) AS in_progress,
                COUNT(CASE WHEN status = 'completed'  THEN 1 END) AS completed
            FROM tasks WHERE created_by = ?
        ");
        $stmt->execute([$userId]);
        return $stmt->fetch() ?: [];
    }

    // -------------------------------------------------------------------------
    // Notifications / activity
    // -------------------------------------------------------------------------

    public function createNotification(int $userId, string $type, string $title, string $message, int $taskId): void
    {
        $this->pdo->prepare('
            INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id, created_at)
            VALUES (?, ?, ?, ?, "task", ?, NOW())
        ')->execute([$userId, $type, $title, $message, $taskId]);
    }

    public function logActivity(int $taskId, int $userId, string $action, ?string $oldValue = null, ?string $newValue = null, ?string $description = null): void
    {
        $this->pdo->prepare('
            INSERT INTO task_activity_log (task_id, user_id, action, old_value, new_value, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        ')->execute([$taskId, $userId, $action, $oldValue, $newValue, $description]);
    }

    // -------------------------------------------------------------------------
    // Time tracking
    // -------------------------------------------------------------------------

    public function getActiveTimer(int $taskId, int $userId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM task_time_logs WHERE task_id = ? AND user_id = ? AND end_time IS NULL ORDER BY start_time DESC LIMIT 1');
        $stmt->execute([$taskId, $userId]);
        return $stmt->fetch();
    }

    public function getActiveTimerForUser(int $userId): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT ttl.*, t.title AS task_title, t.id AS task_id
            FROM task_time_logs ttl
            JOIN tasks t ON ttl.task_id = t.id
            WHERE ttl.user_id = ? AND ttl.end_time IS NULL
            ORDER BY ttl.start_time DESC LIMIT 1
        ');
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    public function startTimerLog(int $taskId, int $userId): int
    {
        $this->pdo->prepare('INSERT INTO task_time_logs (task_id, user_id, start_time, created_at) VALUES (?, ?, NOW(), NOW())')
                  ->execute([$taskId, $userId]);
        return (int) $this->pdo->lastInsertId();
    }

    public function stopTimerLog(int $logId, int $durationMinutes, ?string $description): void
    {
        $this->pdo->prepare('UPDATE task_time_logs SET end_time = NOW(), duration_minutes = ?, description = ?, updated_at = NOW() WHERE id = ?')
                  ->execute([$durationMinutes, $description, $logId]);
    }

    public function insertManualTimeEntry(int $taskId, int $userId, string $startTime, int $durationMinutes, ?string $description): int
    {
        $this->pdo->prepare('
            INSERT INTO task_time_logs (task_id, user_id, start_time, end_time, duration_minutes, description, created_at)
            VALUES (?, ?, ?, DATE_ADD(?, INTERVAL ? MINUTE), ?, ?, NOW())
        ')->execute([$taskId, $userId, $startTime, $startTime, $durationMinutes, $durationMinutes, $description]);
        return (int) $this->pdo->lastInsertId();
    }

    public function getTimeLogs(int $taskId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT ttl.*, CONCAT(u.first_name, " ", u.last_name) AS user_name
            FROM task_time_logs ttl
            JOIN users u ON ttl.user_id = u.id
            WHERE ttl.task_id = ?
            ORDER BY ttl.start_time DESC
        ');
        $stmt->execute([$taskId]);
        return $stmt->fetchAll();
    }

    public function getActivityLogs(int $taskId, int $limit = 50): array
    {
        $stmt = $this->pdo->prepare("
            SELECT tal.*, CONCAT(u.first_name, ' ', u.last_name) AS user_name
            FROM task_activity_log tal
            JOIN users u ON tal.user_id = u.id
            WHERE tal.task_id = ?
            ORDER BY tal.created_at DESC
            LIMIT $limit
        ");
        $stmt->execute([$taskId]);
        return $stmt->fetchAll();
    }
}
