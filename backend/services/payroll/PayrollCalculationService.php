<?php

/**
 * Payroll Calculation Service
 *
 * All salary computation logic: components, LOP, deductions, synthetic absents,
 * attendance stats. Uses request-scoped memoization to avoid repeated DB hits
 * during bulk generation (same user/month queried multiple times).
 */
class PayrollCalculationService
{
    /** Request-scoped cache. Keys: salary_{uid}, att_{uid}_{s}_{e}, synthetic_{...}, holidays_{...} */
    private array $_cache = [];

    public function __construct(private PayrollRepository $repo) {}

    // -------------------------------------------------------------------------
    // Main entry point
    // -------------------------------------------------------------------------

    /**
     * Calculate a full payslip for a user and month.
     * Returns ['message' => '...'] if no salary record is configured.
     */
    public function calculatePayslip(array $user, int $month, int $year): array
    {
        $range = getMonthRange($month, $year);

        // ── 1. Salary components ──────────────────────────────────────────
        $salaryRecord = $this->getSalaryRecord((int) $user['id']);
        if (!$salaryRecord) {
            return ['message' => 'Salary information not configured', 'month' => $month, 'year' => $year];
        }
        $components  = $this->resolveSalaryComponents($salaryRecord);
        $gross       = $components['gross'];
        $workingDays = PAYROLL_WORKING_DAYS;
        $perDay      = $gross > 0 ? ($gross / $workingDays) : 0.0;

        // ── 2. Attendance summary ─────────────────────────────────────────
        $attRow      = $this->getAttendanceSummaryForMonth((int) $user['id'], $range);
        $absentCount = (int) ($attRow['absent_count'] ?? 0);
        $lateMarks   = (int) ($attRow['late_marks']   ?? 0);
        $halfDayAtt  = (int) ($attRow['half_days']    ?? 0);

        // ── 3. Synthetic absents (working days with no record) ────────────
        $syntheticAbsent  = $this->getSyntheticAbsents((int) $user['id'], $range);
        $totalAbsentCount = $absentCount + $syntheticAbsent;

        // ── 4. LOP ────────────────────────────────────────────────────────
        $lopResult = $this->resolveLOP(
            (int) $user['id'], $year, $range,
            $lateMarks, $halfDayAtt, $absentCount, $totalAbsentCount
        );

        $totalLop      = $lopResult['total_lop'];
        $paidCasual    = $lopResult['paid_casual'];
        $paidLeaves    = $lopResult['paid_leaves'];
        $totalApproved = $lopResult['total_approved_leaves'];
        $absentCovered = $lopResult['absent_covered_by_leave'];

        // ── 5. Present days for display ───────────────────────────────────
        $presentDays = (float) ($attRow['present']   ?? 0)
                     + ((float) ($attRow['half_days'] ?? 0) * 0.5)
                     + (float) ($attRow['wfh']        ?? 0)
                     + $paidLeaves;

        // ── 6. Deductions ─────────────────────────────────────────────────
        $deductions = $this->resolveDeductions($components['basic'], $totalLop, $perDay);

        return [
            'month'          => $month,
            'year'           => $year,
            'annual_ctc'     => $components['annual_ctc'],
            'working_days'   => $workingDays,
            'present_days'   => $presentDays,
            'leave_days'     => $totalApproved,
            'casual_leaves'  => $paidCasual,
            'per_day_salary' => round($perDay, 2),
            'lop_days'       => round($totalLop, 2),
            'late_marks'     => $lateMarks,
            'late_penalty'   => $lopResult['late_penalty'],
            'absent_days'    => max(0, $totalAbsentCount - $absentCovered),
            'half_day_count' => $halfDayAtt,
            'lop_breakdown'  => $lopResult['breakdown'],
            'earnings'       => [
                'basic'      => $components['basic'],
                'hra'        => $components['hra'],
                'telephonic' => $components['telephonic'],
                'medical'    => $components['medical'],
                'conveyance' => $components['conveyance'],
                'special'    => $components['special'],
                'gross'      => $gross,
            ],
            'deductions'     => $deductions,
            'net_salary'     => round($gross - $deductions['total'], 2),
        ];
    }

    // -------------------------------------------------------------------------
    // Attendance stats (used by list and current payslip)
    // -------------------------------------------------------------------------

