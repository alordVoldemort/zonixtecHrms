<?php

require_once __DIR__ . '/../helpers/datetime.php';

class ReportController extends BaseController{
    private ReportService $service;

    public function __construct()
    {
        $this->service = new ReportService();
    }

    public function attendance(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        $range    = getMonthRange();
        $start    = input('start_date', input('start', $range['start']));
        $end      = input('end_date',   input('end',   $range['end']));
        $deptId   = input('department_id');

        successResponse($this->service->getAttendance($start, $end, $deptId));
    }

    public function leave(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        $start  = input('start_date', input('start', date('Y-01-01')));
        $end    = input('end_date',   input('end',   date('Y-12-31')));
        $deptId = input('department_id');

        successResponse($this->service->getLeave($start, $end, $deptId));
    }

    public function payroll(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        $startDate = input('start', input('start_date'));
        $deptId    = input('department_id');

        if ($startDate) {
            $dt    = new DateTime($startDate);
            $month = (int) $dt->format('n');
            $year  = (int) $dt->format('Y');
        } else {
            $month = (int) input('month', (int) nowIST('n'));
            $year  = (int) input('year',  (int) nowIST('Y'));
        }

        successResponse($this->service->getPayroll($month, $year, $deptId));
    }

    public function employees(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        $start = input('start', input('start_date'));
        $end   = input('end',   input('end_date'));

        successResponse($this->service->getEmployees($start, $end));
    }

    public function export(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        $type   = input('type',   'attendance');
        $format = input('format', 'csv');

        successResponse([
            'message' => 'Export functionality will generate ' . strtoupper($format) . ' file',
            'type'    => $type,
            'format'  => $format,
        ]);
    }

    public function tasks(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getTaskStats());
    }

    public function taskTrend(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getTaskTrend(input('range', 'month')));
    }

    public function attendanceTrend(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getAttendanceTrend(input('range', 'month')));
    }

    public function deptStats(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getDeptStats());
    }
}
