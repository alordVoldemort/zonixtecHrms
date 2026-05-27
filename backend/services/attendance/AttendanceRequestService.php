<?php
/**
 * AttendanceRequestService
 * Employee-facing attendance request operations:
 * viewing own requests, submitting missed-punch / half-day requests, and cancelling them.
 */
class AttendanceRequestService
{
    private AttendanceRequestRepository $repo;

    public function __construct()
    {
        $this->repo = new AttendanceRequestRepository();
    }

    // ─── List Own Requests ────────────────────────────────────────────────────

    public function myRequests(array $user): array
    {
        return [
            'missed_punch' => $this->repo->getOwnMissedPunchRequests($user['id']),
            'half_day'     => $this->repo->getOwnHalfDayRequests($user['id']),
        ];
    }

    // ─── Submit Missed-Punch Request ──────────────────────────────────────────

    public function submitMissedPunch(array $user, array $data): array
    {
        if ($this->repo->hasPendingMissedPunch($user['id'], $data['request_date'], $data['request_type'])) {
            errorResponse('A pending request already exists for this date and type.', 400);
        }

        $id = $this->repo->insertMissedPunchRequest(
            $user['id'],
            $data['request_date'],
            $data['request_type'],
            $data['expected_punch_in']  ?? null,
            $data['expected_punch_out'] ?? null,
            $data['reason']
        );

        $hrId = $this->repo->getHrId();
        if ($hrId) {
            $this->repo->insertNotification(
                $hrId,
                'missed_punch_request',
                'Missed Punch Request',
                "{$user['first_name']} {$user['last_name']} submitted a missed punch request for {$data['request_date']}",
                'missed_punch',
                $id
            );
        }

        return ['id' => $id];
    }

    // ─── Submit Half-Day Request ──────────────────────────────────────────────

    public function submitHalfDay(array $user, array $data): array
    {
        if ($this->repo->hasActiveHalfDayRequest($user['id'], $data['request_date'])) {
            errorResponse('A half-day request already exists for this date.', 400);
        }

        $id = $this->repo->insertHalfDayRequest(
            $user['id'],
            $data['request_date'],
            $data['half_type'],
            $data['reason']
        );

        $hrId = $this->repo->getHrId();
        if ($hrId) {
            $this->repo->insertNotification(
                $hrId,
                'half_day_request',
                'Half-Day Request',
                "{$user['first_name']} {$user['last_name']} submitted a half-day request for {$data['request_date']}",
                'half_day',
                $id
            );
        }

        return ['id' => $id];
    }

    // ─── Cancel Pending Request ───────────────────────────────────────────────

    public function cancel(array $user, int $id, string $type): void
    {
        $table = ($type === 'half_day') ? 'half_day_requests' : 'missed_punch_requests';
        $req   = $this->repo->findOwnRequest($table, $id, $user['id']);
        if (!$req) errorResponse('Request not found.', 404);
        if ($req['status'] !== 'pending') errorResponse('Only pending requests can be cancelled.', 400);
        $this->repo->deleteRequest($table, $id);
    }
}
