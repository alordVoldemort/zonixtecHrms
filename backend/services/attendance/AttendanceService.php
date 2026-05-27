<?php
/**
 * AttendanceService
 * Core punch-in / punch-out logic only.
 * Report, team, and regularisation concerns live in their own service classes.
 */
class AttendanceService
{
    private AttendanceRepository $repo;
    private NotificationService  $notifier;

    public function __construct()
    {
        $this->repo     = new AttendanceRepository();
        $this->notifier = new NotificationService();
    }

    // ─── Punch In ────────────────────────────────────────────────────────────

    public function punchIn(array $user, array $input): array
    {
        if (!isset($input['latitude'], $input['longitude'])) {
            errorResponse('Location data is required for punch-in. Please enable location permissions in your browser and try again.', 400);
        }

        $lat = floatval($input['latitude']);
        $lon = floatval($input['longitude']);

        if ($lat < -90 || $lat > 90 || $lon < -180 || $lon > 180) {
            errorResponse('Invalid location coordinates provided. Please try again.', 400);
        }

        // Geofence check — bypassed when BYPASS_GEOFENCE_UNTIL matches today's date.
        $bypassDate = defined('BYPASS_GEOFENCE_UNTIL') ? BYPASS_GEOFENCE_UNTIL : null;
        if ($bypassDate !== todayIST()) {
            $distance = GeoHelper::distanceFromOffice($lat, $lon);
            if (!GeoHelper::isWithinOffice($lat, $lon)) {
                errorResponse(
                    'You are not within the office premises. Please be within '
                    . GeoHelper::MAX_DISTANCE_METERS . ' meters of the office to punch in.'
                    . ' Current distance: ' . round($distance) . ' meters.',
                    400
                );
            }
        }

        $today       = todayIST();
        $currentTime = currentTimeIST();
        $existing    = $this->repo->findRecord($user['id'], $today);

        if ($existing && $existing['punch_in']) {
            errorResponse('Already punched in today', 400);
        }

        if ($currentTime < PUNCH_START_TIME) {
            $openAt = date('h:i A', strtotime(PUNCH_START_TIME));
            errorResponse("Punch-in is not yet available. The window opens at {$openAt} IST.", 400);
        }
        if ($currentTime >= PUNCH_WINDOW_END_TIME) {
            errorResponse('Punch-in window is closed for today (after 6:30 PM IST).', 400);
        }

        [$status, $message, $lateCount] = $this->resolveLateStatus($user['id'], $today, $currentTime);
        $isLate = !isFullDayPunch($currentTime);

        if ($existing) {
            $this->repo->updatePunchIn($existing['id'], $currentTime, $status, $isLate);
        } else {
            $this->repo->insertPunchIn($user['id'], $today, $currentTime, $status, $isLate);
        }

        $this->notifier->broadcastAttendanceUpdate($user['id'], $today);

        return [
            'date'                  => $today,
            'punch_in'              => $currentTime,
            'status'                => $status,
            'is_late'               => $isLate,
            'late_count_this_month' => $lateCount,
            'message'               => $message,
        ];
    }

    // ─── Punch Out ────────────────────────────────────────────────────────────

    public function punchOut(array $user): array
    {
        $today       = todayIST();
        $currentTime = currentTimeIST();
        $record      = $this->repo->findRecord($user['id'], $today);

        if (!$record || !$record['punch_in']) {
            errorResponse('You have not punched in today', 400);
        }
        if ($record['punch_out']) {
            errorResponse('Already punched out today', 400);
        }

        $hours = calculateWorkingHours($record['punch_in'], $currentTime);
        $this->repo->setPunchOut($record['id'], $currentTime, $hours);
        $this->notifier->broadcastAttendanceUpdate($user['id'], $today);

        return [
            'date'          => $today,
            'punch_in'      => $record['punch_in'],
            'punch_out'     => $currentTime,
            'working_hours' => round($hours, 2),
            'status'        => $record['status'],
        ];
    }

    // ─── Punch State ─────────────────────────────────────────────────────────

    public function getPunchState(array $user): array
    {
        $today       = todayIST();
        $currentTime = currentTimeIST();

        if ((int) date('w', strtotime($today)) === 0) {
            return [
                'punchType'   => 'holiday',
                'punchable'   => false,
                'message'     => 'Today is Sunday. Punch-in is disabled.',
                'holidayName' => 'Weekly Off — Sunday',
                'holidayType' => 'weekly_off',
            ];
        }

        $holiday = $this->repo->findHoliday($today);
        if ($holiday) {
            return [
                'punchType'   => 'holiday',
                'punchable'   => false,
                'message'     => 'Today is a company holiday. Punch-in is disabled.',
                'holidayName' => $holiday['name'],
                'holidayType' => $holiday['type'],
            ];
        }

        $record    = $this->repo->findRecord($user['id'], $today);
        $punchType = 'punch_in';
        $message   = '';

        if ($record && $record['punch_in']) {
            if ($record['punch_out']) {
                $punchType = 'closed';
                $message   = 'Already punched out for the day';
            } elseif ($currentTime >= AUTO_PUNCH_OUT_TIME) {
                $hours = calculateWorkingHours($record['punch_in'], AUTO_PUNCH_OUT_TIME);
                $this->repo->autoPunchOutWithNotes($record['id'], AUTO_PUNCH_OUT_TIME, $hours);
                $this->notifier->broadcastAttendanceUpdate($user['id'], $today);
                $punchType = 'closed';
                $message   = 'Auto punched out at 6:30 PM';
            } else {
                $punchType = 'punch_out';
                $message   = 'Ready to punch out';
            }
        } else {
            if ($currentTime < PUNCH_START_TIME) {
                $openAt    = date('h:i A', strtotime(PUNCH_START_TIME));
                $punchType = 'disabled';
                $message   = "Punch-in opens at {$openAt} IST. Please come back then.";
            } elseif ($currentTime >= PUNCH_WINDOW_END_TIME) {
                $punchType = 'disabled';
                $message   = 'Punch-in window closed at 6:30 PM. You will be marked Absent for today.';
            } else {
                $message = $this->buildLateMessage($user['id'], $currentTime);
            }
        }

        return [
            'punchType' => $punchType,
            'punchable' => in_array($punchType, ['punch_in', 'punch_out']),
            'message'   => $message,
            'attendance' => $record ? [
                'punchIn'  => $record['punch_in'],
                'punchOut' => $record['punch_out'],
                'status'   => $record['status'],
                'is_late'  => (bool) $record['is_late'],
            ] : null,
        ];
    }

