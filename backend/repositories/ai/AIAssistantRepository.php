<?php

class AIAssistantRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // Reports
    // -------------------------------------------------------------------------

    public function insertReport(int $userId, array $data, string $sentiment, float $productivityScore, string $suggestions): int
    {
        $this->pdo->prepare('
            INSERT INTO ai_employee_reports
            (user_id, task_id, project_id, report_text, current_status, progress_percentage,
             has_issue, issue_description, issue_severity, ai_sentiment, ai_productivity_score, ai_suggestions)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ')->execute([
            $userId,
            $data['task_id']    ?? null,
            $data['project_id'] ?? null,
            $data['report_text'],
            $data['current_status'],
            $data['progress_percentage'] ?? 0,
            (!empty($data['has_issue'])) ? 1 : 0,
            $data['issue_description'] ?? null,
            $data['issue_severity']    ?? null,
            $sentiment,
            $productivityScore,
            $suggestions,
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function getPreviousReport(int $userId, int $taskId): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT progress_percentage FROM ai_employee_reports
            WHERE user_id = ? AND task_id = ? ORDER BY reported_at DESC LIMIT 1
        ');
        $stmt->execute([$userId, $taskId]);
        return $stmt->fetch();
    }

    public function getTaskWithTimeStats(int $taskId, int $userId): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT t.*,
                   (SELECT COUNT(*) FROM task_time_logs WHERE task_id = t.id AND user_id = ?) AS time_entries,
                   (SELECT SUM(hours_spent) FROM task_time_logs WHERE task_id = t.id AND user_id = ?) AS total_hours_spent
            FROM tasks t WHERE t.id = ?
        ');
        $stmt->execute([$userId, $userId, $taskId]);
        return $stmt->fetch();
    }

    public function getReportsOverview(string $date): array
    {
        $stmt = $this->pdo->prepare('
            SELECT r.*, CONCAT(u.first_name, " ", u.last_name) AS employee_name,
                   u.role, u.department_id, d.name AS department_name
            FROM ai_employee_reports r
            JOIN users u ON r.user_id = u.id
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE DATE(r.reported_at) = ?
            ORDER BY r.reported_at DESC
        ');
        $stmt->execute([$date]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Issues
    // -------------------------------------------------------------------------

    public function getTaskById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM tasks WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function insertIssue(int $userId, array $data, array $task, int $timeExt, ?string $originalDeadline, ?string $extendedDeadline, ?string $solution, array $similarIssues, int $estimatedResTime): int
    {
        $this->pdo->prepare('
            INSERT INTO ai_issue_tracking
            (user_id, task_id, project_id, issue_title, issue_description, issue_type, severity,
             original_deadline, extended_deadline, time_extension_minutes, auto_extension_applied,
             ai_suggested_solution, ai_similar_issues, ai_estimated_resolution_time, acknowledged_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, NOW())
        ')->execute([
            $userId,
            $data['task_id'],
            $task['project_id'] ?? null,
            $data['issue_title'],
            $data['issue_description'],
            $data['issue_type'],
            $data['severity'],
            $originalDeadline,
            $extendedDeadline,
            $timeExt,
            $solution,
            json_encode($similarIssues),
            $estimatedResTime,
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function extendTaskDeadline(int $taskId, string $newDeadline): void
    {
        $this->pdo->prepare('UPDATE tasks SET due_date = ? WHERE id = ?')->execute([$newDeadline, $taskId]);
    }

    public function getIssueForUser(int $id, int $userId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM ai_issue_tracking WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        return $stmt->fetch();
    }

    public function resolveIssue(int $id, int $userId, array $data): void
    {
        $this->pdo->prepare('
            UPDATE ai_issue_tracking
            SET status = "resolved", resolution_description = ?, resolution_steps = ?,
                lessons_learned = ?, resolved_at = NOW(), resolved_by = ?
            WHERE id = ?
        ')->execute([
            $data['resolution_description'],
            $data['resolution_steps'],
            $data['lessons_learned'] ?? null,
            $userId,
            $id,
        ]);
    }

    public function createIssueFromReport(int $userId, array $data, int $reportId): void
    {
        $this->pdo->prepare('
            INSERT INTO ai_issue_tracking
            (user_id, task_id, project_id, report_id, issue_title, issue_description, issue_type, severity, acknowledged_at)
            VALUES (?, ?, ?, ?, "Issue from Report", ?, "other", ?, NOW())
        ')->execute([
            $userId,
            $data['task_id']       ?? null,
            $data['project_id']    ?? null,
            $reportId,
            $data['issue_description'],
            $data['issue_severity'] ?? 'medium',
        ]);
    }

    public function findSimilarIssues(string $description): array
    {
        $keywords = array_slice(str_word_count(strtolower($description), 1), 0, 3);

        $stmt = $this->pdo->prepare('
            SELECT id, issue_title, resolution_description
            FROM ai_issue_tracking
            WHERE status = "resolved"
            AND (LOWER(issue_description) LIKE ? OR LOWER(issue_description) LIKE ? OR LOWER(issue_description) LIKE ?)
            LIMIT 3
        ');
        $stmt->execute([
            '%' . ($keywords[0] ?? '') . '%',
            '%' . ($keywords[1] ?? '') . '%',
            '%' . ($keywords[2] ?? '') . '%',
        ]);
        return $stmt->fetchAll();
    }

    public function getMyIssues(int $userId, string $status): array
    {
        $sql    = 'SELECT i.*, t.title AS task_title FROM ai_issue_tracking i LEFT JOIN tasks t ON i.task_id = t.id WHERE i.user_id = ?';
        $params = [$userId];

        if ($status === 'active') {
            $sql .= ' AND i.status IN ("reported","acknowledged","investigating")';
        } elseif ($status !== 'all') {
            $sql .= ' AND i.status = ?';
            $params[] = $status;
        }

        $sql .= ' ORDER BY CASE i.severity WHEN "critical" THEN 1 WHEN "high" THEN 2
                  WHEN "medium" THEN 3 WHEN "low" THEN 4 END, i.reported_at DESC';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getAllIssues(): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM vw_active_issues');
        $stmt->execute();
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Conversations
    // -------------------------------------------------------------------------

    public function logConversation(int $userId, string $sessionId, string $messageType, string $messageText, string $contextType, ?int $taskId, ?int $issueId, ?int $reportId): void
    {
        $this->pdo->prepare('
            INSERT INTO ai_bot_conversations
            (user_id, session_id, message_type, message_text, context_type, task_id, issue_id, report_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ')->execute([$userId, $sessionId, $messageType, $messageText, $contextType, $taskId, $issueId, $reportId]);
    }

    public function getConversations(int $userId, int $limit, ?string $sessionId): array
    {
        $sql    = 'SELECT * FROM ai_bot_conversations WHERE user_id = ?';
        $params = [$userId];
        if ($sessionId) { $sql .= ' AND session_id = ?'; $params[] = $sessionId; }
        $sql .= ' ORDER BY created_at DESC LIMIT ' . $limit;
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Insights
    // -------------------------------------------------------------------------

    public function getInsights(int $userId): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM ai_productivity_insights WHERE user_id = ? AND is_dismissed = 0 ORDER BY created_at DESC LIMIT 10');
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public function markInsightRead(int $id, int $userId): void
    {
        $this->pdo->prepare('UPDATE ai_productivity_insights SET is_read = 1 WHERE id = ? AND user_id = ?')->execute([$id, $userId]);
    }

    public function createInsight(int $userId, string $type, string $title, string $description): void
    {
        $this->pdo->prepare('
            INSERT INTO ai_productivity_insights (user_id, insight_type, title, description, period_start, period_end)
            VALUES (?, ?, ?, ?, CURDATE(), CURDATE())
        ')->execute([$userId, $type, $title, $description]);
    }

    // -------------------------------------------------------------------------
    // Notifications / AI task generation
    // -------------------------------------------------------------------------

    public function notifyManager(int $managerId, string $message, int $issueId): void
    {
        $this->pdo->prepare('
            INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id, created_at)
            VALUES (?, "issue_reported", "Employee Issue Reported", ?, "issue", ?, NOW())
        ')->execute([$managerId, $message, $issueId]);
    }

    public function getAvailableTeamMembers(): array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.id, CONCAT(u.first_name, " ", u.last_name) AS name, u.role,
                   u.designation, d.name AS department,
                   GROUP_CONCAT(DISTINCT s.skill_name) AS skills,
                   COALESCE(SUM(CASE WHEN t.status IN ("pending","in_progress") THEN 1 ELSE 0 END), 0) AS active_tasks,
                   (COALESCE(SUM(CASE WHEN t.status IN ("pending","in_progress") THEN 1 ELSE 0 END), 0) / 10 * 100) AS workload_percentage
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN user_skills s ON u.id = s.user_id
            LEFT JOIN tasks t ON u.id = t.assigned_to AND t.status IN ("pending","in_progress")
            WHERE u.status = "active" AND u.role IN ("intern","employee","team_lead","manager")
            GROUP BY u.id ORDER BY workload_percentage ASC LIMIT 20
        ');
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public function insertGeneratedTask(int $projectId, array $task, ?int $assignedTo, int $createdBy): int
    {
        $this->pdo->prepare('
            INSERT INTO tasks (project_id, title, description, assigned_to, priority, estimated_hours, due_date, status, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, "pending", ?)
        ')->execute([
            $projectId,
            $task['title'],
            $task['description'] ?? '',
            $assignedTo,
            $task['priority'] ?? 'medium',
            $task['estimated_hours'] ?? 8,
            $task['due_date'] ?? null,
            $createdBy,
        ]);
        return (int) $this->pdo->lastInsertId();
    }
}
