<?php

/**
 * Employee Controller
 *
 * Thin HTTP layer — auth, validate, delegate to EmployeeService, respond.
 */
class EmployeeController extends BaseController{
    private EmployeeService $service;

    public function __construct()
    {
        $this->service = new EmployeeService(new EmployeeRepository());
    }

    // -------------------------------------------------------------------------
    // GET /employees
    // -------------------------------------------------------------------------

    public function index(): void
    {
        $user    = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        $filters = [
            'search'        => input('search'),
            'department_id' => input('department_id'),
            'status'        => input('status'),
            'role'          => input('role'),
        ];
        $page    = max(1, (int) input('page', 1));
        $perPage = min(MAX_PAGE_SIZE, max(1, (int) input('per_page', DEFAULT_PAGE_SIZE)));

        [$employees, $total] = $this->service->getEmployees($user, $filters, $page, $perPage);
        paginatedResponse($employees, $total, $page, $perPage);
    }

    // -------------------------------------------------------------------------
    // POST /employees
    // -------------------------------------------------------------------------

    public function create(): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'employee_id'   => 'nullable|unique:users,employee_id',
            'email'         => 'required|email|unique:users,email',
            'first_name'    => 'required|min:2|max:50',
            'last_name'     => 'required|min:1|max:50',
            'phone'         => 'nullable|min:10|max:15',
            'password'      => 'required|min:8',
            'role'          => 'required|in:intern,employee,team_lead,manager,hr_executive,hr_admin,vp,super_admin',
            'department_id' => 'nullable|exists:departments,id',
            'designation'   => 'nullable|max:100',
            'reporting_to'  => 'nullable|exists:users,id',
            'joining_date'  => 'nullable|date',
        ]);

        $result  = $this->service->createEmployee($data, $user);
        $message = 'Employee created successfully' . ($result['email_sent'] ? '. Welcome email sent.' : '.');
        successResponse($result, $message, 201);
    }

    // -------------------------------------------------------------------------
    // GET /employees/{id}
    // -------------------------------------------------------------------------

    public function show(int $id): void
    {
        $user     = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        $employee = $this->service->getEmployee($id, $user);
        successResponse($employee);
    }

    // -------------------------------------------------------------------------
    // PUT /employees/{id}
    // -------------------------------------------------------------------------

    public function update(int $id): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'email'             => 'email|unique:users,email,' . $id,
            'first_name'        => 'min:2|max:50',
            'last_name'         => 'min:1|max:50',
            'phone'             => 'min:10|max:15',
            'department_id'     => 'exists:departments,id',
            'designation'       => 'max:100',
            'reporting_to'      => 'exists:users,id',
            'address'           => 'max:500',
            'emergency_contact' => 'max:15',
            'blood_group'       => 'in:A+,A-,B+,B-,AB+,AB-,O+,O-',
        ]);

        if (empty($data)) {
            errorResponse('No fields to update', 400);
        }

        $this->service->updateEmployee($id, $data, $user);
        successResponse(null, 'Employee updated successfully');
    }

    // -------------------------------------------------------------------------
    // DELETE /employees/{id}
    // -------------------------------------------------------------------------

    public function delete(int $id): void
    {
        $user = requireRole(['super_admin']);
        $this->service->deleteEmployee($id, $user);
        successResponse(null, 'Employee deactivated');
    }

    // -------------------------------------------------------------------------
    // PATCH /employees/{id}/status
    // -------------------------------------------------------------------------

    public function updateStatus(int $id): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'status' => 'required|in:active,inactive,on_leave,terminated',
        ]);
        $this->service->updateStatus($id, $data['status'], $user);
        successResponse(null, 'Status updated');
    }

    // -------------------------------------------------------------------------
    // GET /employees/team
    // -------------------------------------------------------------------------

    public function team(): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);
        successResponse($this->service->getTeam($user));
    }

    // -------------------------------------------------------------------------
    // GET /employees/hierarchy
    // -------------------------------------------------------------------------

    public function hierarchy(): void
    {
        requireRole(['manager', 'hr_admin', 'vp', 'super_admin']);
        successResponse($this->service->getHierarchy());
    }

    // -------------------------------------------------------------------------
    // PATCH /employees/{id}/role
    // -------------------------------------------------------------------------

    public function updateRole(int $id): void
    {
        $user = requireRole(['super_admin']);
        $data = validate(input(), [
            'role' => 'required|in:employee,team_lead,manager,hr_executive,hr_admin,vp,super_admin',
        ]);
        $this->service->updateEmployeeRole($id, $data['role'], $user);
        successResponse(null, 'Role updated');
    }

    // -------------------------------------------------------------------------
    // POST /employees/salary
    // -------------------------------------------------------------------------

    public function setSalary(): void
    {
        $user      = requireRole(['hr_admin', 'super_admin']);
        $inputData = input();

        // Accept either employee_id or user_id
        if (!isset($inputData['employee_id']) && isset($inputData['user_id'])) {
            $inputData['employee_id'] = $inputData['user_id'];
        }

        $data = validate($inputData, [
            'employee_id'       => 'required|integer',
            'annual_ctc'        => 'numeric|min:0',
            'basic_salary'      => 'numeric|min:0',
            'hra'               => 'numeric|min:0',
            'special_allowance' => 'numeric|min:0',
            'other_allowance'   => 'numeric|min:0',
        ]);

        $result = $this->service->setSalary($data, $user);
        successResponse($result, 'Salary saved successfully');
    }
}
