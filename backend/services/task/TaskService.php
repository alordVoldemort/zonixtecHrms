<?php

class TaskService
{
    private TaskRepository $repo;

    public function __construct()
    {
        $this->repo = new TaskRepository();
    }

    // =========================================================================
    // List
    // =========================================================================

    public function listTasks(array $user, array $filters): array
    {
        $conditions = [];
        $params     = [];

        if (in_array($user['role'], ['team_lead', 'manager', 'hr_admin', 'super_admin'], true)) {
            if ($user['role'] === 'team_lead') {
                $conditions[] = '(t.created_by = ? OR t.assigned_to = ? OR u.reporting_to = ?)';
                $params       = array_merge($params, [$user['id'], $user['id'], $user['id']]);
            } else {
                $conditions[] = '(t.created_by = ? OR t.assigned_to = ?)';
                $params       = array_merge($params, [$user['id'], $user['id']]);
            }
        } else {
            $conditions[] = 't.assigned_to = ?';
            $params[]     = $user['id'];
        }

        if (!empty($filters['status'])) {
            $conditions[] = 't.status = ?';
            $params[]     = $filters['status'];
        }

        if (!empty($filters['priority'])) {
            $conditions[] = 't.priority = ?';
            $params[]     = $filters['priority'];
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(MAX_PAGE_SIZE, max(1, (int) ($filters['per_page'] ?? DEFAULT_PAGE_SIZE)));
        $total   = $this->repo->countTasks($conditions, $params);
        $items   = $this->repo->listTasks($conditions, $params, $page, $perPage);

        return compact('items', 'total', 'page', 'perPage');
    }

    // =========================================================================
    // Create
    // =========================================================================

    public function createTask(array $user, array $data): int
    {
        // Team leads can only assign to their reportees
        if ($user['role'] === 'team_lead') {
            if (!$this->repo->isReportee((int) $data['assigned_to'], (int) $user['id'])) {
                throw new RuntimeException('Can only assign tasks to your team members', 403);
            }
        }

        // Auto-add assignee to project as member if not already a member
        if (!empty($data['project_id'])) {
            $this->repo->ensureProjectMember((int) $data['project_id'], (int) $data['assigned_to']);
        }

        $data['created_by'] = $user['id'];
        $taskId              = $this->repo->createTask($data);

        $this->repo->logActivity($taskId, $user['id'], 'created', null, null, 'Task created');
        $this->repo->createNotification(
            (int) $data['assigned_to'],
            'task_assigned',
            'New Task Assigned',
            "You have been assigned a new task: {$data['title']}",
            $taskId
        );

        // Email notification (non-fatal)
        $this->sendTaskAssignmentEmail($user, $data, $taskId);

        return $taskId;
    }

    // =========================================================================
    // Show
    // =========================================================================

    public function getTask(int $id, array $user): array
    {
        $task = $this->repo->findWithUsers($id);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if (in_array($user['role'], ['intern', 'employee'], true) && (int) $task['assigned_to'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $task['comments'] = $this->repo->getComments($id);
        return $task;
    }

    // =========================================================================
    // Update
    // =========================================================================

    public function updateTask(int $id, array $user, array $data): void
    {
        $task = $this->repo->findById($id);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if ((int) $task['created_by'] !== (int) $user['id'] && !$this->hasMinimumRole($user, 'manager')) {
            throw new RuntimeException('Can only update tasks you created', 403);
        }

        $allowed = ['title', 'description', 'assigned_to', 'priority', 'due_date', 'status'];
        $update  = array_intersect_key($data, array_flip($allowed));

        if (empty($update)) {
            throw new RuntimeException('No fields to update', 400);
        }

        $this->repo->updateTask($id, $update);

        // Notify new assignee if reassigned
        if (isset($update['assigned_to']) && (int) $update['assigned_to'] !== (int) $task['assigned_to']) {
            $this->repo->createNotification(
                (int) $update['assigned_to'],
                'task_assigned',
                'Task Reassigned',
                "You have been assigned to task: {$task['title']}",
                $id
            );
        }
    }

    // =========================================================================
    // Delete
    // =========================================================================

    public function deleteTask(int $id, array $user): void
    {
        $task = $this->repo->findById($id);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if ((int) $task['created_by'] !== (int) $user['id'] && !$this->hasMinimumRole($user, 'manager')) {
            throw new RuntimeException('Can only delete tasks you created', 403);
        }

        $this->repo->deleteTask($id);
    }

    // =========================================================================
    // Update status
    // =========================================================================

    public function updateStatus(int $id, array $user, array $data): array
    {
        $task = $this->repo->findById($id);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if ((int) $task['assigned_to'] !== (int) $user['id'] && (int) $task['created_by'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $oldStatus    = $task['status'];
        $newStatus    = $data['status'];
        $setStarted   = ($newStatus === 'in_progress' && empty($task['started_at']));
        $setCompleted = ($newStatus === 'completed');
        $remarks      = $data['remarks'] ?? null;

        if ($setCompleted) {
            $this->stopActiveTimerIfRunning($id, $user);
        }

        $this->repo->updateTaskStatus($id, $newStatus, $setStarted, $setCompleted, $remarks);
        $this->repo->logActivity($id, $user['id'], 'status_changed', $oldStatus, $newStatus);

        // Notify creator when assignee completes
        if ($newStatus === 'completed'
            && (int) $task['assigned_to'] === (int) $user['id']
            && (int) $task['created_by'] !== (int) $user['id']
        ) {
            $this->repo->createNotification(
                (int) $task['created_by'],
                'task_completed',
                'Task Completed',
                "{$user['first_name']} {$user['last_name']} has completed the task: {$task['title']}",
                $id
            );
        }

        return ['status' => $newStatus];
    }

    // =========================================================================
    // Comments
    // =========================================================================

    public function addComment(int $taskId, array $user, string $comment): array
    {
        $task = $this->repo->findById($taskId);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if (in_array($user['role'], ['intern', 'employee'], true) && (int) $task['assigned_to'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $commentId = $this->repo->addComment($taskId, $user['id'], $comment);

        return [
            'id'         => $commentId,
            'comment'    => $comment,
            'user'       => ['first_name' => $user['first_name'], 'last_name' => $user['last_name']],
            'created_at' => nowIST(),
        ];
    }

    // =========================================================================
    // Assigned / created lists & stats
    // =========================================================================

    public function getAssignedTasks(array $user, ?string $status): array
    {
        return $this->repo->getAssignedTasks($user['id'], $status);
    }

    public function getCreatedTasks(array $user, ?string $status): array
    {
        return $this->repo->getCreatedTasks($user['id'], $status);
    }

    public function getStats(array $user): array
    {
        $stats = ['assigned' => $this->repo->getAssignedStats($user['id'])];

        if ($this->hasMinimumRole($user, 'team_lead')) {
            $stats['created'] = $this->repo->getCreatedStats($user['id']);
        }

        return $stats;
    }

    // =========================================================================
    // Time tracking
    // =========================================================================

    public function startTimer(int $taskId, array $user): array
    {
        $task = $this->repo->findById($taskId);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if ((int) $task['assigned_to'] !== (int) $user['id']) {
            throw new RuntimeException('Only task assignee can track time', 403);
        }

        if ($this->repo->getActiveTimer($taskId, $user['id'])) {
            throw new RuntimeException('Timer is already running for this task', 400);
        }

        $logId = $this->repo->startTimerLog($taskId, $user['id']);

        if ($task['status'] === 'pending') {
            $this->repo->markStarted($taskId);
        }

        $this->repo->logActivity($taskId, $user['id'], 'time_logged', null, null, 'Started time tracking');

        return ['log_id' => $logId, 'started_at' => nowIST()];
    }

    public function stopTimer(int $taskId, array $user, ?string $description): array
    {
        $timeLog = $this->repo->getActiveTimer($taskId, $user['id']);
        if (!$timeLog) {
            throw new RuntimeException('No active timer found for this task', 404);
        }

        $durationMinutes = $this->calcDurationMinutes($timeLog['start_time']);

        $this->repo->stopTimerLog((int) $timeLog['id'], $durationMinutes, $description);
        $this->repo->addTimeSpent($taskId, $durationMinutes);
        $this->repo->logActivity($taskId, $user['id'], 'time_logged', null, $durationMinutes . ' minutes', 'Stopped time tracking');

        return ['duration_minutes' => $durationMinutes, 'ended_at' => nowIST()];
    }

    public function addTimeEntry(int $taskId, array $user, array $data): int
    {
        $task = $this->repo->findById($taskId);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if ((int) $task['assigned_to'] !== (int) $user['id'] && (int) $task['created_by'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $date      = $data['date'] ?? date('Y-m-d');
        $startTime = $date . ' 09:00:00';
        $id        = $this->repo->insertManualTimeEntry($taskId, $user['id'], $startTime, (int) $data['duration_minutes'], $data['description'] ?? null);
        $this->repo->addTimeSpent($taskId, (int) $data['duration_minutes']);

        return $id;
    }

    public function getTimeLogs(int $taskId, array $user): array
    {
        $task = $this->repo->findById($taskId);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        if (in_array($user['role'], ['intern', 'employee'], true) && (int) $task['assigned_to'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $logs         = $this->repo->getTimeLogs($taskId);
        $totalMinutes = array_sum(array_column($logs, 'duration_minutes'));

        return [
            'logs'         => $logs,
            'total_minutes'=> $totalMinutes,
            'total_hours'  => round($totalMinutes / 60, 2),
        ];
    }

    public function getActivityLog(int $taskId, array $user): array
    {
        $task = $this->repo->findById($taskId);
        if (!$task) {
            throw new RuntimeException('Task not found', 404);
        }

        return $this->repo->getActivityLogs($taskId, 50);
    }

    public function getActiveTimer(array $user): ?array
    {
        $timer = $this->repo->getActiveTimerForUser($user['id']);
        if (!$timer) {
            return null;
        }

        $timer['elapsed_minutes'] = $this->calcDurationMinutes($timer['start_time']);
        return $timer;
    }

    // =========================================================================
    // Private helpers
    // =========================================================================

    private function stopActiveTimerIfRunning(int $taskId, array $user): void
    {
        $activeTimer = $this->repo->getActiveTimer($taskId, $user['id']);
        if ($activeTimer) {
            $durationMinutes = $this->calcDurationMinutes($activeTimer['start_time']);
            $this->repo->stopTimerLog((int) $activeTimer['id'], $durationMinutes, null);
            $this->repo->addTimeSpent($taskId, $durationMinutes);
        }
    }

    private function calcDurationMinutes(string $startTime): int
    {
        $start = new DateTime($startTime);
        $now   = new DateTime();
        return (int) round(($now->getTimestamp() - $start->getTimestamp()) / 60);
    }

    private function hasMinimumRole(array $user, string $minRole): bool
    {
        $hierarchy = ['employee' => 1, 'intern' => 1, 'hr_executive' => 2, 'team_lead' => 3,
                      'manager' => 4, 'vp' => 5, 'hr_admin' => 6, 'super_admin' => 7];
        return ($hierarchy[$user['role']] ?? 0) >= ($hierarchy[$minRole] ?? 0);
    }

    private function sendTaskAssignmentEmail(array $assignedBy, array $data, int $taskId): void
    {
        try {
            $assignee = $this->repo->findUserById((int) $data['assigned_to']);
            if (!$assignee || empty($assignee['email'])) {
                return;
            }

            $projectName  = !empty($data['project_id']) ? $this->repo->getProjectName((int) $data['project_id']) : '';
            $assignedByName = trim(($assignedBy['first_name'] ?? '') . ' ' . ($assignedBy['last_name'] ?? ''));

            if (function_exists('sendTaskAssignmentEmail')) {
                sendTaskAssignmentEmail(
                    $assignee['email'],
                    $assignee['first_name'],
                    $assignee['last_name'],
                    $data['title'],
                    $data['description'],
                    $data['priority'],
                    $data['due_date'],
                    $assignedByName,
                    $projectName
                );
            }
        } catch (Exception $e) {
            error_log('Task assignment email error: ' . $e->getMessage());
        }
    }

}
