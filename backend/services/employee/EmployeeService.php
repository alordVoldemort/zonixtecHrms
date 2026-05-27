<?php

/**
 * Employee Service
 *
 * Business logic for employee management.
 */
class EmployeeService
{
    public function __construct(private EmployeeRepository $repo) {}

    // -------------------------------------------------------------------------
    // List
    // -------------------------------------------------------------------------

    /**
     * Returns [employees[], total] for pagination.
     */
    public function getEmployees(array $user, array $filters, int $page, int $perPage): array
    {
        $conditions = [];
        $params     = [];

        // Role-based scoping
        if ($user['role'] === 'team_lead') {
            $conditions[] = 'u.reporting_to = ?';
            $params[]     = $user['id'];
        } elseif ($user['role'] === 'manager') {
            $conditions[] = 'u.department_id = ?';
            $params[]     = $user['department_id'];
        }
        // VP, HR Admin, Super Admin: no scope filter — see all

        if (!empty($filters['search'])) {
            $s = '%' . $filters['search'] . '%';
            $conditions[] = '(u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)';
            array_push($params, $s, $s, $s, $s);
        }

        if (!empty($filters['department_id'])) {
            $conditions[] = 'u.department_id = ?';
            $params[]     = $filters['department_id'];
        }

        if (!empty($filters['status'])) {
            $conditions[] = 'u.status = ?';
            $params[]     = $filters['status'];
        }

        if (!empty($filters['role'])) {
            $roles = array_map('trim', explode(',', $filters['role']));
            if (count($roles) > 1) {
                $placeholders = implode(',', array_fill(0, count($roles), '?'));
                $conditions[] = "u.role IN ($placeholders)";
                $params       = array_merge($params, $roles);
            } else {
                $conditions[] = 'u.role = ?';
                $params[]     = $filters['role'];
            }
        }

        $total     = $this->repo->countEmployees($conditions, $params);
        $employees = $this->repo->listEmployees($conditions, $params, $page, $perPage);

        return [$employees, $total];
    }

    // -------------------------------------------------------------------------
    // Create
    // -------------------------------------------------------------------------

    public function createEmployee(array $data, array $creator): array
    {
        if (empty($data['employee_id'])) {
            $data['employee_id'] = $this->repo->generateEmployeeId($data['role'] ?? 'employee');
        }

        $newId = $this->repo->createEmployee([
            'employee_id'   => $data['employee_id'],
            'email'         => $data['email'],
            'first_name'    => $data['first_name'],
            'last_name'     => $data['last_name'],
            'phone'         => $data['phone'] ?? null,
            'password'      => hashPassword($data['password']),
            'role'          => $data['role'],
            'department_id' => $data['department_id'] ?? null,
            'designation'   => $data['designation'] ?? null,
            'reporting_to'  => $data['reporting_to'] ?? null,
            'joining_date'  => $data['joining_date'] ?? todayIST(),
        ]);

        // Initialize leave balance
        $year         = (int) nowIST('Y');
        $currentMonth = (int) nowIST('n');
        $earnedMonths = max(0, $currentMonth - 1);
        $this->repo->createLeaveBalance($newId, $year, 1, $earnedMonths);

        $this->repo->logAudit('employee_created', $newId, null, $data, $creator['id']);

        // Send welcome email (failure is non-fatal)
        $emailSent = false;
        try {
            $emailSent = sendWelcomeEmail(
                $data['email'],
                $data['password'],   // plain text before hashing
                $data['first_name'],
                $data['last_name'],
                $data['employee_id'],
                $data['designation'] ?? '',
                $data['role']
            );
        } catch (Exception $e) {
            error_log('Welcome email error: ' . $e->getMessage());
        }

        return ['id' => $newId, 'email_sent' => $emailSent];
    }

    // -------------------------------------------------------------------------
    // Read
    // -------------------------------------------------------------------------

    public function getEmployee(int $id, array $user): array
    {
        $employee = $this->repo->findById($id);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }

        // Access check
        if ($user['role'] === 'team_lead' && $employee['reporting_to'] !== $user['id']) {
            errorResponse('Access denied', 403);
        }
        if ($user['role'] === 'manager' && $employee['department_id'] !== $user['department_id']) {
            errorResponse('Access denied', 403);
        }

        // Strip sensitive fields
        unset(
            $employee['password'],
            $employee['otp'],
            $employee['otp_expires_at'],
            $employee['reset_token'],
            $employee['reset_token_expires_at']
        );

        // Salary (HR Admin / VP only)
        if (hasMinimumRole($user, 'hr_admin') || $user['role'] === 'vp') {
            $employee['salary'] = $this->repo->getSalaryHistory($id);
        }

        // Task stats
        $taskRow = $this->repo->getTaskStats($id);
        $employee['task_stats'] = [
            'total'       => (int)($taskRow['total']       ?? 0),
            'completed'   => (int)($taskRow['completed']   ?? 0),
            'in_progress' => (int)($taskRow['in_progress'] ?? 0),
            'pending'     => (int)($taskRow['pending']     ?? 0),
            'overdue'     => (int)($taskRow['overdue']     ?? 0),
        ];

        $total     = $employee['task_stats']['total'];
        $completed = $employee['task_stats']['completed'];
        $employee['performance_score'] = $total > 0 ? round(($completed / $total) * 100) : 0;

