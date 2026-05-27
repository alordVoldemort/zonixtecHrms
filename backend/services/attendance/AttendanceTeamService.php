<?php
/**
 * AttendanceTeamService
 * Team-level and HR-level attendance views:
 * teamAttendance, overview, allEmployeesAttendance, monthlyAllEmployees, employeeMonthly.
 */
class AttendanceTeamService
{
    private AttendanceRepository $repo;

    public function __construct()
    {
        $this->repo = new AttendanceRepository();
    }

    // ─── Team Attendance ─────────────────────────────────────────────────────

    public function teamAttendance(array $user, string $date): array
    {
        $team    = $this->repo->getTeamAttendance($date, $user['role'], $user['id'] ?? null, $user['department_id'] ?? null);
        $summary = ['total' => count($team), 'present' => 0, 'half_day' => 0, 'absent' => 0, 'not_punched' => 0];

        foreach ($team as $m) {
            match ($m['status']) {
                'present'  => $summary['present']++,
                'half_day' => $summary['half_day']++,
                'absent'   => $summary['absent']++,
                default    => $summary['not_punched']++,
            };
        }

        return ['date' => $date, 'team' => $team, 'summary' => $summary];
    }

    // ─── HR Overview ─────────────────────────────────────────────────────────

    public function overview(string $date): array
    {
        $total          = $this->repo->getActiveEmployeeCount();
        $stats          = $this->repo->getDateAttendanceStats($date);
        $onLeave        = $this->repo->getOnLeaveCount($date);
        $present        = (int) ($stats['present']  ?? 0);
        $halfDay        = (int) ($stats['half_day'] ?? 0);
        $recordedAbsent = (int) ($stats['absent']   ?? 0);
        $wfh            = (int) ($stats['wfh']      ?? 0);

        // Use only employees with actual attendance records in denominator
        // (same formula as ReportService) so the rate matches the Reports page.
        $denom          = $present + $halfDay + $recordedAbsent;
        $attendanceRate = $denom > 0
            ? round(($present + $halfDay * 0.5) / $denom * 100, 1)
            : 0.0;

        return [
            'date'             => $date,
            'total_employees'  => (int) $total,
            'present_today'    => $present,
            'half_day_today'   => $halfDay,
            'absent_today'     => $total - $present - $halfDay - $wfh - $onLeave,
            'on_leave_today'   => $onLeave,
            'late_today'       => (int) ($stats['late'] ?? 0),
            'wfh_today'        => $wfh,
            'attendance_rate'  => $attendanceRate,
        ];
    }

    // ─── All Employees Attendance ─────────────────────────────────────────────

    public function allEmployeesAttendance(string $date, ?string $dept, ?string $status, ?string $search): array
    {
        $employees = $this->repo->getAllEmployees($date, $dept, $status, $search);

        $nowIST       = new \DateTime('now', new \DateTimeZone('Asia/Kolkata'));
        $todayIST     = $nowIST->format('Y-m-d');
        $currentIST   = $nowIST->format('H:i:s');
        $isPastCutoff = $this->isWorkdayPastCutoff($date, $todayIST, $currentIST);
        $onLeaveSet   = $isPastCutoff ? $this->repo->getOnLeaveUsers($date) : [];

        $summary = [
            'total'       => count($employees),
            'present'     => 0, 'half_day'    => 0, 'absent'      => 0,
            'wfh'         => 0, 'leave'       => 0, 'late'        => 0,
            'not_punched' => 0,
        ];

        foreach ($employees as &$emp) {
            if ($emp['punch_in']) {
                match ($emp['status']) {
                    'present'  => $summary['present']++,
                    'half_day' => $summary['half_day']++,
                    'wfh'      => $summary['wfh']++,
                    'leave'    => $summary['leave']++,
                    'absent'   => $summary['absent']++,
                    default    => $summary['present']++,
                };
                if (!empty($emp['is_late'])) $summary['late']++;
            } else {
                if (isset($onLeaveSet[(int) $emp['id']])) {
                    $emp['status']   = 'leave';
                    $emp['computed'] = true;
                    $summary['leave']++;
                } elseif ($isPastCutoff) {
                    $emp['status']   = 'absent';
                    $emp['computed'] = true;
                    $summary['absent']++;
                } else {
                    $summary['not_punched']++;
                }
            }
        }
        unset($emp);

        return ['date' => $date, 'employees' => $employees, 'summary' => $summary];
    }

    // ─── Monthly All Employees ────────────────────────────────────────────────

