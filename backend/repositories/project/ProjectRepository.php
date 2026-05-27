<?php

/**
 * Project Repository
 *
 * All SQL for projects, project_members, project_milestones,
 * task_auto_schedule, tasks, and related joins.
 */
class ProjectRepository extends BaseRepository
{

    // -------------------------------------------------------------------------
    // Projects — list / count
    // -------------------------------------------------------------------------

    public function countProjects(array $conditions, array $params): int
    {
        $where = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt  = $this->pdo->prepare("SELECT COUNT(*) FROM projects p $where");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function listProjects(array $conditions, array $params, int $page, int $perPage): array
    {
        $where  = !empty($conditions) ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $offset = ($page - 1) * $perPage;
        $stmt   = $this->pdo->prepare("
            SELECT p.*,
                   d.name AS department_name,
                   CONCAT(uc.first_name, ' ', uc.last_name) AS created_by_name,
                   CONCAT(um.first_name, ' ', um.last_name) AS manager_name,
                   (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id AND pm.is_active = 1)              AS team_count,
                   (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id)                                               AS total_tasks,
                   (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed')                   AS completed_tasks
            FROM projects p
            LEFT JOIN departments d  ON p.department_id = d.id
            LEFT JOIN users uc ON p.created_by = uc.id
            LEFT JOIN users um ON p.project_manager_id = um.id
            $where
            ORDER BY p.created_at DESC
            LIMIT $perPage OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Projects — single
    // -------------------------------------------------------------------------

    public function findById(int $id): array|false
    {
        $stmt = $this->pdo->prepare('
            SELECT p.*,
                   d.name AS department_name,
                   CONCAT(uc.first_name, \' \', uc.last_name) AS created_by_name,
                   CONCAT(um.first_name, \' \', um.last_name) AS manager_name
            FROM projects p
            LEFT JOIN departments d  ON p.department_id = d.id
            LEFT JOIN users uc ON p.created_by = uc.id
            LEFT JOIN users um ON p.project_manager_id = um.id
            WHERE p.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function findRaw(int $id): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM projects WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch();
    }

    public function codeExists(string $code): bool
    {
        $stmt = $this->pdo->prepare('SELECT id FROM projects WHERE code = ?');
        $stmt->execute([$code]);
        return (bool) $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Projects — create / update / delete
    // -------------------------------------------------------------------------

    public function createProject(array $data): int
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO projects
            (name, description, code, department_id, created_by, project_manager_id,
             start_date, end_date, estimated_hours, priority, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "planning", NOW())
        ');
        $stmt->execute([
            $data['name'],
            $data['description']        ?? null,
            strtoupper($data['code']),
            $data['department_id']      ?? null,
            $data['created_by'],
            $data['project_manager_id'] ?? $data['created_by'],
            $data['start_date'],
            $data['end_date']           ?? null,
            $data['estimated_hours']    ?? 0,
            $data['priority']           ?? 'medium',
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    public function updateProject(int $id, array $data): void
    {
        $updates = [];
        $params  = [];
        foreach ($data as $field => $value) {
            $updates[] = "$field = ?";
            $params[]  = $value;
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $id;

        $stmt = $this->pdo->prepare('UPDATE projects SET ' . implode(', ', $updates) . ' WHERE id = ?');
        $stmt->execute($params);
    }

    public function setProjectManager(int $projectId, int $managerId): void
    {
        $stmt = $this->pdo->prepare('UPDATE projects SET project_manager_id = ? WHERE id = ?');
        $stmt->execute([$managerId, $projectId]);
    }

    public function deleteProject(int $id): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM projects WHERE id = ?');
        $stmt->execute([$id]);
    }

    // -------------------------------------------------------------------------
    // Project members
    // -------------------------------------------------------------------------

    public function getProjectMembers(int $projectId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT pm.*, u.employee_id, CONCAT(u.first_name, \' \', u.last_name) AS name,
                   u.designation, u.profile_photo
            FROM project_members pm
            JOIN users u ON pm.user_id = u.id
            WHERE pm.project_id = ? AND pm.is_active = 1
            ORDER BY pm.role, pm.joined_at
        ');
        $stmt->execute([$projectId]);
        return $stmt->fetchAll();
    }

    public function isMember(int $projectId, int $userId): bool
    {
        $stmt = $this->pdo->prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ? AND is_active = 1');
        $stmt->execute([$projectId, $userId]);
        return (bool) $stmt->fetch();
    }

    public function getMemberRecord(int $projectId, int $userId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT id, is_active, role FROM project_members WHERE project_id = ? AND user_id = ?');
        $stmt->execute([$projectId, $userId]);
        return $stmt->fetch();
    }

    public function isPrivilegedMember(int $projectId, int $userId): bool
    {
        $stmt = $this->pdo->prepare('
            SELECT 1 FROM project_members
            WHERE project_id = ? AND user_id = ? AND role IN ("owner","manager","lead") AND is_active = 1
        ');
        $stmt->execute([$projectId, $userId]);
        return (bool) $stmt->fetch();
    }

    public function addMember(int $projectId, int $userId, string $role): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO project_members (project_id, user_id, role, joined_at)
            VALUES (?, ?, ?, NOW())
        ');
        $stmt->execute([$projectId, $userId, $role]);
    }

    public function reactivateMember(int $memberRecordId, string $role): void
    {
        $stmt = $this->pdo->prepare('
            UPDATE project_members
            SET is_active = 1, role = ?, removed_at = NULL, joined_at = NOW()
            WHERE id = ?
        ');
        $stmt->execute([$role, $memberRecordId]);
    }

    public function upsertMember(int $projectId, int $userId, string $role): void
    {
        $existing = $this->getMemberRecord($projectId, $userId);
        if ($existing) {
            $stmt = $this->pdo->prepare('UPDATE project_members SET role = ?, is_active = 1 WHERE project_id = ? AND user_id = ?');
            $stmt->execute([$role, $projectId, $userId]);
        } else {
            $this->addMember($projectId, $userId, $role);
        }
    }

    public function deactivateMember(int $projectId, int $userId): void
    {
        $stmt = $this->pdo->prepare('
            UPDATE project_members SET is_active = 0, removed_at = NOW()
            WHERE project_id = ? AND user_id = ?
        ');
        $stmt->execute([$projectId, $userId]);
    }

    public function deleteAllMembers(int $projectId): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM project_members WHERE project_id = ?');
        $stmt->execute([$projectId]);
    }

    public function getActiveTeamMembers(int $projectId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT pm.user_id, u.first_name, u.last_name
            FROM project_members pm
            JOIN users u ON pm.user_id = u.id
            WHERE pm.project_id = ? AND pm.is_active = 1 AND pm.role IN ("lead","member")
        ');
        $stmt->execute([$projectId]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Tasks (project scope)
    // -------------------------------------------------------------------------

    public function countProjectTasks(int $projectId): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM tasks WHERE project_id = ?');
        $stmt->execute([$projectId]);
        return (int) $stmt->fetchColumn();
    }

    public function detachTasksFromProject(int $projectId): void
    {
        $stmt = $this->pdo->prepare('UPDATE tasks SET project_id = NULL WHERE project_id = ?');
        $stmt->execute([$projectId]);
    }

    public function getProjectTaskStats(int $projectId): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'pending'    THEN 1 END) AS pending,
                COUNT(CASE WHEN status = 'in_progress' THEN 1 END) AS in_progress,
                COUNT(CASE WHEN status = 'completed'  THEN 1 END) AS completed,
                COUNT(CASE WHEN status = 'overdue' OR (due_date < CURDATE() AND status NOT IN ('completed')) THEN 1 END) AS overdue,
                COALESCE(SUM(time_spent_minutes), 0)  AS total_time_spent,
                COALESCE(SUM(estimated_hours), 0)     AS total_estimated_hours
            FROM tasks WHERE project_id = ?
        ");
        $stmt->execute([$projectId]);
        return $stmt->fetch();
    }

    public function getRecentProjectTasks(int $projectId, int $limit = 10): array
    {
        $stmt = $this->pdo->prepare("
            SELECT t.*, CONCAT(u.first_name, ' ', u.last_name) AS assigned_to_name
            FROM tasks t
            LEFT JOIN users u ON t.assigned_to = u.id
            WHERE t.project_id = ?
            ORDER BY t.updated_at DESC
            LIMIT $limit
        ");
        $stmt->execute([$projectId]);
        return $stmt->fetchAll();
    }

    public function getProjectTasks(int $projectId, array $conditions, array $params): array
    {
        $where = 'WHERE ' . implode(' AND ', $conditions);
        $stmt  = $this->pdo->prepare("
            SELECT t.*,
                   CONCAT(ua.first_name, ' ', ua.last_name) AS assigned_to_name,
                   CONCAT(uc.first_name, ' ', uc.last_name) AS created_by_name
            FROM tasks t
            LEFT JOIN users ua ON t.assigned_to = ua.id
            LEFT JOIN users uc ON t.created_by  = uc.id
            $where
            ORDER BY t.priority DESC, t.due_date ASC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function getPendingProjectTasks(int $projectId): array
    {
        $stmt = $this->pdo->prepare("
            SELECT * FROM tasks
            WHERE project_id = ? AND status != 'completed'
            ORDER BY priority DESC, due_date ASC
        ");
        $stmt->execute([$projectId]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Milestones
    // -------------------------------------------------------------------------

    public function getProjectMilestones(int $projectId): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM project_milestones WHERE project_id = ? ORDER BY due_date ASC');
        $stmt->execute([$projectId]);
        return $stmt->fetchAll();
    }

    public function findMilestone(int $milestoneId, int $projectId): array|false
    {
        $stmt = $this->pdo->prepare('SELECT * FROM project_milestones WHERE id = ? AND project_id = ?');
        $stmt->execute([$milestoneId, $projectId]);
        return $stmt->fetch();
    }

    public function createMilestone(int $projectId, array $data): int
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO project_milestones (project_id, name, description, due_date, status, created_at)
            VALUES (?, ?, ?, ?, "pending", NOW())
        ');
        $stmt->execute([$projectId, $data['name'], $data['description'] ?? null, $data['due_date']]);
        return (int) $this->pdo->lastInsertId();
    }

    public function updateMilestone(int $milestoneId, array $data, bool $markCompleted): void
    {
        $updates = [];
        $params  = [];
        foreach ($data as $field => $value) {
            $updates[] = "$field = ?";
            $params[]  = $value;
        }
        if ($markCompleted) {
            $updates[] = 'completed_at = NOW()';
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $milestoneId;

        $stmt = $this->pdo->prepare('UPDATE project_milestones SET ' . implode(', ', $updates) . ' WHERE id = ?');
        $stmt->execute($params);
    }

    public function deleteProjectMilestones(int $projectId): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM project_milestones WHERE project_id = ?');
        $stmt->execute([$projectId]);
    }

    // -------------------------------------------------------------------------
    // Notifications
    // -------------------------------------------------------------------------

    public function createProjectNotification(int $userId, string $projectName, int $projectId): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO notifications
            (user_id, type, title, message, reference_type, reference_id, created_at)
            VALUES (?, "project_assigned", "Added to Project", ?, "project", ?, NOW())
        ');
        $stmt->execute([$userId, "You have been added to project: $projectName", $projectId]);
    }

    // -------------------------------------------------------------------------
    // Stats
    // -------------------------------------------------------------------------

    public function getProjectCounts(): array|false
    {
        $stmt = $this->pdo->query("
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'planning'  THEN 1 END) AS planning,
                COUNT(CASE WHEN status = 'active'    THEN 1 END) AS active,
                COUNT(CASE WHEN status = 'on_hold'   THEN 1 END) AS on_hold,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed
            FROM projects
        ");
        return $stmt->fetch();
    }

    public function getOverallTaskStats(): array|false
    {
        $stmt = $this->pdo->query("
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed,
                COUNT(CASE WHEN due_date < CURDATE() AND status NOT IN ('completed') THEN 1 END) AS overdue
            FROM tasks
        ");
        return $stmt->fetch();
    }

    public function getTopPerformers(int $limit = 5): array
    {
        $stmt = $this->pdo->prepare("
            SELECT
                u.id,
                CONCAT(u.first_name, ' ', u.last_name) AS name,
                u.profile_photo,
                COUNT(CASE WHEN t.status = 'completed' THEN 1 END)  AS completed_tasks,
                COALESCE(SUM(t.time_spent_minutes), 0)               AS total_minutes
            FROM users u
            LEFT JOIN tasks t ON t.assigned_to = u.id
                AND t.completed_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
            WHERE u.status = 'active'
            GROUP BY u.id
            HAVING completed_tasks > 0
            ORDER BY completed_tasks DESC
            LIMIT $limit
        ");
        $stmt->execute();
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Member progress
    // -------------------------------------------------------------------------

    public function getMemberProgress(int $projectId): array
    {
        $stmt = $this->pdo->prepare("
            SELECT
                pm.user_id,
                CONCAT(u.first_name, ' ', u.last_name) AS name,
                u.employee_id, u.designation, u.profile_photo,
                pm.role AS project_role,
                COUNT(t.id) AS total_tasks,
                COUNT(CASE WHEN t.status = 'completed'  THEN 1 END) AS completed_tasks,
                COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) AS in_progress_tasks,
                COUNT(CASE WHEN t.status = 'pending'    THEN 1 END) AS pending_tasks,
                COUNT(CASE WHEN t.due_date < CURDATE() AND t.status NOT IN ('completed') THEN 1 END) AS overdue_tasks,
                COALESCE(SUM(t.time_spent_minutes), 0)               AS total_time_minutes,
                COALESCE(SUM(t.estimated_hours) * 60, 0)             AS estimated_minutes,
                ROUND(
                    CASE WHEN COUNT(t.id) > 0
                    THEN (COUNT(CASE WHEN t.status = 'completed' THEN 1 END) * 100.0 / COUNT(t.id))
                    ELSE 0 END, 2
                ) AS completion_rate
            FROM project_members pm
            JOIN users u ON pm.user_id = u.id
            LEFT JOIN tasks t ON t.project_id = ? AND t.assigned_to = pm.user_id
            WHERE pm.project_id = ? AND pm.is_active = 1
            GROUP BY pm.user_id, u.first_name, u.last_name, u.employee_id, u.designation, u.profile_photo, pm.role
            ORDER BY completed_tasks DESC, total_tasks DESC
        ");
        $stmt->execute([$projectId, $projectId]);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Employee progress (HR / manager view)
    // -------------------------------------------------------------------------

    public function getEmployeeProgress(array $conditions, array $params, string $taskDateCondition): array
    {
        $where = 'WHERE ' . implode(' AND ', $conditions);
        $stmt  = $this->pdo->prepare("
            SELECT
                u.id AS user_id, u.employee_id,
                CONCAT(u.first_name, ' ', u.last_name) AS name,
                u.designation, u.profile_photo,
                d.name AS department_name,
                COALESCE(COUNT(t.id), 0) AS total_tasks,
                COALESCE(COUNT(CASE WHEN t.status = 'completed'   THEN 1 END), 0) AS completed_tasks,
                COALESCE(COUNT(CASE WHEN t.status = 'in_progress'  THEN 1 END), 0) AS in_progress_tasks,
                COALESCE(COUNT(CASE WHEN t.status = 'pending'      THEN 1 END), 0) AS pending_tasks,
                COALESCE(COUNT(CASE WHEN t.due_date < CURDATE() AND t.status NOT IN ('completed','cancelled') THEN 1 END), 0) AS overdue_tasks,
                COALESCE(SUM(t.time_spent_minutes), 0)  AS total_time_minutes,
                COALESCE(SUM(t.estimated_hours) * 60, 0) AS estimated_minutes,
                ROUND(
                    CASE WHEN COUNT(t.id) > 0
                    THEN (COUNT(CASE WHEN t.status = 'completed' THEN 1 END) * 100.0 / COUNT(t.id))
                    ELSE 0 END, 0
                ) AS completion_rate,
                ROUND(
                    CASE WHEN COUNT(CASE WHEN t.status = 'completed' THEN 1 END) > 0
                    THEN (COUNT(CASE WHEN t.status = 'completed' AND (t.completed_at <= t.due_date OR t.completed_at <= CONCAT(t.due_date,' 23:59:59')) THEN 1 END) * 100.0
                          / COUNT(CASE WHEN t.status = 'completed' THEN 1 END))
                    ELSE 0 END, 0
                ) AS on_time_rate,
                ROUND(
                    CASE WHEN COUNT(CASE WHEN t.status='completed' AND t.time_spent_minutes>0 THEN 1 END)>0
                    THEN AVG(CASE WHEN t.status='completed' AND t.time_spent_minutes>0 THEN t.time_spent_minutes ELSE NULL END)
                    ELSE 0 END, 0
                ) AS avg_time_per_task,
                (SELECT COUNT(DISTINCT pm.project_id) FROM project_members pm WHERE pm.user_id=u.id AND pm.is_active=1) AS projects_count,
                ROUND(
                    (SELECT CASE WHEN COUNT(*)>0
                            THEN (COUNT(CASE WHEN status IN('present','half_day','on_leave') THEN 1 END)*100.0/COUNT(*))
                            ELSE 0 END
                     FROM attendance WHERE user_id=u.id AND date>=DATE_SUB(CURDATE(),INTERVAL 30 DAY)
                    ), 0
                ) AS attendance_rate,
                COALESCE(
                    (SELECT COUNT(*) FROM attendance WHERE user_id=u.id
                     AND date>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) AND date<CURDATE()
                     AND punch_in IS NOT NULL AND (punch_out IS NULL OR punch_out='')), 0
                ) AS missed_punch_outs,
                COALESCE(
                    (SELECT COUNT(*) FROM attendance WHERE user_id=u.id
                     AND date>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) AND status='absent'), 0
                ) AS absent_days
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN tasks t ON t.assigned_to = u.id $taskDateCondition
            $where
            GROUP BY u.id, u.employee_id, u.first_name, u.last_name, u.designation, u.profile_photo, d.name
            ORDER BY total_tasks DESC, completion_rate DESC, name ASC
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Employee detail
    // -------------------------------------------------------------------------

    public function findEmployeeWithDepartment(int $userId): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT u.id, u.employee_id, CONCAT(u.first_name, ' ', u.last_name) AS name,
                   u.designation, u.profile_photo, d.name AS department_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            WHERE u.id = ?
        ");
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    public function getEmployeeTaskStats(int $userId): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT
                COUNT(*) AS total_tasks,
                COUNT(CASE WHEN status='completed'  THEN 1 END) AS completed_tasks,
                COUNT(CASE WHEN status='in_progress' THEN 1 END) AS in_progress_tasks,
                COUNT(CASE WHEN status='pending'    THEN 1 END) AS pending_tasks,
                COUNT(CASE WHEN due_date < CURDATE() AND status NOT IN ('completed') THEN 1 END) AS overdue_tasks,
                COUNT(CASE WHEN status='completed' AND (completed_at<=due_date OR completed_at<=CONCAT(due_date,' 23:59:59')) THEN 1 END) AS on_time_completed,
                COALESCE(SUM(time_spent_minutes), 0) AS total_time_minutes,
                COALESCE(SUM(estimated_hours), 0)    AS total_estimated_hours
            FROM tasks WHERE assigned_to = ?
        ");
        $stmt->execute([$userId]);
        return $stmt->fetch();
    }

    public function getEmployeeProjects(int $userId): array
    {
        $stmt = $this->pdo->prepare("
            SELECT p.id, p.name, p.code, p.status, pm.role AS member_role,
                   (SELECT COUNT(*) FROM tasks t WHERE t.project_id=p.id AND t.assigned_to=?) AS my_tasks,
                   (SELECT COUNT(*) FROM tasks t WHERE t.project_id=p.id AND t.assigned_to=? AND t.status='completed') AS my_completed
            FROM project_members pm
            JOIN projects p ON pm.project_id = p.id
            WHERE pm.user_id = ? AND pm.is_active = 1
            ORDER BY p.status, p.name
        ");
        $stmt->execute([$userId, $userId, $userId]);
        return $stmt->fetchAll();
    }

    public function getEmployeeRecentTasks(int $userId, int $limit = 20): array
    {
        $stmt = $this->pdo->prepare("
            SELECT t.id, t.title, t.status, t.priority, t.due_date, t.completed_at,
                   t.time_spent_minutes AS time_spent, p.name AS project_name
            FROM tasks t
            LEFT JOIN projects p ON t.project_id = p.id
            WHERE t.assigned_to = ?
            ORDER BY
                CASE WHEN t.status='in_progress' THEN 1
                     WHEN t.status='completed'   THEN 2
                     WHEN t.status='pending'     THEN 3
                     ELSE 4 END,
                t.updated_at DESC, t.created_at DESC
            LIMIT $limit
        ");
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public function getEmployeeTimeLogs(int $userId, int $days = 7): array
    {
        $stmt = $this->pdo->prepare("
            SELECT DATE(start_time) AS log_date,
                   SUM(duration_minutes) AS total_minutes,
                   COUNT(*) AS log_count
            FROM task_time_logs
            WHERE user_id = ? AND start_time >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
            GROUP BY DATE(start_time)
            ORDER BY log_date DESC
        ");
        $stmt->execute([$userId, $days]);
        return $stmt->fetchAll();
    }

    public function getAttendanceWorkHours(int $userId, int $days = 7): array
    {
        $stmt = $this->pdo->prepare("
            SELECT date AS log_date,
                   COALESCE(working_hours, 0) * 60 AS total_minutes,
                   1 AS log_count
            FROM attendance
            WHERE user_id = ?
              AND date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
              AND status IN ('present','half_day')
              AND working_hours > 0
            ORDER BY date DESC
        ");
        $stmt->execute([$userId, $days]);
        return $stmt->fetchAll();
    }

    public function getCompletedTaskTimeLogs(int $userId, int $days = 7): array
    {
        $stmt = $this->pdo->prepare("
            SELECT DATE(completed_at) AS log_date,
                   SUM(time_spent_minutes) AS total_minutes,
                   COUNT(*) AS log_count
            FROM tasks
            WHERE assigned_to = ?
              AND status = 'completed'
              AND completed_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
              AND time_spent_minutes > 0
            GROUP BY DATE(completed_at)
            ORDER BY log_date DESC
        ");
        $stmt->execute([$userId, $days]);
        return $stmt->fetchAll();
    }

    public function getAttendanceStatsForScoring(int $userId, int $days = 30): array|false
    {
        $stmt = $this->pdo->prepare("
            SELECT
                ROUND(
                    CASE WHEN COUNT(*)>0
                    THEN (COUNT(CASE WHEN status IN('present','half_day','on_leave') THEN 1 END)*100.0/COUNT(*))
                    ELSE 0 END, 0
                ) AS attendance_rate,
                COALESCE(SUM(CASE WHEN date<CURDATE() AND punch_in IS NOT NULL AND (punch_out IS NULL OR punch_out='') THEN 1 ELSE 0 END), 0) AS missed_punch_outs,
                COALESCE(SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END), 0) AS absent_days
            FROM attendance
            WHERE user_id = ? AND date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        ");
        $stmt->execute([$userId, $days]);
        return $stmt->fetch();
    }

    // -------------------------------------------------------------------------
    // Auto-assignment
    // -------------------------------------------------------------------------

    public function getOrCreateAutoAssignmentConfig(int $projectId, string $startDate): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM project_auto_assignment_config WHERE project_id = ?');
        $stmt->execute([$projectId]);
        $config = $stmt->fetch();

        if (!$config) {
            $stmt = $this->pdo->prepare('
                INSERT INTO project_auto_assignment_config (project_id, schedule_start_date)
                VALUES (?, ?)
            ');
            $stmt->execute([$projectId, $startDate]);

            $stmt = $this->pdo->prepare('SELECT * FROM project_auto_assignment_config WHERE project_id = ?');
            $stmt->execute([$projectId]);
            $config = $stmt->fetch();
        }

        return $config;
    }

    public function findSuitableTeamLead(array $project, array $config): array|false
    {
        $sql = '
            SELECT u.*,
                   (SELECT COUNT(*) FROM project_members pm WHERE pm.user_id=u.id AND pm.role="lead" AND pm.is_active=1) AS active_projects,
                   (SELECT AVG(eps.performance_score) FROM employee_progress_stats eps WHERE eps.user_id=u.id AND eps.period_type="monthly") AS avg_performance
            FROM users u
            WHERE u.is_active = 1 AND u.role IN ("team_lead","manager")
        ';
        $params = [];

        if (!empty($config['assign_by_department']) && !empty($project['department_id'])) {
            $sql .= ' AND u.department_id = ?';
            $params[] = $project['department_id'];
        }

        $sql .= ' ORDER BY active_projects ASC, avg_performance DESC LIMIT 1';

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetch() ?: false;
    }

    public function findSuitableTeamMembers(array $project, array $teamLead, array $config): array
    {
        $maxMembers = (int) ($config['tasks_per_person_max'] ?? 5);
        $sql        = '
            SELECT u.*,
                   (SELECT COUNT(*) FROM project_members pm WHERE pm.user_id=u.id AND pm.is_active=1) AS active_projects,
                   (SELECT AVG(eps.performance_score) FROM employee_progress_stats eps WHERE eps.user_id=u.id) AS avg_performance
            FROM users u
            WHERE u.is_active = 1 AND u.role = "employee" AND u.id != ?
        ';
        $params = [$teamLead['id']];

        if (!empty($config['assign_by_department']) && !empty($project['department_id'])) {
            $sql .= ' AND u.department_id = ?';
            $params[] = $project['department_id'];
        }

        if (!empty($teamLead['reporting_to'])) {
            $sql .= ' AND u.reporting_to = ?';
            $params[] = $teamLead['id'];
        }

        $sql .= ' ORDER BY active_projects ASC, avg_performance DESC LIMIT ?';
        $params[] = $maxMembers;

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    // -------------------------------------------------------------------------
    // Auto-schedule
    // -------------------------------------------------------------------------

    public function saveScheduleItem(int $projectId, array $item): void
    {
        $stmt = $this->pdo->prepare('
            INSERT INTO task_auto_schedule
            (task_id, user_id, project_id, scheduled_date, scheduled_start_time,
             scheduled_end_time, estimated_hours, depends_on_task_id, sequence_order, ai_priority_score)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                scheduled_date       = VALUES(scheduled_date),
                scheduled_start_time = VALUES(scheduled_start_time),
                scheduled_end_time   = VALUES(scheduled_end_time)
        ');
        $stmt->execute([
            $item['task_id'], $item['user_id'], $projectId,
            $item['scheduled_date'], $item['start_time'], $item['end_time'],
            $item['estimated_hours'], $item['depends_on'] ?? null,
            $item['sequence'], $item['priority_score'],
        ]);
    }

    public function getProjectSchedule(int $projectId): array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM vw_project_schedule_overview WHERE project_id = ?');
        $stmt->execute([$projectId]);
        return $stmt->fetchAll();
    }
}