        // Attendance stats (current month)
        $attRow = $this->repo->getAttendanceStats($id);
        $employee['attendance_stats'] = [
            'total_days'   => (int)($attRow['total_days']   ?? 0),
            'present_days' => (int)($attRow['present_days'] ?? 0) + (int)($attRow['half_day_days'] ?? 0),
            'absent_days'  => (int)($attRow['absent_days']  ?? 0),
            'leave_days'   => (int)($attRow['leave_days']   ?? 0),
            'holiday_days' => (int)($attRow['holiday_days'] ?? 0),
        ];

        return $employee;
    }

    // -------------------------------------------------------------------------
    // Update
    // -------------------------------------------------------------------------

    public function updateEmployee(int $id, array $data, array $user): void
    {
        $employee = $this->repo->findRaw($id);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }
        $this->repo->updateEmployee($id, $data);
        $this->repo->logAudit('employee_updated', $id, $employee, $data, $user['id']);
    }

    public function updateStatus(int $id, string $status, array $user): void
    {
        $employee = $this->repo->findRaw($id);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }
        $this->repo->updateStatus($id, $status);
        $this->repo->logAudit(
            'employee_status_changed',
            $id,
            ['status' => $employee['status']],
            ['status' => $status],
            $user['id']
        );
    }

    public function updateEmployeeRole(int $id, string $role, array $user): void
    {
        $employee = $this->repo->findRaw($id);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }
        $this->repo->updateRole($id, $role);
        $this->repo->logAudit(
            'employee_role_changed',
            $id,
            ['role' => $employee['role']],
            ['role' => $role],
            $user['id']
        );
    }

    // -------------------------------------------------------------------------
    // Delete
    // -------------------------------------------------------------------------

    public function deleteEmployee(int $id, array $user): void
    {
        $employee = $this->repo->findRaw($id);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }
        if ((int)$employee['id'] === (int)$user['id']) {
            errorResponse('Cannot delete yourself', 400);
        }
        $this->repo->softDelete($id);
        $this->repo->logAudit('employee_deactivated', $id, $employee, null, $user['id']);
    }

    // -------------------------------------------------------------------------
    // Team / hierarchy
    // -------------------------------------------------------------------------

    public function getTeam(array $user): array
    {
        $conditions = ["u.status = 'active'"];
        $params     = [];

        if ($user['role'] === 'team_lead') {
            $conditions[] = 'u.reporting_to = ?';
            $params[]     = $user['id'];
        } elseif ($user['role'] === 'manager') {
            if (!empty($user['department_id'])) {
                $conditions[] = '(u.department_id = ? OR u.reporting_to = ?)';
                $params[]     = $user['department_id'];
                $params[]     = $user['id'];
            } else {
                $conditions[] = 'u.reporting_to = ?';
                $params[]     = $user['id'];
            }
            $conditions[] = 'u.id != ?';
            $conditions[] = "u.role NOT IN ('manager', 'hr_admin', 'vp', 'super_admin')";
            $params[]     = $user['id'];
        }
        // VP, HR Admin, Super Admin: no filter — see all active

        return $this->repo->getTeamMembers($conditions, $params);
    }

    public function getHierarchy(): array
    {
        $users = $this->repo->getAllActiveUsers();
        return $this->buildHierarchy($users);
    }

    // -------------------------------------------------------------------------
    // Salary
    // -------------------------------------------------------------------------

    public function setSalary(array $data, array $user): array
    {
        // Derive components from annual CTC if provided
        if (!empty($data['annual_ctc']) && $data['annual_ctc'] > 0) {
            $monthly                   = (float)$data['annual_ctc'] / 12;
            $data['basic_salary']      = round($monthly * 0.50,   2);
            $data['hra']               = round($monthly * 0.25,   2);
            $data['special_allowance'] = round($monthly * 0.0955, 2);
            $data['other_allowance']   = round($monthly * 0.0090, 2);
        }

        if (empty($data['basic_salary']) && empty($data['annual_ctc'])) {
            errorResponse('Either annual_ctc or basic_salary is required', 400);
        }

        $employee = $this->repo->findRaw((int)$data['employee_id']);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }

        $salaryData = [
            'basic_salary'      => $data['basic_salary'],
            'hra'               => $data['hra'] ?? 0,
            'special_allowance' => $data['special_allowance'] ?? 0,
            'other_allowance'   => $data['other_allowance'] ?? 0,
            'annual_ctc'        => (float)($data['annual_ctc'] ?? 0),
            'effective_from'    => date('Y-m-d'),
        ];

        $existing = $this->repo->getLatestSalary((int)$data['employee_id']);
        if ($existing) {
            $this->repo->updateSalary($existing['id'], $salaryData);
            $this->repo->logAudit('salary_updated', (int)$data['employee_id'], $existing, $salaryData, $user['id']);
        } else {
            $this->repo->createSalary((int)$data['employee_id'], $salaryData, $user['id']);
            $this->repo->logAudit('salary_created', (int)$data['employee_id'], null, $salaryData, $user['id']);
        }

        return [
            'employee_id'       => $data['employee_id'],
            'annual_ctc'        => $salaryData['annual_ctc'],
            'basic_salary'      => $salaryData['basic_salary'],
            'hra'               => $salaryData['hra'],
            'special_allowance' => $salaryData['special_allowance'],
            'other_allowance'   => $salaryData['other_allowance'],
        ];
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private function buildHierarchy(array $users, ?int $parentId = null): array
    {
        $result = [];
        foreach ($users as $user) {
            if ($user['reporting_to'] === $parentId) {
                $user['children'] = $this->buildHierarchy($users, $user['id']);
                $result[]         = $user;
            }
        }
        return $result;
    }
}