    public function monthlyAllEmployees(int $month, int $year, ?string $search, ?string $dept): array
    {
        $range     = getMonthRange($month, $year);
        $employees = $this->repo->getMonthlyByEmployee($range['start'], $range['end'], $dept, $search);

        $employees = array_map(function ($emp) {
            $late = (int) $emp['late'];
            return array_merge($emp, [
                'total_records' => (int) $emp['total_records'],
                'present'       => (int) $emp['present'],
                'half_day'      => (int) $emp['half_day'],
                'absent'        => (int) $emp['absent'],
                'wfh'           => (int) $emp['wfh'],
                'leave'         => (int) $emp['leave'],
                'late'          => $late,
                'late_penalty'  => $this->latePenaltyTier($late),
                'total_hours'   => (float) $emp['total_hours'],
                'avg_hours'     => (float) $emp['avg_hours'],
            ]);
        }, $employees);

        $cutoff = $this->computeAbsentCutoff($range['start'], $range['end']);

        if ($cutoff !== null) {
            $holidays     = $this->buildHolidaySet($this->repo->getHolidaysInRange($range['start'], $cutoff));
            $expectedWD   = $this->countWorkingDays($range['start'], $cutoff, $holidays);
            $recordsMap   = $this->repo->getRecordCountUpToCutoff($range['start'], $cutoff);
            $leaveInAtt   = $this->repo->getLeaveInAttUpToCutoff($range['start'], $cutoff);
            $absCovered   = $this->repo->getAbsentCoveredByLeave($range['start'], $range['end']);
            $lvRows       = $this->repo->getLeaveDaysByUser($range['start'], $cutoff);
            $leaveDaysMap = $this->computeLeaveDaysMap($lvRows, $range['start'], $cutoff, $holidays);

            $employees = array_map(function ($emp) use ($expectedWD, $leaveDaysMap, $recordsMap, $leaveInAtt, $absCovered) {
                $uid         = (int) $emp['id'];
                $lvDays      = $leaveDaysMap[$uid] ?? 0;
                $recs        = $recordsMap[$uid] ?? 0;
                $lvInAtt     = $leaveInAtt[$uid] ?? 0;
                $absCov      = $absCovered[$uid] ?? 0;
                $extraLv     = max(0, $lvDays - $lvInAtt);
                $synAbsent   = max(0, $expectedWD - $recs - $extraLv);
                $finalAbsent = max(0, ($emp['absent'] + $synAbsent) - $absCov);
                return array_merge($emp, ['absent' => $finalAbsent]);
            }, $employees);
        }

        return [
            'month'     => $month,
            'year'      => $year,
            'period'    => $range['start'] . ' to ' . $range['end'],
            'employees' => $employees,
        ];
    }

    // ─── Employee Monthly ─────────────────────────────────────────────────────

    public function employeeMonthly(int $empId, int $month, int $year): array
    {
        $range    = getMonthRange($month, $year);
        $employee = $this->repo->getEmployee($empId);
        if (!$employee) { errorResponse('Employee not found', 404); }

        $rawRecords = $this->repo->getEmployeeMonthly($empId, $range['start'], $range['end']);
        $formatted  = array_map([$this, 'formatRecord'], $rawRecords);
        $approved   = $this->repo->getApprovedLeavesForEmployee($empId, $range['start'], $range['end']);
        $holidaySet = $this->buildHolidaySet($this->repo->getHolidaysInRange($range['start'], $range['end']));
        $synthetic  = $this->buildSyntheticRecords($rawRecords, $approved, $holidaySet, $range['start'], $range['end']);
        $allRecords = $this->mergeAndSort($formatted, $synthetic);

        $summary = ['present' => 0, 'half_day' => 0, 'absent' => 0, 'leave' => 0, 'wfh' => 0];
        foreach ($allRecords as $rec) {
            if (isset($summary[$rec['status']])) $summary[$rec['status']]++;
        }

        return [
            'employee' => $employee,
            'records'  => $allRecords,
            'period'   => ['month' => $month, 'year' => $year],
            'summary'  => $summary,
        ];
    }

    // ─── Private Helpers ─────────────────────────────────────────────────────

    private function latePenaltyTier(int $lateMarks): string
    {
        if ($lateMarks >= LATE_FULL_DAY_PENALTY_MARKS) return 'full_day';
        if ($lateMarks >= LATE_HALF_DAY_PENALTY_MARKS) return 'half_day';
        return 'none';
    }

    private function formatRecord(array $r): array
    {
        return [
            'id'           => (int) $r['id'],
            'date'         => $r['date'],
            'punchIn'      => $r['punch_in'],
            'punchOut'     => $r['punch_out'],
            'status'       => $r['status'],
            'workingHours' => isset($r['working_hours']) && $r['working_hours'] !== null ? (float) $r['working_hours'] : null,
            'remarks'      => $r['remarks'] ?? $r['notes'] ?? null,
            'isLate'       => (bool) ($r['is_late'] ?? 0),
            'leaveType'    => null,
            'synthetic'    => false,
        ];
    }

