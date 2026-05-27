<?php
/**
 * AttendanceReportService
 * Personal attendance reports: history, monthly calendar, and stats.
 */
class AttendanceReportService
{
    private AttendanceRepository $repo;

    public function __construct()
    {
        $this->repo = new AttendanceRepository();
    }

    // ─── History ─────────────────────────────────────────────────────────────

    public function history(array $user, int $month, int $year): array
    {
        $range = getMonthRange($month, $year);
        return [
            'attendance' => $this->repo->getRecords($user['id'], $range['start'], $range['end']),
            'holidays'   => $this->repo->getHolidaysInRange($range['start'], $range['end']),
            'leaves'     => $this->repo->getLeavesInRange($user['id'], $range['start'], $range['end']),
            'period'     => ['month' => $month, 'year' => $year, 'start' => $range['start'], 'end' => $range['end']],
        ];
    }

    // ─── Monthly ─────────────────────────────────────────────────────────────

    public function monthly(array $user, int $month, int $year): array
    {
        $range        = getMonthRange($month, $year);
        $rawRecords   = $this->repo->getRecords($user['id'], $range['start'], $range['end'], 'ASC');
        $statusCounts = $this->repo->getStatusCounts($user['id'], $range['start'], $range['end']);
        $totalHours   = $this->repo->getTotalHours($user['id'], $range['start'], $range['end']);
        $holidays     = $this->repo->getHolidayCount($range['start'], $range['end']);
        $leaveDays    = $this->repo->getApprovedLeaveDays($user['id'], $range['start'], $range['end']);
        $workingDays  = getWorkingDaysInMonth($month, $year);

        $present = $halfDays = $absent = 0;
        foreach ($statusCounts as $row) {
            match ($row['status']) {
                'present'  => $present  = $row['count'],
                'half_day' => $halfDays = $row['count'],
                'absent'   => $absent   = $row['count'],
                default    => null,
            };
        }

        $formatted  = array_map([$this, 'formatRecord'], $rawRecords);
        $approved   = $this->repo->getApprovedLeaves($user['id'], $range['start'], $range['end']);
        $holidaySet = $this->buildHolidaySet($this->repo->getHolidaysInRange($range['start'], $range['end']));
        $synthetic  = $this->buildSyntheticRecords($rawRecords, $approved, $holidaySet, $range['start'], $range['end']);
        $absent    += count(array_filter($synthetic, fn($r) => $r['status'] === 'absent'));
        $allRecords = $this->mergeAndSort($formatted, $synthetic);

        $lateMarks       = $this->repo->countLateMark($user['id'], $range['start'], $range['end']);
        $latePenalty     = $this->latePenaltyTier($lateMarks);
        $latePenaltyDesc = $this->latePenaltyDesc($lateMarks);

        return [
            'records' => $allRecords,
            'period'  => ['month' => $month, 'year' => $year],
            'summary' => [
                'working_days'          => $workingDays,
                'present'               => $present,
                'half_days'             => $halfDays,
                'absent'                => $absent,
                'on_leave'              => $leaveDays,
                'holidays'              => $holidays,
                'total_hours'           => round($totalHours, 2),
                'late_marks'            => $lateMarks,
                'late_penalty'          => $latePenalty,
                'late_penalty_desc'     => $latePenaltyDesc,
                'attendance_percentage' => $workingDays > 0
                    ? round((($present + ($halfDays * 0.5)) / $workingDays) * 100, 2)
                    : 0,
            ],
        ];
    }

    // ─── Stats ───────────────────────────────────────────────────────────────

    public function stats(array $user): array
    {
        $range      = getMonthRange();
        $monthStats = $this->repo->getMonthlyStats($user['id'], $range['start'], $range['end']);
        $streak     = $this->calculateStreak(
            $this->repo->getStreakRecords($user['id']),
            todayIST()
        );

        return [
            'this_month' => [
                'present'    => (int) $monthStats['present'],
                'half_days'  => (int) $monthStats['half_days'],
                'absent'     => (int) $monthStats['absent'],
                'late_marks' => (int) $monthStats['late_marks'],
                'avg_hours'  => round($monthStats['avg_hours'] ?? 0, 2),
            ],
            'streak' => $streak,
        ];
    }

    // ─── Private Helpers ─────────────────────────────────────────────────────

    private function latePenaltyTier(int $lateMarks): string
    {
        if ($lateMarks >= LATE_FULL_DAY_PENALTY_MARKS) return 'full_day';
        if ($lateMarks >= LATE_HALF_DAY_PENALTY_MARKS) return 'half_day';
        return 'none';
    }

    private function latePenaltyDesc(int $lateMarks): string
    {
        if ($lateMarks >= LATE_FULL_DAY_PENALTY_MARKS) return '1 full day leave deducted (6+ late marks)';
        if ($lateMarks >= LATE_HALF_DAY_PENALTY_MARKS) return '1 half day deducted from leave balance (5+ late marks)';
        if ($lateMarks > 0) {
            $next3     = (int) ceil($lateMarks / LATE_HALF_DAY_TRIGGER) * LATE_HALF_DAY_TRIGGER;
            $remaining = $next3 - $lateMarks;
            return "{$lateMarks} late mark(s) — {$remaining} more until next half day deduction";
        }
        return '';
    }

    private function calculateStreak(array $records, string $today): int
    {
        $streak    = 0;
        $checkDate = dateTimeIST($today);

        foreach ($records as $rec) {
            if ($rec['date'] === $checkDate->format('Y-m-d')) {
                $streak++;
                $checkDate->modify('-1 day');
                while (isWeekend($checkDate->format('Y-m-d'))) {
                    $checkDate->modify('-1 day');
                }
            } else {
                break;
            }
        }
        return $streak;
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
}
