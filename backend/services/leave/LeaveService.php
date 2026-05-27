<?php

require_once __DIR__ . '/../../helpers/datetime.php';

class LeaveService
{
    private LeaveRepository $repo;

    public function __construct()
    {
        $this->repo = new LeaveRepository();
    }

    // -------------------------------------------------------------------------
    // Balance
    // -------------------------------------------------------------------------

    public function getBalance(array $user): array
    {
        $userId = $user['id'];
        $year   = (int) nowIST('Y');
        $month  = (int) nowIST('n');

        $balance = $this->repo->getBalance($userId, $year);
        if (!$balance) {
            $this->initializeBalance($userId, $year);
            $balance = $this->repo->getBalance($userId, $year);
        }

        // Casual: 1 per month, no accumulation — re-sync total
        $casualUsedInMonth = $this->repo->getCasualUsedInMonth($userId, $month, $year);
        $this->repo->updateBalanceCasualSync($userId, $year, $casualUsedInMonth);

        // Sick: 1 per completed month
        $completedMonths = max(0, $month - 1);
        $this->repo->updateBalanceSickTotal($userId, $year, $completedMonths);

        $balance = $this->repo->getBalance($userId, $year);

        $pending = $this->repo->getPendingByType($userId);

        return [
            'casual_total'       => (float) $balance['casual_total'],
            'casual_used'        => (float) $balance['casual_used'],
            'casual_pending'     => (float) ($pending['casual'] ?? 0),
            'casual_available'   => max(0, (float) $balance['casual_total'] - (float) $balance['casual_used'] - (float) ($pending['casual'] ?? 0)),
            'sick_total'         => (float) $balance['sick_total'],
            'sick_used'          => (float) $balance['sick_used'],
            'sick_pending'       => (float) ($pending['sick'] ?? 0),
            'sick_available'     => max(0, (float) $balance['sick_total'] - (float) $balance['sick_used'] - (float) ($pending['sick'] ?? 0)),
            'unpaid_used'        => (float) $balance['unpaid_used'],
            'year'               => $year,
        ];
    }

    private function initializeBalance(int $userId, int $year): void
    {
        $prevYear    = $year - 1;
        $prevBalance = $this->repo->getPrevBalance($userId, $prevYear);
        $carryForward = 0;

        if ($prevBalance) {
            $leftover     = max(0, (float) $prevBalance['sick_total'] - (float) $prevBalance['sick_used']);
            $carryForward = min($leftover, MAX_CARRY_FORWARD['sick']);
        }

        $currentMonth = (int) nowIST('n');
        $sickTotal    = max(0, $currentMonth - 1) + $carryForward;

        $this->repo->createBalance($userId, $year, 1, (int) ceil($sickTotal));
    }

    // -------------------------------------------------------------------------
    // Apply
    // -------------------------------------------------------------------------

    public function apply(array $user, array $data): array
    {
        validate($data, [
            'leave_type' => 'required',
            'start_date' => 'required',
            'end_date'   => 'required',
            'reason'     => 'required',
        ]);

        $leaveType  = $data['leave_type'];
        $startDate  = $data['start_date'];
        $endDate    = $data['end_date'];
        $isHalfDay  = (bool) ($data['is_half_day'] ?? false);

        if (!in_array($leaveType, ['casual', 'sick', 'unpaid'])) {
            return ['error' => 'Invalid leave type', 'status' => 422];
        }

        $userId = $user['id'];
        $year   = (int) date('Y', strtotime($startDate));
        $month  = (int) date('n', strtotime($startDate));
        $days   = calculateLeaveDays($startDate, $endDate, $isHalfDay);

        if ($days <= 0) return ['error' => 'Invalid date range', 'status' => 422];

        // Ensure balance row exists
        $balance = $this->repo->getBalance($userId, $year);
        if (!$balance) {
            $this->initializeBalance($userId, $year);
            $balance = $this->repo->getBalance($userId, $year);
        }

        // Balance check
        if ($leaveType === 'casual') {
            $used      = $this->repo->getCasualUsedInMonth($userId, $month, $year);
            $available = max(0, 1.0 - $used);
            if ($days > $available) return ['error' => 'Insufficient casual leave balance', 'status' => 422];
        } elseif ($leaveType === 'sick') {
            $available = max(0, (float) $balance['sick_total'] - (float) $balance['sick_used']);
            if ($days > $available) return ['error' => 'Insufficient sick leave balance', 'status' => 422];
        }

        if ($this->repo->hasOverlap($userId, $startDate, $endDate)) {
            return ['error' => 'Leave request overlaps with existing leave', 'status' => 422];
        }

        $leaveId = $this->repo->createLeaveRequest($userId, $data, $days);

        // Notify approver
        $approverId = $user['reporting_to'] ?? null;
        if (!$approverId) $approverId = $this->repo->getSuperAdminId();
        if ($approverId) {
            $this->repo->createNotification(
                $approverId,
                'leave_request',
                'New Leave Request',
                "{$user['first_name']} {$user['last_name']} submitted a $leaveType leave request",
                $leaveId
            );
        }

        return ['leave_id' => $leaveId, 'days' => $days, 'status' => 201];
    }

