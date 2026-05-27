<?php

require_once __DIR__ . '/../../helpers/datetime.php';

class ReportService
{
    private ReportRepository $repo;

    public function __construct()
    {
        $this->repo = new ReportRepository();
    }

    public function getAttendance(string $startDate, string $endDate, ?string $departmentId): array
    {
        $workingDays = 0;
        $cursor      = new DateTime($startDate);
        $finish      = new DateTime($endDate);
        while ($cursor <= $finish) {
            if ((int) $cursor->format('N') < 6) $workingDays++;
            $cursor->modify('+1 day');
        }

        $agg           = $this->repo->getAttendanceAggregate($startDate, $endDate, $departmentId);
        $totalPresent  = (int) ($agg['total_present']   ?? 0);
        $totalAbsent   = (int) ($agg['total_absent']    ?? 0);
        $totalHalfDays = (int) ($agg['total_half_days'] ?? 0);
        $totalLeaves   = $this->repo->getApprovedLeaveDaysInRange($endDate, $startDate, $departmentId);

        $denominator = $totalPresent + $totalAbsent + $totalHalfDays;
        $avgRate     = $denominator > 0 ? round(($totalPresent + $totalHalfDays * 0.5) / $denominator * 100, 1) : 0.0;

        return [
            'total_working_days'  => $workingDays,
            'avg_attendance_rate' => $avgRate,
            'total_present'       => $totalPresent,
            'total_absent'        => $totalAbsent,
            'total_half_days'     => $totalHalfDays,
            'total_leaves'        => (int) $totalLeaves,
        ];
    }

    public function getLeave(string $startDate, string $endDate, ?string $departmentId): array
    {
        $counts            = $this->repo->getLeaveRequestCounts($endDate, $startDate, $departmentId);
        $totalApprovedDays = $this->repo->getApprovedLeaveDaysInRange($endDate, $startDate, $departmentId);
        $empCount          = $this->repo->getActiveEmployeeCount($departmentId);
        $avgPerEmployee    = $empCount > 0 ? round($totalApprovedDays / $empCount, 1) : 0.0;
        $typeRows          = $this->repo->getLeaveTypeBreakdown($endDate, $startDate, $departmentId);

        $typeBreakdown = [];
        foreach ($typeRows as $row) {
            $typeBreakdown[] = [
                'leave_type'      => $row['leave_type'],
                'total_requests'  => (int) $row['total_requests'],
                'approved_count'  => (int) $row['approved_count'],
                'pending_count'   => (int) $row['pending_count'],
                'rejected_count'  => (int) $row['rejected_count'],
                'approved_days'   => (int) $row['approved_days'],
            ];
        }

        return [
            'total_approved'          => (int) ($counts['total_approved'] ?? 0),
            'total_rejected'          => (int) ($counts['total_rejected'] ?? 0),
            'total_pending'           => (int) ($counts['total_pending']  ?? 0),
            'total_approved_days'     => (int) $totalApprovedDays,
            'avg_leaves_per_employee' => $avgPerEmployee,
            'type_breakdown'          => $typeBreakdown,
        ];
    }

    public function getPayroll(int $month, int $year, ?string $departmentId): array
    {
        $summary = $this->repo->getPayrollSummary($month, $year, $departmentId);
        return [
            'total_payout'     => round((float) ($summary['total_payout']     ?? 0), 2),
            'total_deductions' => round((float) ($summary['total_deductions'] ?? 0), 2),
            'avg_salary'       => round((float) ($summary['avg_salary']       ?? 0), 2),
            'highest_salary'   => round((float) ($summary['highest_salary']   ?? 0), 2),
            'lowest_salary'    => round((float) ($summary['lowest_salary']    ?? 0), 2),
        ];
    }

    public function getEmployees(?string $startDate, ?string $endDate): array
    {
        $stats      = $this->repo->getEmployeeOverallStats();
        $newJoiners = ($startDate && $endDate) ? $this->repo->getNewJoiners($startDate, $endDate) : 0;
        $exits      = ($startDate && $endDate) ? $this->repo->getExits($startDate, $endDate) : 0;

        return [
            'overview' => [
                'total'       => (int) ($stats['total']    ?? 0),
                'active'      => (int) ($stats['active']   ?? 0),
                'inactive'    => (int) ($stats['inactive'] ?? 0),
                'on_leave'    => (int) ($stats['on_leave'] ?? 0),
                'new_joiners' => $newJoiners,
                'exits'       => $exits,
            ],
            'by_department' => $this->repo->getEmployeesByDepartment(),
            'recent_joins'  => $this->repo->getRecentJoins(),
        ];
    }

    public function getTaskStats(): array
    {
        return $this->repo->getTaskStats();
    }

    public function getTaskTrend(string $range): array
    {
        $days         = match($range) { 'week' => 7, 'quarter' => 90, 'year' => 365, default => 30 };
        $createdMap   = $this->repo->getTaskCreatedByDay($days);
        $completedMap = $this->repo->getTaskCompletedByDay($days);

        return $this->buildTrendPoints($days, function (string $dd) use ($createdMap, $completedMap) {
            return ['created' => $createdMap[$dd] ?? 0, 'completed' => $completedMap[$dd] ?? 0];
        });
    }

    public function getAttendanceTrend(string $range): array
    {
        $days   = match($range) { 'week' => 7, 'quarter' => 90, 'year' => 365, default => 30 };
        $byDate = $this->repo->getAttendanceByDay($days);

        return $this->buildTrendPoints($days, function (string $dd) use ($byDate) {
            return [
                'present' => (int) ($byDate[$dd]['present'] ?? 0),
                'absent'  => (int) ($byDate[$dd]['absent']  ?? 0),
                'late'    => (int) ($byDate[$dd]['late']    ?? 0),
            ];
        });
    }

    public function getDeptStats(): array
    {
        return $this->repo->getDeptStats();
    }

    private function buildTrendPoints(int $days, callable $aggregator): array
    {
        $step   = $days > 30 ? (int) ceil($days / 12) : 1;
        $result = [];

        for ($i = $days - 1; $i >= 0; $i -= $step) {
            $accumulated = null;
            for ($j = 0; $j < $step && ($i - $j) >= 0; $j++) {
                $dd   = date('Y-m-d', strtotime('-' . ($i - $j) . ' days'));
                $vals = $aggregator($dd);
                if ($accumulated === null) {
                    $accumulated = array_fill_keys(array_keys($vals), 0);
                }
                foreach ($vals as $k => $v) $accumulated[$k] += $v;
            }
            $result[] = array_merge(['date' => date('M j', strtotime('-' . $i . ' days'))], $accumulated ?? []);
        }

        return $result;
    }
}