    // ─── Today ───────────────────────────────────────────────────────────────

    public function today(array $user): array
    {
        $today       = todayIST();
        $currentTime = currentTimeIST();
        $record      = $this->repo->findRecord($user['id'], $today);

        $canPunchIn   = true;
        $canPunchOut  = false;
        $punchMessage = '';

        if ($record && $record['punch_in']) {
            $canPunchIn = false;
            if (!$record['punch_out']) { $canPunchOut = true; }
        } elseif (!isFullDayPunch($currentTime)) {
            $range        = getMonthRange();
            $curLate      = $this->repo->countLateMark($user['id'], $range['start'], $range['end']);
            $nextMark     = $curLate + 1;
            $punchMessage = $nextMark % LATE_HALF_DAY_TRIGGER === 0
                ? "Late arrival — this will be your {$nextMark} late mark. Will be marked as half day."
                : "Late arrival — this will be your {$nextMark} late mark this month.";
        }

        $range     = getMonthRange();
        $lateMarks = $this->repo->countLateMark($user['id'], $range['start'], $range['end']);

        return [
            'date'                  => $today,
            'current_time'          => $currentTime,
            'attendance'            => $record,
            'can_punch_in'          => $canPunchIn,
            'can_punch_out'         => $canPunchOut,
            'message'               => $punchMessage,
            'late_marks_this_month' => $lateMarks,
            'late_penalty'          => $this->latePenaltyTier($lateMarks),
            'cutoff_times'          => [
                'full_day' => PUNCH_FULL_DAY_CUTOFF,
                'half_day' => PUNCH_HALF_DAY_CUTOFF,
            ],
        ];
    }

    // ─── Private Helpers ─────────────────────────────────────────────────────

    /** @return array{0: string, 1: string, 2: int} */
    private function resolveLateStatus(int $userId, string $today, string $currentTime): array
    {
        if (isFullDayPunch($currentTime)) {
            return ['present', 'Full day attendance', 0];
        }

        $range     = getMonthRange();
        $previous  = $this->repo->countLateMark($userId, $range['start'], $range['end'], $today);
        $lateCount = $previous + 1;

        if ($lateCount % LATE_HALF_DAY_TRIGGER === 0) {
            $status  = 'half_day';
            $message = "Late arrival — {$lateCount}rd/th late mark this month. Marked as half day.";
        } else {
            $status  = 'present';
            $message = "Late arrival — {$lateCount} late mark(s) this month.";
        }

        if ($lateCount === LATE_FULL_DAY_PENALTY_MARKS) {
            $message .= ' ⚠ PENALTY: 6 late marks — 1 full day leave will be deducted from your leave balance.';
        } elseif ($lateCount === LATE_HALF_DAY_PENALTY_MARKS) {
            $message .= ' ⚠ PENALTY: 5 late marks — 1 half day will be deducted from your leave balance.';
        }

        return [$status, $message, $lateCount];
    }

    private function buildLateMessage(int $userId, string $currentTime): string
    {
        if (isFullDayPunch($currentTime)) return 'Ready to punch in';

        $range = getMonthRange();
        $next  = $this->repo->countLateMark($userId, $range['start'], $range['end']) + 1;
        $msg   = $next % LATE_HALF_DAY_TRIGGER === 0
            ? "Late arrival — this will be your {$next} late mark (every 3rd = half day). Will be marked as half day."
            : "Late arrival — this will be your {$next} late mark this month.";

        if ($next === LATE_FULL_DAY_PENALTY_MARKS) {
            $msg .= ' ⚠ PENALTY: 1 full day leave will be deducted.';
        } elseif ($next === LATE_HALF_DAY_PENALTY_MARKS) {
            $msg .= ' ⚠ PENALTY: 1 half day will be deducted from leave balance.';
        }

        return $msg;
    }

    private function latePenaltyTier(int $lateMarks): string
    {
        if ($lateMarks >= LATE_FULL_DAY_PENALTY_MARKS) return 'full_day';
        if ($lateMarks >= LATE_HALF_DAY_PENALTY_MARKS) return 'half_day';
        return 'none';
    }
}