    public function getAttendanceStats(int $userId, int $month, int $year): array
    {
        $range        = getMonthRange($month, $year);
        $attRow       = $this->getAttendanceSummaryForMonth($userId, $range);
        $absentCount  = (int) ($attRow['absent_count'] ?? 0);
        $lateMarks    = (int) ($attRow['late_marks']   ?? 0);
        $halfDayCount = (int) ($attRow['half_days']    ?? 0);

        $syntheticAbsent = $this->getSyntheticAbsents($userId, $range);
        $totalAbsent     = $absentCount + $syntheticAbsent;

        $absentCoveredByLeave = 0;
        if ($absentCount > 0) {
            $absentCoveredByLeave = $this->repo->countAbsentsNotCoveredByLeave(
                $userId, $range['start'], $range['end']
            );
        }
        $totalAbsent = max(0, $totalAbsent - $absentCoveredByLeave);

        $latePenalty = 'none';
        if ($lateMarks >= LATE_FULL_DAY_PENALTY_MARKS) {
            $latePenalty = 'full_day';
        } elseif ($lateMarks >= LATE_HALF_DAY_PENALTY_MARKS) {
            $latePenalty = 'half_day';
        }

        return [
            'late_marks'     => $lateMarks,
            'late_penalty'   => $latePenalty,
            'absent_days'    => $totalAbsent,
            'half_day_count' => $halfDayCount,
        ];
    }

    // -------------------------------------------------------------------------
    // Normalize payslip DB row to frontend-friendly keys
    // -------------------------------------------------------------------------

    public function normalizePayslipRow(array $p): array
    {
        $p['professional_tax']     = $p['professional_tax']     ?? $p['tax_deduction']   ?? 0;
        $p['leave_deduction']      = $p['leave_deduction']      ?? $p['other_deduction'] ?? 0;
        $p['employer_pf']          = $p['employer_pf']          ?? $p['esi_deduction']   ?? 0;
        $p['telephonic_allowance'] = $p['telephonic_allowance'] ?? 0;
        $p['medical_allowance']    = $p['medical_allowance']    ?? 0;
        $p['conveyance_allowance'] = $p['conveyance_allowance'] ?? 0;
        $p['casual_leaves_used']   = $p['casual_leaves_used']   ?? 0;
        $p['lop_days']             = $p['lop_days']             ?? 0;
        $p['per_day_salary']       = $p['per_day_salary']       ?? 0;
        $p['annual_ctc']           = $p['annual_ctc']           ?? 0;
        return $p;
    }

    // -------------------------------------------------------------------------
    // Cache-backed salary record
    // -------------------------------------------------------------------------

    public function getSalaryRecord(int $userId): ?array
    {
        $key = 'salary_' . $userId;
        if (!array_key_exists($key, $this->_cache)) {
            $this->_cache[$key] = $this->repo->getLatestSalaryRecord($userId);
        }
        return $this->_cache[$key];
    }

    // -------------------------------------------------------------------------
    // Private calculation helpers
    // -------------------------------------------------------------------------

    private function resolveSalaryComponents(array $record): array
    {
        $annualCTC = !empty($record['annual_ctc']) ? (float) $record['annual_ctc'] : 0.0;

        if ($annualCTC > 0) {
            $monthly    = $annualCTC / 12;
            $c          = SALARY_COMPONENTS;
            $basic      = round($monthly * $c['basic'],      2);
            $hra        = round($monthly * $c['hra'],        2);
            $telephonic = round($monthly * $c['telephonic'], 2);
            $medical    = round($monthly * $c['medical'],    2);
            $conveyance = round($monthly * $c['conveyance'], 2);
            $special    = round($monthly * $c['special'],    2);
        } else {
            // Legacy records: individual column fallback
            $basic      = (float) ($record['basic_salary']      ?? 0);
            $hra        = (float) ($record['hra']               ?? 0);
            $telephonic = 0.0;
            $medical    = 0.0;
            $conveyance = (float) ($record['special_allowance'] ?? 0);
            $special    = (float) ($record['other_allowance']   ?? 0);
        }

        return [
            'annual_ctc' => $annualCTC,
            'basic'      => $basic,
            'hra'        => $hra,
            'telephonic' => $telephonic,
            'medical'    => $medical,
            'conveyance' => $conveyance,
            'special'    => $special,
            'gross'      => round($basic + $hra + $telephonic + $medical + $conveyance + $special, 2),
        ];
    }

    private function resolveDeductions(float $basicSalary, float $lopDays, float $perDaySalary): array
    {
        $employeePF  = round($basicSalary * PF_RATE, 2);
        $profTax     = round(PROFESSIONAL_TAX_ANNUAL / 12, 2);
        $lopDeduct   = round($lopDays * $perDaySalary, 2);
        $total       = round($employeePF + $profTax + $lopDeduct, 2);

        return [
            'employee_pf'      => $employeePF,
            'employer_pf'      => 0.0,
            'professional_tax' => $profTax,
            'leave_deduction'  => $lopDeduct,
            'total'            => $total,
        ];
    }