    private function buildSyntheticRecords(
        array  $rawRecords,
        array  $approvedLeaves,
        array  $holidaySet,
        string $rangeStart,
        string $rangeEnd
    ): array {
        $recorded = [];
        foreach ($rawRecords as $r) { $recorded[$r['date']] = true; }

        $leaveDateMap = [];
        foreach ($approvedLeaves as $lv) {
            $cur = new \DateTime($lv['start_date']);
            $end = new \DateTime($lv['end_date']);
            while ($cur <= $end) {
                $d = $cur->format('Y-m-d');
                if ($d >= $rangeStart && $d <= $rangeEnd) {
                    $leaveDateMap[$d] = $lv['leave_type'];
                }
                $cur->modify('+1 day');
            }
        }

        $nowIST       = new \DateTime('now', new \DateTimeZone('Asia/Kolkata'));
        $todayStr     = $nowIST->format('Y-m-d');
        $currentTime  = $nowIST->format('H:i:s');
        $absentCutoff = '18:00:00';
        $synthetic    = [];
        $cur          = new \DateTime($rangeStart);
        $endDt        = new \DateTime($rangeEnd);

        while ($cur <= $endDt) {
            $d   = $cur->format('Y-m-d');
            $dow = (int) $cur->format('w');

            if (isset($recorded[$d]) || $dow === 0 || $dow === 6 || isset($holidaySet[$d])) {
                $cur->modify('+1 day'); continue;
            }
            if ($d > $todayStr) { $cur->modify('+1 day'); continue; }
            if ($d === $todayStr && $currentTime < $absentCutoff) { $cur->modify('+1 day'); continue; }

            $synthetic[] = isset($leaveDateMap[$d])
                ? ['id' => 0, 'date' => $d, 'punchIn' => null, 'punchOut' => null, 'status' => 'leave',
                   'workingHours' => null, 'remarks' => null, 'isLate' => false,
                   'leaveType' => $leaveDateMap[$d], 'synthetic' => true]
                : ['id' => 0, 'date' => $d, 'punchIn' => null, 'punchOut' => null, 'status' => 'absent',
                   'workingHours' => null, 'remarks' => null, 'isLate' => false,
                   'leaveType' => null, 'synthetic' => true];

            $cur->modify('+1 day');
        }

        return $synthetic;
    }

    private function mergeAndSort(array $actual, array $synthetic): array
    {
        $all = array_merge($actual, $synthetic);
        usort($all, fn($a, $b) => strcmp($a['date'], $b['date']));
        return $all;
    }

    private function buildHolidaySet(array $holidays): array
    {
        $set = [];
        foreach ($holidays as $h) { $set[$h['date']] = true; }
        return $set;
    }

    private function isWorkdayPastCutoff(string $date, string $todayIST, string $currentIST): bool
    {
        $dow = (int) (new \DateTime($date))->format('w');
        if ($dow === 0 || $dow === 6) return false;
        if ($date === $todayIST) return $currentIST >= '18:00:00';
        return $date < $todayIST;
    }

    private function computeAbsentCutoff(string $start, string $end): ?string
    {
        $now   = new \DateTime('now', new \DateTimeZone('Asia/Kolkata'));
        $today = $now->format('Y-m-d');
        $time  = $now->format('H:i:s');

        if ($today < $start) return null;
        if ($today > $end)   return $end;

        if ($time < '18:00:00') {
            $yesterday = (clone $now)->modify('-1 day')->format('Y-m-d');
            return $yesterday < $start ? null : $yesterday;
        }
        return $today;
    }

    private function countWorkingDays(string $start, string $end, array $holidays): int
    {
        $count = 0;
        $cur   = new \DateTime($start);
        $endDt = new \DateTime($end);
        while ($cur <= $endDt) {
            $dow = (int) $cur->format('w');
            if ($dow !== 0 && $dow !== 6 && !isset($holidays[$cur->format('Y-m-d')])) $count++;
            $cur->modify('+1 day');
        }
        return $count;
    }

    private function computeLeaveDaysMap(array $lvRows, string $start, string $cutoff, array $holidays): array
    {
        $map     = [];
        $counted = [];
        foreach ($lvRows as $row) {
            $uid  = (int) $row['user_id'];
            $cur  = new \DateTime(max($row['start_date'], $start));
            $endD = new \DateTime(min($row['end_date'], $cutoff));
            while ($cur <= $endD) {
                $d   = $cur->format('Y-m-d');
                $dow = (int) $cur->format('w');
                if ($dow !== 0 && $dow !== 6 && !isset($holidays[$d]) && !isset($counted[$uid][$d])) {
                    $map[$uid] = ($map[$uid] ?? 0) + 1;
                    $counted[$uid][$d] = true;
                }
                $cur->modify('+1 day');
            }
        }
        return $map;
    }
}