    // -------------------------------------------------------------------------
    // History / Show / Cancel
    // -------------------------------------------------------------------------

    public function getHistory(array $user, int $year, ?string $status): array
    {
        return $this->repo->getHistory($user['id'], $year, $status);
    }

    public function show(int $id, array $user): array|null
    {
        $leave = $this->repo->findOne($id, $user['id']);
        return $leave ?: null;
    }

    public function cancel(int $id, array $user): array
    {
        $leave = $this->repo->findPending($id);
        if (!$leave)          return ['error' => 'Leave not found or not cancellable', 'status' => 404];
        if ($leave['user_id'] != $user['id']) return ['error' => 'Unauthorized', 'status' => 403];

        $this->repo->cancelLeave($id);
        return ['cancelled' => true];
    }

    // -------------------------------------------------------------------------
    // Approve / Reject
    // -------------------------------------------------------------------------

    public function getPendingLeaves(array $user): array
    {
        $role    = $user['role'];
        $scopeId = null;

        if ($role === 'team_lead')  $scopeId = $user['id'];
        if ($role === 'manager')    $scopeId = $user['department_id'] ?? null;

        return $this->repo->getPendingForApprover($role, $scopeId);
    }

    public function getAllLeaves(array $user): array
    {
        return $this->repo->getAllLeaves($user['id']);
    }

    public function approve(int $id, array $approver): array
    {
        $leave = $this->repo->findPendingWithUser($id);
        if (!$leave) return ['error' => 'Leave not found or already actioned', 'status' => 404];

        $this->repo->approve($id, $approver['id']);
        $this->repo->incrementLeaveUsed($leave['user_id'], (int) date('Y', strtotime($leave['start_date'])), $leave['leave_type'], $leave['days']);

        $this->repo->createNotification(
            $leave['user_id'],
            'leave_approved',
            'Leave Approved',
            "Your {$leave['leave_type']} leave from {$leave['start_date']} to {$leave['end_date']} was approved",
            $id
        );

        $this->repo->auditLog('leave_approved', $id, ['approved_by' => $approver['id']], $approver['id']);

        return ['approved' => true];
    }

    public function reject(int $id, array $approver, string $reason): array
    {
        if (!$reason) return ['error' => 'Rejection reason is required', 'status' => 422];

        $leave = $this->repo->findPendingWithUser($id);
        if (!$leave) return ['error' => 'Leave not found or already actioned', 'status' => 404];

        $this->repo->reject($id, $approver['id'], $reason);

        $this->repo->createNotification(
            $leave['user_id'],
            'leave_rejected',
            'Leave Rejected',
            "Your {$leave['leave_type']} leave was rejected: $reason",
            $id
        );

        $this->repo->auditLog('leave_rejected', $id, ['rejected_by' => $approver['id'], 'reason' => $reason], $approver['id']);

        return ['rejected' => true];
    }

    // -------------------------------------------------------------------------
    // Team / Calendar / Recalculate
    // -------------------------------------------------------------------------

    public function getTeamLeaves(array $user, int $month, int $year): array
    {
        [$startDate, $endDate] = getMonthRange($month, $year);

        $role    = $user['role'];
        $scopeId = null;
        if ($role === 'team_lead') $scopeId = $user['id'];
        if ($role === 'manager')   $scopeId = $user['department_id'] ?? null;

        return $this->repo->getTeamLeaves($role, $scopeId, $startDate, $endDate);
    }

    public function recalculate(): array
    {
        $year    = (int) nowIST('Y');
        $month   = (int) nowIST('n');
        $userIds = $this->repo->getAllActiveUserIds();
        $updated = 0;

        foreach ($userIds as $userId) {
            $completedMonths = max(0, $month - 1);
            $casualUsed      = $this->repo->getCasualUsedInMonth($userId, $month, $year);
            $this->repo->upsertBalance($userId, $year, $casualUsed, $completedMonths);
            $updated++;
        }

        return ['recalculated' => $updated];
    }

    public function getCalendar(array $user, int $month, int $year): array
    {
        $startDate = sprintf('%04d-%02d-01', $year, $month);
        $endDate   = date('Y-m-t', strtotime($startDate));

        $leaves   = $this->repo->getCalendarLeaves($user['id'], $startDate, $endDate);
        $holidays = $this->repo->getHolidays($startDate, $endDate);

        return ['leaves' => $leaves, 'holidays' => $holidays];
    }
}
