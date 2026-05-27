<?php

class LeaveController extends BaseController{
    private LeaveService $service;

    public function __construct()
    {
        $this->service = new LeaveService();
    }

    // -------------------------------------------------------------------------
    // Employee endpoints
    // -------------------------------------------------------------------------

    public function balance(): void
    {
        $user    = requireAuth();
        $balance = $this->service->getBalance($user);

        successResponse([
            'balance' => [
                'casual' => [
                    'total'     => $balance['casual_total'],
                    'used'      => $balance['casual_used'],
                    'available' => $balance['casual_available'],
                    'pending'   => $balance['casual_pending'],
                ],
                'sick' => [
                    'total'     => $balance['sick_total'],
                    'used'      => $balance['sick_used'],
                    'available' => $balance['sick_available'],
                    'pending'   => $balance['sick_pending'],
                ],
                'unpaid' => [
                    'total'     => 0,
                    'used'      => $balance['unpaid_used'],
                    'available' => 'Unlimited',
                    'pending'   => 0,
                ],
            ],
            'year' => $balance['year'],
        ]);
    }

    public function apply(): void
    {
        $user   = requireAuth();
        $result = $this->service->apply($user, input());

        if (isset($result['error'])) {
            errorResponse($result['error'], $result['status'] ?? 400);
        }

        successResponse(
            ['id' => $result['leave_id'], 'days' => $result['days'], 'status' => 'pending'],
            'Leave request submitted successfully',
            201
        );
    }

    public function history(): void
    {
        $user   = requireAuth();
        $year   = (int) input('year', (int) nowIST('Y'));
        $status = input('status');

        successResponse($this->service->getHistory($user, $year, $status));
    }

    public function show(int $id): void
    {
        $user  = requireAuth();
        $leave = $this->service->show($id, $user);

        if (!$leave) errorResponse('Leave request not found', 404);
        successResponse($leave);
    }

    public function cancel(int $id): void
    {
        $user   = requireAuth();
        $result = $this->service->cancel($id, $user);

        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse(null, 'Leave request cancelled');
    }

    // -------------------------------------------------------------------------
    // Approver endpoints
    // -------------------------------------------------------------------------

    public function pending(): void
    {
        $user = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getPendingLeaves($user));
    }

    public function all(): void
    {
        $user = requireAuth();
        requireRole(['hr_admin', 'vp', 'super_admin']);

        successResponse($this->service->getAllLeaves($user));
    }

    public function approve(int $id): void
    {
        $user   = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        $result = $this->service->approve($id, $user);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse(null, 'Leave request approved');
    }

    public function reject(int $id): void
    {
        $user   = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        $reason = input('reason', '');
        $result = $this->service->reject($id, $user, $reason);
        if (isset($result['error'])) errorResponse($result['error'], $result['status'] ?? 400);
        successResponse(null, 'Leave request rejected');
    }

    public function teamLeaves(): void
    {
        $user  = requireAuth();
        requireRole(['team_lead', 'manager', 'hr_admin', 'vp', 'super_admin']);

        $month = (int) input('month', (int) nowIST('n'));
        $year  = (int) input('year',  (int) nowIST('Y'));

        successResponse($this->service->getTeamLeaves($user, $month, $year));
    }

    // -------------------------------------------------------------------------
    // Admin endpoints
    // -------------------------------------------------------------------------

    public function recalculate(): void
    {
        requireAuth();
        requireRole(['hr_admin', 'super_admin']);

        $result = $this->service->recalculate();
        successResponse($result, "Recalculated balances for {$result['recalculated']} users");
    }

    // -------------------------------------------------------------------------
    // Calendar
    // -------------------------------------------------------------------------

    public function calendar(): void
    {
        $user  = requireAuth();
        $month = (int) input('month', (int) nowIST('n'));
        $year  = (int) input('year',  (int) nowIST('Y'));

        successResponse($this->service->getCalendar($user, $month, $year));
    }
}