    /**
     * Cache-backed attendance summary.
     */
    private function getAttendanceSummaryForMonth(int $userId, array $range): array
    {
        $key = "att_{$userId}_{$range['start']}_{$range['end']}";
        if (!array_key_exists($key, $this->_cache)) {
            $this->_cache[$key] = $this->repo->getAttendanceSummary($userId, $range['start'], $range['end']);
        }
        return $this->_cache[$key];
    }

    /**
     * Count working days [rangeStart, cutoff] with no attendance record and
     * no approved leave — these are "synthetic absents".
     */
    private function getSyntheticAbsents(int $userId, array $range): int
    {
        $key = "synthetic_{$userId}_{$range['start']}_{$range['end']}";
        if (array_key_exists($key, $this->_cache)) {
            return $this->_cache[$key];
        }

        $nowIST   = new \DateTime('now', new \DateTimeZone('Asia/Kolkata'));
        $todayIST = $nowIST->format('Y-m-d');
        $timeIST  = $nowIST->format('H:i:s');

        if ($todayIST < $range['start']) {
            return $this->_cache[$key] = 0;
        } elseif ($todayIST > $range['end']) {
            $cutoff = $range['end'];
        } else {
            $cutoff = ($timeIST < ATTENDANCE_DAY_CLOSE_TIME)
                ? (clone $nowIST)->modify('-1 day')->format('Y-m-d')
                : $todayIST;
            if ($cutoff < $range['start']) {
                return $this->_cache[$key] = 0;
            }
        }

        // Holiday set (shared across employees for same month+cutoff)
        $holKey = "holidays_{$range['start']}_{$cutoff}";
        if (!array_key_exists($holKey, $this->_cache)) {
            $this->_cache[$holKey] = $this->repo->getHolidays($range['start'], $cutoff);
        }
        $holidaySet = $this->_cache[$holKey];

        // Count expected working days (Mon–Fri, excluding holidays)
        $expectedWorkingDays = 0;
        $cursor     = new \DateTime($range['start']);
        $cutoffDate = new \DateTime($cutoff);
        while ($cursor <= $cutoffDate) {
            $dow = (int) $cursor->format('w');
            if ($dow !== 0 && $dow !== 6 && !isset($holidaySet[$cursor->format('Y-m-d')])) {
                $expectedWorkingDays++;
            }
            $cursor->modify('+1 day');
        }

        $recordsInRange = $this->repo->countAttendanceRecords($userId, $range['start'], $cutoff);

        // Approved leave working days deduplicated
        $approvedLeaves = $this->repo->getApprovedLeaves($userId, $range['start'], $cutoff);
        $approvedLeaveWorkingDays = 0;
        $countedLeaveDates = [];
        foreach ($approvedLeaves as $leaveRow) {
            $lvStart  = max($leaveRow['start_date'], $range['start']);
            $lvEnd    = min($leaveRow['end_date'],   $cutoff);
            $lvCursor = new \DateTime($lvStart);
            $lvEndDt  = new \DateTime($lvEnd);
            while ($lvCursor <= $lvEndDt) {
                $dateStr = $lvCursor->format('Y-m-d');
                $dow     = (int) $lvCursor->format('w');
                if ($dow !== 0 && $dow !== 6 && !isset($holidaySet[$dateStr]) && !isset($countedLeaveDates[$dateStr])) {
                    $approvedLeaveWorkingDays++;
                    $countedLeaveDates[$dateStr] = true;
                }
                $lvCursor->modify('+1 day');
            }
        }

        $leaveRecordsInAtt = $this->repo->countLeaveRecordsInAttendance($userId, $range['start'], $cutoff);
        $extraLeaveDays    = max(0, $approvedLeaveWorkingDays - $leaveRecordsInAtt);

        return $this->_cache[$key] = max(0, $expectedWorkingDays - $recordsInRange - $extraLeaveDays);
    }

