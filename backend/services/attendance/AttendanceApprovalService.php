<?php
/**
 * AttendanceApprovalService
 * HR-facing attendance request operations:
 * listing all requests, approving (missed-punch and half-day), and rejecting.
 */
class AttendanceApprovalService
{
    private AttendanceRequestRepository $repo;

    public function __construct()
    {
        $this->repo = new AttendanceRequestRepository();
    }

    // ─── List All Requests ────────────────────────────────────────────────────

    public function allRequests(string $status): array
    {
        return [
            'missed_punch' => $this->repo->getAllMissedPunchRequests($status),
            'half_day'     => $this->repo->getAllHalfDayRequests($status),
            'stats'        => $this->repo->getStats(),
        ];
    }

    // ─── Approve ──────────────────────────────────────────────────────────────

    /**
     * Returns null for missed_punch approvals.
     * Returns ['outcome', 'actual_hours', 'outcome_label'] for half_day approvals.
     */
    public function approve(int $id, array $reviewer, string $type, string $note): ?array
    {
        if ($type === 'half_day') {
            return $this->approveHalfDay($id, $reviewer, $note);
        }
        $this->approveMissedPunch($id, $reviewer, $note);
        return null;
    }

    // ─── Reject ───────────────────────────────────────────────────────────────

    public function reject(int $id, array $reviewer, string $type, string $note): void
    {
        $table = ($type === 'half_day') ? 'half_day_requests' : 'missed_punch_requests';
        $req   = $this->repo->findPendingRequest($table, $id);
        if (!$req) errorResponse('Request not found or already processed.', 404);

        $this->repo->rejectRequest($table, $id, $reviewer['id'], $note);

        [$notifType, $notifTitle] = ($type === 'half_day')
            ? ['half_day_rejected',     'Half-Day Request Rejected']
            : ['missed_punch_rejected', 'Missed Punch Request Rejected'];

        $this->repo->insertNotification(
            $req['user_id'],
            $notifType,
            $notifTitle,
            "Your request for {$req['request_date']} was rejected." . ($note ? " Reason: $note" : ''),
            $type === 'half_day' ? 'half_day' : 'missed_punch',
            $id
        );
    }

    // ─── Private: Approve Missed Punch ────────────────────────────────────────

    private function approveMissedPunch(int $id, array $reviewer, string $note): void
    {
        $req = $this->repo->findPendingMissedPunch($id);
        if (!$req) errorResponse('Request not found or already processed.', 404);

        $this->repo->approveMissedPunchRequest($id, $reviewer['id'], $note);

        $reqType       = $req['request_type'];
        $expIn         = $req['expected_punch_in']  ?: null;
        $expOut        = $req['expected_punch_out'] ?: null;
        $date          = $req['request_date'];
        $userId        = $req['user_id'];
        $minWorkHours  = defined('MIN_WORKING_HOURS')    ? MIN_WORKING_HOURS    : 8;
        $halfDayCutoff = defined('PUNCH_FULL_DAY_CUTOFF') ? PUNCH_FULL_DAY_CUTOFF : '10:15:00';

        $att = $this->repo->findAttendance($userId, $date);

        if ($att) {
            $newPunchIn  = $att['punch_in'];
            $newPunchOut = $att['punch_out'];
            if (($reqType === 'missed_punch_in'  || $reqType === 'both') && $expIn)  $newPunchIn  = $expIn;
            if (($reqType === 'missed_punch_out' || $reqType === 'both') && $expOut) $newPunchOut = $expOut;
            $status = $this->calcAttendanceStatus($newPunchIn, $newPunchOut, $minWorkHours, $halfDayCutoff);
            $this->repo->updateAttendanceForMissedPunch($att['id'], $newPunchIn, $newPunchOut, $status);
        } else {
            $newPunchIn  = ($reqType === 'missed_punch_in'  || $reqType === 'both') ? $expIn  : null;
            $newPunchOut = ($reqType === 'missed_punch_out' || $reqType === 'both') ? $expOut : null;
            $status      = $this->calcAttendanceStatus($newPunchIn, $newPunchOut, $minWorkHours, $halfDayCutoff);
            $this->repo->insertAttendanceForMissedPunch($userId, $date, $newPunchIn, $newPunchOut, $status);
        }

        $this->repo->insertNotification(
            $userId,
            'missed_punch_approved',
            'Missed Punch Request Approved',
            "Your missed punch request for $date has been approved and your attendance record has been updated."
                . ($note ? " Note: $note" : ''),
            'missed_punch',
            $id
        );
    }

    // ─── Private: Approve Half Day ────────────────────────────────────────────

    private function approveHalfDay(int $id, array $reviewer, string $note): array
    {
        $MIN_HALF_DAY_HOURS = 4;

        $req = $this->repo->findPendingHalfDay($id);
        if (!$req) errorResponse('Request not found or already processed.', 404);

        $date   = $req['request_date'];
        $userId = $req['user_id'];
        $att    = $this->repo->findAttendance($userId, $date);

        $actualHours = 0.0;
        if ($att && $att['punch_in'] && $att['punch_out']) {
            $pIn         = strtotime("1970-01-01 {$att['punch_in']}");
            $pOut        = strtotime("1970-01-01 {$att['punch_out']}");
            $actualHours = max(0.0, ($pOut - $pIn) / 3600);
        }

        $outcome      = ($actualHours >= $MIN_HALF_DAY_HOURS) ? 'half_day' : 'lop';
        $outcomeLabel = ($outcome === 'half_day') ? 'Half Day' : 'Loss of Pay (worked < 4 hrs)';

        $this->repo->approveHalfDayRequest($id, $reviewer['id'], $note, $outcome, $actualHours);

        if ($att) {
            $this->repo->updateAttendanceStatus($att['id'], $outcome === 'half_day' ? 'half_day' : 'absent');
        } elseif ($outcome === 'half_day') {
            $this->repo->insertHalfDayAttendance($userId, $date);
        }

        if ($outcome === 'lop') {
            $this->repo->deductUnpaidLeave($userId, (int) date('Y', strtotime($date)));
        }

        $this->repo->insertNotification(
            $userId,
            'half_day_approved',
            'Half-Day Request Approved',
            "Your half-day request for $date has been approved. Outcome: $outcomeLabel."
                . ($note ? " Note: $note" : ''),
            'half_day',
            $id
        );

        return [
            'outcome'       => $outcome,
            'actual_hours'  => round($actualHours, 2),
            'outcome_label' => $outcomeLabel,
        ];
    }

    // ─── Private: Attendance Status ───────────────────────────────────────────

    private function calcAttendanceStatus(?string $punchIn, ?string $punchOut, int $minHours, string $halfDayCutoff): string
    {
        if (!$punchIn) return 'absent';
        if ($punchIn > $halfDayCutoff) return 'half_day';
        if ($punchIn && $punchOut) {
            $h = (strtotime("1970-01-01 $punchOut") - strtotime("1970-01-01 $punchIn")) / 3600;
            if ($h < $minHours / 2) return 'half_day';
        }
        return 'present';
    }
}
