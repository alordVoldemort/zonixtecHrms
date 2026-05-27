<?php

/**
 * Project Service
 *
 * Orchestrates business logic for projects, team management,
 * auto-assignment, scheduling, and employee performance views.
 */
class ProjectService
{
    private ProjectRepository $repo;

    private const ALLOWED_PROJECT_ROLES  = ['owner', 'manager', 'lead', 'member'];
    private const SCHEDLUE_HOURS_PER_DAY = 8;

    public function __construct()
    {
        $this->repo = new ProjectRepository();
    }

    // =========================================================================
    // Project listing
    // =========================================================================

    public function listProjects(array $user, array $filters): array
    {
        $conditions = [];
        $params     = [];

        if (!$this->isHrAdmin($user)) {
            $conditions[] = '(p.created_by = ? OR p.project_manager_id = ?
                              OR EXISTS (SELECT 1 FROM project_members pm
                                         WHERE pm.project_id = p.id AND pm.user_id = ? AND pm.is_active = 1))';
            $params[] = $user['id'];
            $params[] = $user['id'];
            $params[] = $user['id'];
        }

        if (!empty($filters['status'])) {
            $conditions[] = 'p.status = ?';
            $params[]     = $filters['status'];
        }

        if (!empty($filters['department_id'])) {
            $conditions[] = 'p.department_id = ?';
            $params[]     = $filters['department_id'];
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(MAX_PAGE_SIZE, max(1, (int) ($filters['per_page'] ?? DEFAULT_PAGE_SIZE)));
        $total   = $this->repo->countProjects($conditions, $params);
        $items   = $this->repo->listProjects($conditions, $params, $page, $perPage);

        return ['items' => $items, 'total' => $total, 'page' => $page, 'per_page' => $perPage];
    }

    // =========================================================================
    // Create
    // =========================================================================

    public function createProject(array $user, array $data): int
    {
        if ($this->repo->codeExists(strtoupper($data['code']))) {
            throw new RuntimeException('Project code already exists');
        }

        $data['created_by'] = $user['id'];
        $projectId = $this->repo->createProject($data);

        // Seed creator as owner
        $this->repo->addMember($projectId, $user['id'], 'owner');

        // Seed manager as manager-role member (if different from creator)
        $managerId = (int) ($data['project_manager_id'] ?? $user['id']);
        if ($managerId !== (int) $user['id']) {
            $this->repo->addMember($projectId, $managerId, 'manager');
        }

        return $projectId;
    }

    // =========================================================================
    // Show
    // =========================================================================

    public function getProject(int $id, array $user): array
    {
        $project = $this->repo->findById($id);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        $this->assertCanViewProject($project, $user);

        $project['team']         = $this->repo->getProjectMembers($id);
        $project['task_stats']   = $this->repo->getProjectTaskStats($id) ?: [];
        $project['recent_tasks'] = $this->repo->getRecentProjectTasks($id, 10);
        $project['milestones']   = $this->repo->getProjectMilestones($id);

        return $project;
    }

    // =========================================================================
    // Update
    // =========================================================================