    /**
     * Consolidate all LOP sources.
     *
     * Sources:
     *   1. Approved leaves beyond available balance + all unpaid leaves
     *   2. Absent records not covered by any approved leave (incl. synthetic)
     *   3. half_day_requests with outcome=lop (0.5 each)
     *   4. Half-day attendance records not covered by leave (0.5 each)
     *   5. Late mark penalty (LATE_HALF_DAY → 0.5 LOP, LATE_FULL_DAY → 1.0 LOP)
     */
    private function resolveLOP(
        int   $userId,
        int   $year,
        array $range,
        int   $lateMarks,
        int   $halfDayAtt,
        int   $absentCount,
        int   $totalAbsentCount
    ): array {
        // Late marks → LOP (full_day replaces, not adds to, half_day penalty)
        $lopFromLate = 0.0;
        $latePenalty = 'none';
        if ($lateMarks >= LATE_FULL_DAY_PENALTY_MARKS) {
            $lopFromLate = 1.0;
            $latePenalty = 'full_day';
        } elseif ($lateMarks >= LATE_HALF_DAY_PENALTY_MARKS) {
            $lopFromLate = 0.5;
            $latePenalty = 'half_day';
        }

        // Half-day attendance LOP (0.5 day worked + 0.5 day LOP unless covered by leave)
        $lopFromHalfDayAtt = 0.0;
        if ($halfDayAtt > 0) {
            $covered = $this->repo->countHalfDaysCoveredByLeave($userId, $range['start'], $range['end']);
            $lopFromHalfDayAtt = max(0, $halfDayAtt - $covered) * 0.5;
        }

        // Approved leaves grouped by type
        $leavesByType = $this->repo->getApprovedLeavesByType($userId, $range['start'], $range['end']);
        $casualDays   = 0.0;
        $sickDays     = 0.0;
        $unpaidDays   = 0.0;
        foreach ($leavesByType as $row) {
            match ($row['leave_type']) {
                LEAVE_CASUAL => $casualDays = (float) $row['total_days'],
                LEAVE_SICK   => $sickDays   = (float) $row['total_days'],
                LEAVE_UNPAID => $unpaidDays  = (float) $row['total_days'],
                default      => null,
            };
        }
        $totalApprovedLeaves = $casualDays + $sickDays + $unpaidDays;

        // Balance caps — add back this month's usage to get pre-approval balance
        $balance    = $this->repo->getLeaveBalance($userId, $year);
        $casualAvail = $balance ? max(0.0, (float) $balance['casual_total'] - (float) $balance['casual_used'] + $casualDays) : 0.0;
        $sickAvail   = $balance ? max(0.0, (float) $balance['sick_total']   - (float) $balance['sick_used']   + $sickDays)   : 0.0;

        $paidCasual = min($casualDays, $casualAvail);
        $paidSick   = min($sickDays,   $sickAvail);
        $paidLeaves = $paidCasual + $paidSick;

        $lopFromLeaves = max(0.0, $casualDays - $paidCasual)
                       + max(0.0, $sickDays   - $paidSick)
                       + $unpaidDays;

        // Half-day attendance requests with outcome=lop
        $halfDayLopCount = $this->repo->countHalfDayLopRequests($userId, $range['start'], $range['end']);
        $halfDayLopDays  = $halfDayLopCount * 0.5;

        // Absent records not covered by leave
        $lopFromUncoveredAbsent = 0.0;
        $absentCoveredByLeave   = 0;
        if ($totalAbsentCount > 0) {
            if ($absentCount > 0) {
                $absentCoveredByLeave = $this->repo->countAbsentsNotCoveredByLeave(
                    $userId, $range['start'], $range['end']
                );
            }
            $uncoveredAbsents = max(0, $totalAbsentCount - $absentCoveredByLeave);
            // Avoid double-counting half-day LOP events (already appear as absent)
            $lopFromUncoveredAbsent = max(0.0, $uncoveredAbsents - $halfDayLopCount);
        }

        $totalLop = $lopFromLeaves
                  + $lopFromUncoveredAbsent
                  + $halfDayLopDays
                  + $lopFromHalfDayAtt
                  + $lopFromLate;

        return [
            'total_lop'               => $totalLop,
            'late_penalty'            => $latePenalty,
            'paid_casual'             => $paidCasual,
            'paid_sick'               => $paidSick,
            'paid_leaves'             => $paidLeaves,
            'total_approved_leaves'   => $totalApprovedLeaves,
            'absent_covered_by_leave' => $absentCoveredByLeave,
            'breakdown'               => [
                'from_leaves'       => round($lopFromLeaves, 2),
                'from_absent'       => round($lopFromUncoveredAbsent, 2),
                'from_half_day_req' => round($halfDayLopDays, 2),
                'from_half_day_att' => round($lopFromHalfDayAtt, 2),
                'from_late_penalty' => round($lopFromLate, 2),
            ],
        ];
    }
}
