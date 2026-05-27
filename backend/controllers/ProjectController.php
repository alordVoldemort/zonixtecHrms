<?php

/**
 * Project Controller
 *
 * Thin HTTP layer: authenticate -> validate -> delegate to ProjectService -> respond.
 */
class ProjectController extends BaseController{
    private ProjectService $service;

    public function __construct()
    {
        $this->service = new ProjectService();
    }

    // -------------------------------------------------------------------------
    // GET /projects
    // -------------------------------------------------------------------------
    public function index(): void
    {
        $user = requireAuth();

        $result = $this->service->listProjects($user, [
            'status'        => input('status'),
            'department_id' => input('department_id'),
            'page'          => input('page', 1),
            'per_page'      => input('per_page', DEFAULT_PAGE_SIZE),
        ]);

        paginatedResponse($result['items'], $result['total'], $result['page'], $result['per_page']);
    }

    // -------------------------------------------------------------------------
    // POST /projects
    // -------------------------------------------------------------------------
    public function create(): void
    {
        $user = requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        $data = [
            'name'               => input('name'),
            'description'        => input('description'),
            'code'               => input('code'),
            'department_id'      => input('department_id'),
            'project_manager_id' => input('project_manager_id'),
            'start_date'         => input('start_date'),
            'end_date'           => input('end_date'),
            'estimated_hours'    => input('estimated_hours', 0),
            'priority'           => input('priority', 'medium'),
        ];

        $errors = validate($data, [
            'name'       => 'required|string|max:255',
            'code'       => 'required|string|max:50',
            'start_date' => 'required|date',
        ]);
        if ($errors) { errorResponse('Validation failed', 422, $errors); return; }

        try {
            $id = $this->service->createProject($user, $data);
            successResponse(['id' => $id], 'Project created', 201);
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // GET /projects/:id
    // -------------------------------------------------------------------------
    public function show(int $id): void
    {
        $user = requireAuth();

        try {
            $project = $this->service->getProject($id, $user);
            successResponse($project);
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 404);
        }
    }

    // -------------------------------------------------------------------------
    // PUT /projects/:id
    // -------------------------------------------------------------------------
    public function update(int $id): void
    {
        $user = requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        $data = array_filter([
            'name'               => input('name'),
            'description'        => input('description'),
            'department_id'      => input('department_id'),
            'project_manager_id' => input('project_manager_id'),
            'start_date'         => input('start_date'),
            'end_date'           => input('end_date'),
            'estimated_hours'    => input('estimated_hours'),
            'priority'           => input('priority'),
            'status'             => input('status'),
        ], fn($v) => $v !== null && $v !== '');

        try {
            $this->service->updateProject($id, $user, $data);
            successResponse(null, 'Project updated');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // DELETE /projects/:id
    // -------------------------------------------------------------------------
    public function delete(int $id): void
    {
        $user = requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        try {
            $this->service->deleteProject($id, $user);
            successResponse(null, 'Project deleted');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // POST /projects/:id/members
    // -------------------------------------------------------------------------
    public function addMember(int $id): void
    {
        $user = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        $errors = validate(['user_id' => input('user_id')], ['user_id' => 'required|integer']);
        if ($errors) { errorResponse('Validation failed', 422, $errors); return; }

        try {
            $this->service->addMember($id, $user, (int) input('user_id'), input('role', 'member'));
            successResponse(null, 'Member added');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // DELETE /projects/:id/members/:userId
    // -------------------------------------------------------------------------
    public function removeMember(int $id, int $userId): void
    {
        $user = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        try {
            $this->service->removeMember($id, $user, $userId);
            successResponse(null, 'Member removed');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // GET /projects/:id/tasks
    // -------------------------------------------------------------------------
    public function tasks(int $id): void
    {
        $user = requireAuth();

        $tasks = $this->service->getProjectTasks($id, $user, [
            'status'      => input('status'),
            'assigned_to' => input('assigned_to'),
        ]);

        successResponse($tasks);
    }

    // -------------------------------------------------------------------------
    // GET /projects/:id/member-progress
    // -------------------------------------------------------------------------
    public function memberProgress(int $id): void
    {
        requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getMemberProgress($id));
    }

    // -------------------------------------------------------------------------
    // GET /projects/employee-progress
    // -------------------------------------------------------------------------
    public function employeeProgress(): void
    {
        $user = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        $rows = $this->service->getEmployeeProgress($user, [
            'department_id' => input('department_id'),
            'date_from'     => input('date_from'),
            'date_to'       => input('date_to'),
            'employee_id'   => input('employee_id'),
        ]);

        successResponse($rows);
    }

    // -------------------------------------------------------------------------
    // GET /projects/employee-progress/:userId
    // -------------------------------------------------------------------------
    public function employeeDetail(int $userId): void
    {
        $user = requireAuth();

        try {
            $detail = $this->service->getEmployeeDetail($user, $userId);
            successResponse($detail);
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // POST /projects/:id/milestones
    // -------------------------------------------------------------------------
    public function addMilestone(int $id): void
    {
        requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        $data   = ['name' => input('name'), 'description' => input('description'), 'due_date' => input('due_date')];
        $errors = validate($data, ['name' => 'required|string', 'due_date' => 'required|date']);
        if ($errors) { errorResponse('Validation failed', 422, $errors); return; }

        try {
            $milestoneId = $this->service->addMilestone($id, $data);
            successResponse(['id' => $milestoneId], 'Milestone added', 201);
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // PUT /projects/:id/milestones/:milestoneId
    // -------------------------------------------------------------------------
    public function updateMilestone(int $id, int $milestoneId): void
    {
        requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        $data = array_filter([
            'name'        => input('name'),
            'description' => input('description'),
            'due_date'    => input('due_date'),
            'status'      => input('status'),
        ], fn($v) => $v !== null && $v !== '');

        try {
            $this->service->updateMilestone($id, $milestoneId, $data);
            successResponse(null, 'Milestone updated');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // GET /projects/stats
    // -------------------------------------------------------------------------
    public function stats(): void
    {
        requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getDashboardStats());
    }

    // -------------------------------------------------------------------------
    // POST /projects/:id/auto-assign
    // -------------------------------------------------------------------------
    public function autoAssignTeam(int $projectId): void
    {
        requireAuth();
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);

        try {
            $result = $this->service->autoAssignTeam($projectId);
            successResponse($result, 'Team auto-assigned');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // POST /projects/:id/auto-schedule
    // -------------------------------------------------------------------------
    public function autoScheduleTasks(int $projectId): void
    {
        requireAuth();
        requireRole(['manager', 'team_lead', 'hr_admin', 'vp', 'super_admin']);

        try {
            $schedule = $this->service->autoScheduleTasks($projectId);
            successResponse(['schedule' => $schedule, 'count' => count($schedule)], 'Tasks scheduled');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // -------------------------------------------------------------------------
    // GET /projects/:id/schedule
    // -------------------------------------------------------------------------
    public function getProjectSchedule(int $projectId): void
    {
        requireAuth();

        successResponse($this->service->getProjectSchedule($projectId));
    }
}