    public function updateProject(int $id, array $user, array $data): void
    {
        $project = $this->repo->findRaw($id);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        if (!$this->isHrAdmin($user) && (int) $project['created_by'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $allowed = ['name','description','department_id','project_manager_id',
                    'start_date','end_date','estimated_hours','priority','status'];
        $update  = array_intersect_key($data, array_flip($allowed));

        if (empty($update)) {
            return;
        }

        $this->repo->updateProject($id, $update);
    }

    // =========================================================================
    // Delete
    // =========================================================================

    public function deleteProject(int $id, array $user): void
    {
        $project = $this->repo->findRaw($id);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        if (!$this->isHrAdmin($user) && (int) $project['created_by'] !== (int) $user['id']) {
            throw new RuntimeException('Access denied', 403);
        }

        $this->repo->detachTasksFromProject($id);
        $this->repo->deleteAllMembers($id);
        $this->repo->deleteProjectMilestones($id);
        $this->repo->deleteProject($id);
    }

    // =========================================================================
    // Members
    // =========================================================================

    public function addMember(int $projectId, array $user, int $targetUserId, string $role): void
    {
        $project = $this->repo->findRaw($projectId);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        if (!in_array($role, self::ALLOWED_PROJECT_ROLES, true)) {
            throw new RuntimeException('Invalid role');
        }

        if (!$this->canManageMembers($project, $user)) {
            throw new RuntimeException('Access denied', 403);
        }

        $existing = $this->repo->getMemberRecord($projectId, $targetUserId);

        if ($existing) {
            if ((int) $existing['is_active'] === 1) {
                // Just update the role
                $this->repo->upsertMember($projectId, $targetUserId, $role);
                return;
            }
            // Re-activate
            $this->repo->reactivateMember((int) $existing['id'], $role);
        } else {
            $this->repo->addMember($projectId, $targetUserId, $role);
        }

        $this->repo->createProjectNotification($targetUserId, $project['name'], $projectId);
    }

    public function removeMember(int $projectId, array $user, int $targetUserId): void
    {
        $project = $this->repo->findRaw($projectId);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        if (!$this->canManageMembers($project, $user)) {
            throw new RuntimeException('Access denied', 403);
        }

        $member = $this->repo->getMemberRecord($projectId, $targetUserId);
        if ($member && $member['role'] === 'owner') {
            throw new RuntimeException('Cannot remove project owner');
        }

        $this->repo->deactivateMember($projectId, $targetUserId);
    }

    // =========================================================================
    // Tasks
    // =========================================================================

    public function getProjectTasks(int $projectId, array $user, array $filters): array
    {
        $conditions = ['t.project_id = ?'];
        $params     = [$projectId];

        if (!empty($filters['status'])) {
            $conditions[] = 't.status = ?';
            $params[]     = $filters['status'];
        }

        if (!empty($filters['assigned_to'])) {
            $conditions[] = 't.assigned_to = ?';
            $params[]     = $filters['assigned_to'];
        }

        return $this->repo->getProjectTasks($projectId, $conditions, $params);
    }

    // =========================================================================
    // Member progress
    // =========================================================================

    public function getMemberProgress(int $projectId): array
    {
        return $this->repo->getMemberProgress($projectId);
    }

    // =========================================================================
    // Employee progress overview
    // =========================================================================

    public function getEmployeeProgress(array $user, array $filters): array
    {
        $conditions = ['u.status = "active"', 'u.role NOT IN ("super_admin")'];
        $params     = [];

        // Role-based scoping
        if ($user['role'] === 'team_lead') {
            $conditions[] = 'u.reporting_to = ?';
            $params[]     = $user['id'];
        } elseif ($user['role'] === 'manager') {
            $conditions[] = '(u.department_id = ? OR u.reporting_to = ?)';
            $params[]     = $user['department_id'];
            $params[]     = $user['id'];
        }
        // vp, hr_admin, super_admin → all employees

        if (!empty($filters['department_id'])) {
            $conditions[] = 'u.department_id = ?';
            $params[]     = $filters['department_id'];
        }

        if (!empty($filters['employee_id'])) {
            $conditions[] = 'u.id = ?';
            $params[]     = $filters['employee_id'];
        }

        $taskDateCondition = '';
        if (!empty($filters['date_from']) && !empty($filters['date_to'])) {
            $taskDateCondition = "AND (t.created_at BETWEEN '{$filters['date_from']}' AND '{$filters['date_to']} 23:59:59' OR t.id IS NULL)";
        }

        $rows = $this->repo->getEmployeeProgress($conditions, $params, $taskDateCondition);

        foreach ($rows as &$row) {
            $scores        = $this->calculatePerformanceScore($row);
            $row           = array_merge($row, $scores);
        }
        unset($row);

        return $rows;
    }

    // =========================================================================
    // Employee detail
    // =========================================================================

    public function getEmployeeDetail(array $user, int $targetUserId): array
    {
        // Access: own record or team_lead+
        if ((int) $user['id'] !== $targetUserId && !$this->hasMinimumRole($user, 'team_lead')) {
            throw new RuntimeException('Access denied', 403);
        }

        $employee = $this->repo->findEmployeeWithDepartment($targetUserId);
        if (!$employee) {
            throw new RuntimeException('Employee not found', 404);
        }

        $taskStats    = $this->repo->getEmployeeTaskStats($targetUserId) ?: [];
        $projects     = $this->repo->getEmployeeProjects($targetUserId);
        $recentTasks  = $this->repo->getEmployeeRecentTasks($targetUserId, 20);
        $dailyLogs    = $this->resolveDailyTimeLogs($targetUserId, 7);
        $attStats     = $this->repo->getAttendanceStatsForScoring($targetUserId, 30) ?: [];

        $scoreInput = [
            'completed_tasks'  => (int) ($taskStats['completed_tasks']  ?? 0),
            'total_tasks'      => (int) ($taskStats['total_tasks']       ?? 0),
            'overdue_tasks'    => (int) ($taskStats['overdue_tasks']     ?? 0),
            'on_time_rate'     => 0,
            'attendance_rate'  => (float) ($attStats['attendance_rate']  ?? 0),
            'missed_punch_outs'=> (int) ($attStats['missed_punch_outs']  ?? 0),
            'absent_days'      => (int) ($attStats['absent_days']        ?? 0),
        ];

        $totalCompleted = (int) ($taskStats['completed_tasks'] ?? 0);
        $onTimeComp     = (int) ($taskStats['on_time_completed'] ?? 0);
        if ($totalCompleted > 0) {
            $scoreInput['on_time_rate'] = round(($onTimeComp / $totalCompleted) * 100, 0);
        }

        $scores = $this->calculatePerformanceScore($scoreInput);

        return [
            'employee'          => $employee,
            'task_stats'        => $taskStats,
            'projects'          => $projects,
            'recent_tasks'      => $recentTasks,
            'daily_time_logs'   => $dailyLogs,
            'attendance_stats'  => $attStats,
            'performance_score' => $scores['performance_score'],
            'score_breakdown'   => $scores['score_breakdown'],
        ];
    }

    // =========================================================================
    // Milestones
    // =========================================================================

    public function addMilestone(int $projectId, array $data): int
    {
        $project = $this->repo->findRaw($projectId);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }
        return $this->repo->createMilestone($projectId, $data);
    }

    public function updateMilestone(int $projectId, int $milestoneId, array $data): void
    {
        $milestone = $this->repo->findMilestone($milestoneId, $projectId);
        if (!$milestone) {
            throw new RuntimeException('Milestone not found', 404);
        }

        $allowed = ['name','description','due_date','status'];
        $update  = array_intersect_key($data, array_flip($allowed));

        $markCompleted = isset($update['status'])
                      && $update['status'] === 'completed'
                      && $milestone['status'] !== 'completed';

        $this->repo->updateMilestone($milestoneId, $update, $markCompleted);
    }

    // =========================================================================
    // Stats
    // =========================================================================

    public function getDashboardStats(): array
    {
        return [
            'projects'       => $this->repo->getProjectCounts()     ?: [],
            'tasks'          => $this->repo->getOverallTaskStats()   ?: [],
            'top_performers' => $this->repo->getTopPerformers(5),
        ];
    }

    // =========================================================================
    // Auto-assign team
    // =========================================================================

    public function autoAssignTeam(int $projectId): array
    {
        $project = $this->repo->findRaw($projectId);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        $config   = $this->repo->getOrCreateAutoAssignmentConfig($projectId, $project['start_date'] ?? date('Y-m-d'));
        $teamLead = $this->repo->findSuitableTeamLead($project, $config);

        if (!$teamLead) {
            throw new RuntimeException('No suitable team lead found');
        }

        $this->repo->upsertMember($projectId, (int) $teamLead['id'], 'lead');

        if (empty($project['project_manager_id'])) {
            $this->repo->setProjectManager($projectId, (int) $teamLead['id']);
        }

        $members = $this->repo->findSuitableTeamMembers($project, $teamLead, $config);
        foreach ($members as $member) {
            $this->repo->upsertMember($projectId, (int) $member['id'], 'member');
        }

        return [
            'team_lead' => $teamLead,
            'members'   => $members,
        ];
    }

    // =========================================================================
    // Auto-schedule tasks
    // =========================================================================

    public function autoScheduleTasks(int $projectId): array
    {
        $project = $this->repo->findRaw($projectId);
        if (!$project) {
            throw new RuntimeException('Project not found', 404);
        }

        $tasks       = $this->repo->getPendingProjectTasks($projectId);
        $teamMembers = $this->repo->getActiveTeamMembers($projectId);

        if (empty($tasks)) {
            throw new RuntimeException('No pending tasks to schedule');
        }

        if (empty($teamMembers)) {
            throw new RuntimeException('No team members assigned to this project');
        }

        $schedule = $this->generateTaskSchedule($project, $tasks, $teamMembers);

        foreach ($schedule as $item) {
            $this->repo->saveScheduleItem($projectId, $item);
        }

        return $schedule;
    }

    public function getProjectSchedule(int $projectId): array
    {
        return $this->repo->getProjectSchedule($projectId);
    }

    // =========================================================================
    // Private helpers
    // =========================================================================

    private function generateTaskSchedule(array $project, array $tasks, array $teamMembers): array
    {
        $schedule       = [];
        $startDate      = new DateTime($project['start_date'] ?? 'today');
        $currentDate    = clone $startDate;
        $memberIndex    = 0;
        $memberCount    = count($teamMembers);
        $hoursPerDay    = self::SCHEDLUE_HOURS_PER_DAY;

        // Sort by calculated priority score descending
        usort($tasks, fn($a, $b) =>
            $this->calculatePriorityScore($b) <=> $this->calculatePriorityScore($a)
        );

        foreach ($tasks as $seq => $task) {
            $assignedMember = $teamMembers[$memberIndex % $memberCount];
            $estimatedHours = max(1, (float) ($task['estimated_hours'] ?? 1));
            $startTime      = '09:00:00';
            $endHour        = min(9 + $estimatedHours, 9 + $hoursPerDay);
            $endTime        = sprintf('%02d:00:00', (int) $endHour);

            $schedule[] = [
                'task_id'        => $task['id'],
                'user_id'        => $assignedMember['user_id'],
                'scheduled_date' => $currentDate->format('Y-m-d'),
                'start_time'     => $startTime,
                'end_time'       => $endTime,
                'estimated_hours'=> $estimatedHours,
                'depends_on'     => $task['depends_on_task_id'] ?? null,
                'sequence'       => $seq + 1,
                'priority_score' => $this->calculatePriorityScore($task),
            ];

            $memberIndex++;
            if ($memberIndex % $memberCount === 0) {
                $currentDate->modify('+1 weekday');
            }
        }

        return $schedule;
    }

    private function calculatePriorityScore(array $task): float
    {
        $score = 50.0;

        // Priority weight
        $score += match ($task['priority'] ?? 'medium') {
            'critical' => 30,
            'high'     => 20,
            'medium'   => 10,
            'low'      => 0,
            default    => 10,
        };

        // Due-date urgency
        if (!empty($task['due_date'])) {
            $daysLeft = (new DateTime($task['due_date']))->diff(new DateTime())->days;
            if ($daysLeft <= 1) {
                $score += 20;
            } elseif ($daysLeft <= 3) {
                $score += 15;
            } elseif ($daysLeft <= 7) {
                $score += 10;
            }
        }

        return max(0.0, min(100.0, $score));
    }

    private function calculatePerformanceScore(array $stats): array
    {
        $completedTasks  = (int) ($stats['completed_tasks']   ?? 0);
        $totalTasks      = (int) ($stats['total_tasks']       ?? 0);
        $overdueTasks    = (int) ($stats['overdue_tasks']     ?? 0);
        $onTimeRate      = (float) ($stats['on_time_rate']    ?? 0);
        $attendanceRate  = (float) ($stats['attendance_rate'] ?? 0);
        $missedPunchOuts = (int) ($stats['missed_punch_outs'] ?? 0);
        $absentDays      = (int) ($stats['absent_days']       ?? 0);

        $taskScore            = $totalTasks > 0 ? ($completedTasks / $totalTasks) * 50 : 0;
        $onTimeScore          = ($onTimeRate / 100) * 20;
        $overdueDeduction     = min(25, $overdueTasks * 5);
        $attendanceScore      = ($attendanceRate / 100) * 20;
        $missedPunchDeduction = min(10, $missedPunchOuts * 2);
        $absentDeduction      = min(15, $absentDays * 5);

        $performanceScore = round(
            max(0.0, min(100.0,
                $taskScore + $onTimeScore - $overdueDeduction
                + $attendanceScore - $missedPunchDeduction - $absentDeduction
            )), 2
        );

        return [
            'performance_score' => $performanceScore,
            'score_breakdown'   => [
                'task_score'              => round($taskScore, 2),
                'on_time_score'           => round($onTimeScore, 2),
                'overdue_deduction'       => round($overdueDeduction, 2),
                'attendance_score'        => round($attendanceScore, 2),
                'missed_punch_deduction'  => round($missedPunchDeduction, 2),
                'absent_deduction'        => round($absentDeduction, 2),
            ],
        ];
    }

    /**
     * Resolve daily time logs using a 3-source fallback:
     *   1. task_time_logs tracker entries
     *   2. attendance working_hours
     *   3. completed task time_spent_minutes
     */
    private function resolveDailyTimeLogs(int $userId, int $days): array
    {
        $logs = $this->repo->getEmployeeTimeLogs($userId, $days);

        if (!empty($logs)) {
            return $logs;
        }

        $logs = $this->repo->getAttendanceWorkHours($userId, $days);
        if (!empty($logs)) {
            return $logs;
        }

        return $this->repo->getCompletedTaskTimeLogs($userId, $days);
    }

    // =========================================================================
    // Access helpers
    // =========================================================================

    private function isHrAdmin(array $user): bool
    {
        return in_array($user['role'], ['hr_admin', 'vp', 'super_admin'], true);
    }

    private function hasMinimumRole(array $user, string $minRole): bool
    {
        $hierarchy = ['employee' => 1, 'intern' => 1, 'hr_executive' => 2, 'team_lead' => 3,
                      'manager' => 4, 'vp' => 5, 'hr_admin' => 6, 'super_admin' => 7];
        $userLevel = $hierarchy[$user['role']] ?? 0;
        $minLevel  = $hierarchy[$minRole]      ?? 0;
        return $userLevel >= $minLevel;
    }

    private function assertCanViewProject(array $project, array $user): void
    {
        if ($this->isHrAdmin($user)) {
            return;
        }
        if ((int) $project['created_by'] === (int) $user['id']) {
            return;
        }
        if ((int) ($project['project_manager_id'] ?? 0) === (int) $user['id']) {
            return;
        }
        if ($this->repo->isMember((int) $project['id'], (int) $user['id'])) {
            return;
        }
        throw new RuntimeException('Access denied', 403);
    }

    private function canManageMembers(array $project, array $user): bool
    {
        if ($this->isHrAdmin($user)) {
            return true;
        }
        if ((int) $project['created_by'] === (int) $user['id']) {
            return true;
        }
        if ((int) ($project['project_manager_id'] ?? 0) === (int) $user['id']) {
            return true;
        }
        return $this->repo->isPrivilegedMember((int) $project['id'], (int) $user['id']);
    }
}
