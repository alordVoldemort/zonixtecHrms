<?php
/**
 * Attendance Controller
 * Thin HTTP layer � authentication, input parsing, and HTTP responses only.
 * All business logic is delegated to the four attendance service classes.
 */

class AttendanceController extends BaseController{
    private AttendanceService               $service;
    private AttendanceReportService         $reportService;
    private AttendanceTeamService           $teamService;
    private AttendanceRegularizationService $regService;
    private AttendanceCronService           $cronService;

    public function __construct()
    {
        $this->service       = new AttendanceService();
        $this->reportService = new AttendanceReportService();
        $this->teamService   = new AttendanceTeamService();
        $this->regService    = new AttendanceRegularizationService();
        $this->cronService   = new AttendanceCronService();
    }

    public function punchIn(): void
    {
        $user  = requireAuth();
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        error_log("Punch-in request from user {$user['id']}: " . json_encode($input));
        successResponse($this->service->punchIn($user, $input), 'Punched in successfully');
    }

    public function punchOut(): void
    {
        successResponse($this->service->punchOut(requireAuth()), 'Punched out successfully');
    }

    public function autoPunchOutAll(): void
    {
        $this->cronService->runCron();
    }

    public function triggerAutoPunchOut(): void
    {
        $user = requireAuth();
        if (!in_array($user['role'], ['hr_admin', 'vp', 'super_admin'])) {
            errorResponse('Forbidden', 403);
        }
        jsonResponse($this->cronService->triggerForHR(input('date', todayIST())));
    }

    public function getPunchState(): void
    {
        successResponse($this->service->getPunchState(requireAuth()));
    }

    public function today(): void
    {
        successResponse($this->service->today(requireAuth()));
    }

    public function history(): void
    {
        $user = requireAuth();
        successResponse($this->reportService->history(
            $user,
            (int) input('month', (int) nowIST('n')),
            (int) input('year',  (int) nowIST('Y'))
        ));
    }

    public function monthly(): void
    {
        $user = requireAuth();
        successResponse($this->reportService->monthly(
            $user,
            (int) input('month', (int) nowIST('n')),
            (int) input('year',  (int) nowIST('Y'))
        ));
    }

    public function stats(): void
    {
        successResponse($this->reportService->stats(requireAuth()));
    }

    public function teamAttendance(): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'super_admin']);
        successResponse($this->teamService->teamAttendance($user, input('date', todayIST())));
    }

    public function overview(): void
    {
        requireRole(['hr_executive', 'hr_admin', 'super_admin', 'vp']);
        successResponse($this->teamService->overview(input('date', todayIST())));
    }

    public function allEmployeesAttendance(): void
    {
        requireRole(['hr_executive', 'hr_admin', 'vp', 'super_admin']);
        successResponse($this->teamService->allEmployeesAttendance(
            input('date', todayIST()),
            input('department'),
            input('status'),
            input('search')
        ));
    }

    public function monthlyAllEmployees(): void
    {
        requireRole(['hr_executive', 'hr_admin', 'super_admin']);
        try {
            successResponse($this->teamService->monthlyAllEmployees(
                (int) input('month', (int) nowIST('n')),
                (int) input('year',  (int) nowIST('Y')),
                input('search'),
                input('department')
            ));
        } catch (\PDOException $e) {
            errorResponse('Database error: ' . $e->getMessage(), 500);
        }
    }

    public function employeeMonthly(): void
    {
        requireRole(['hr_executive', 'hr_admin', 'vp', 'super_admin']);
        $empId = (int) ($_GET['user_id'] ?? 0);
        if (!$empId) { errorResponse('user_id is required', 400); return; }

        try {
            successResponse($this->teamService->employeeMonthly(
                $empId,
                (int) ($_GET['month'] ?? nowIST('n')),
                (int) ($_GET['year']  ?? nowIST('Y'))
            ));
        } catch (\PDOException $e) {
            error_log('employeeMonthly DB error: ' . $e->getMessage());
            errorResponse('Database error fetching attendance: ' . $e->getMessage(), 500);
        }
    }

    public function regularize(): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'date'      => 'required|date',
            'punch_in'  => 'required',
            'punch_out' => 'required',
            'reason'    => 'required|min:10|max:500',
        ]);
        successResponse($this->regService->regularize($user, $data), 'Regularization request submitted');
    }

    public function regularizationRequests(): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'super_admin']);
        successResponse($this->regService->regularizationRequests($user, input('status', 'pending')));
    }

    public function approveRegularization(int $id): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'super_admin']);
        $this->regService->approveRegularization($id, $user);
        successResponse(null, 'Regularization approved');
    }

    public function rejectRegularization(int $id): void
    {
        $user = requireRole(['team_lead', 'manager', 'hr_admin', 'super_admin']);
        $data = validate(input(), ['reason' => 'required|min:10|max:500']);
        $this->regService->rejectRegularization($id, $user, $data['reason']);
        successResponse(null, 'Regularization rejected');
    }
}
