<?php

class TaskController extends BaseController{
    private TaskService $service;

    public function __construct()
    {
        $this->service = new TaskService();
    }

    // GET /tasks
    public function index(): void
    {
        $user = requireAuth();
        $result = $this->service->listTasks($user, [
            'status'   => input('status'),
            'priority' => input('priority'),
            'page'     => input('page', 1),
            'per_page' => input('per_page', DEFAULT_PAGE_SIZE),
        ]);
        paginatedResponse($result['items'], $result['total'], $result['page'], $result['perPage']);
    }

    // POST /tasks
    public function create(): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        $data = validate(input(), [
            'title'           => 'required|min:5|max:200',
            'description'     => 'required|min:10',
            'assigned_to'     => 'required|exists:users,id',
            'priority'        => 'required|in:low,medium,high,urgent',
            'due_date'        => 'required|date',
            'project_id'      => 'exists:projects,id',
            'estimated_hours' => 'numeric|min:0',
            'parent_task_id'  => 'exists:tasks,id',
        ]);

        try {
            $id = $this->service->createTask($user, $data);
            successResponse(['id' => $id], 'Task created successfully', 201);
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // GET /tasks/:id
    public function show(int $id): void
    {
        $user = requireAuth();
        try {
            successResponse($this->service->getTask($id, $user));
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 404);
        }
    }

    // PUT /tasks/:id
    public function update(int $id): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        $data = validate(input(), [
            'title'       => 'min:5|max:200',
            'description' => 'min:10',
            'assigned_to' => 'exists:users,id',
            'priority'    => 'in:low,medium,high,urgent',
            'due_date'    => 'date',
            'status'      => 'in:pending,in_progress,completed,overdue',
        ]);

        try {
            $this->service->updateTask($id, $user, $data);
            successResponse(null, 'Task updated successfully');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // DELETE /tasks/:id
    public function delete(int $id): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        try {
            $this->service->deleteTask($id, $user);
            successResponse(null, 'Task deleted successfully');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // PATCH /tasks/:id/status
    public function updateStatus(int $id): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'status'  => 'required|in:pending,in_progress,completed',
            'remarks' => 'max:500',
        ]);

        try {
            $result = $this->service->updateStatus($id, $user, $data);
            successResponse($result, 'Status updated successfully');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // POST /tasks/:id/comments
    public function addComment(int $id): void
    {
        $user = requireAuth();
        $data = validate(input(), ['comment' => 'required|min:1|max:1000']);
        try {
            $result = $this->service->addComment($id, $user, $data['comment']);
            successResponse($result, 'Comment added', 201);
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // GET /tasks/assigned
    public function assigned(): void
    {
        $user = requireAuth();
        successResponse($this->service->getAssignedTasks($user, input('status')));
    }

    // GET /tasks/created
    public function created(): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        successResponse($this->service->getCreatedTasks($user, input('status')));
    }

    // GET /tasks/stats
    public function stats(): void
    {
        $user = requireAuth();
        successResponse($this->service->getStats($user));
    }

    // POST /tasks/:id/timer/start
    public function startTimer(int $id): void
    {
        $user = requireAuth();
        try {
            successResponse($this->service->startTimer($id, $user), 'Timer started');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // POST /tasks/:id/timer/stop
    public function stopTimer(int $id): void
    {
        $user = requireAuth();
        try {
            $result = $this->service->stopTimer($id, $user, input('description'));
            successResponse($result, 'Timer stopped');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 404);
        }
    }

    // POST /tasks/:id/time-entries
    public function addTimeEntry(int $id): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'duration_minutes' => 'required|numeric|min:1',
            'description'      => 'max:1000',
            'date'             => 'date',
        ]);
        try {
            $entryId = $this->service->addTimeEntry($id, $user, $data);
            successResponse(['id' => $entryId], 'Time entry added');
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 400);
        }
    }

    // GET /tasks/:id/time-logs
    public function getTimeLogs(int $id): void
    {
        $user = requireAuth();
        try {
            successResponse($this->service->getTimeLogs($id, $user));
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 403);
        }
    }

    // GET /tasks/:id/activity
    public function getActivityLog(int $id): void
    {
        requireAuth();
        try {
            successResponse($this->service->getActivityLog($id, []));
        } catch (RuntimeException $e) {
            errorResponse($e->getMessage(), $e->getCode() ?: 404);
        }
    }

    // GET /tasks/active-timer
    public function activeTimer(): void
    {
        $user = requireAuth();
        successResponse($this->service->getActiveTimer($user));
    }
}
