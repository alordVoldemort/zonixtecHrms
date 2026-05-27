<?php
/**
 * AttendanceRegularizationService
 * Handles employee attendance regularization requests and HR approvals/rejections.
 */
class AttendanceRegularizationService
{
    private AttendanceRepository $repo;

    public function __construct()
    {
        $this->repo = new AttendanceRepository();
    }

    // ─── Submit Regularization ────────────────────────────────────────────────

    public function regularize(array $user, array $data): array
    {
        $date   = $data['date']   ?? null;
        $reason = $data['reason'] ?? null;

        if (!$date || !$reason) {
            errorResponse('Date and reason are required', 400);
        }

        if ($this->repo->hasPendingRegularization($user['id'], $date)) {
            errorResponse('A regularization request for this date already exists', 400);
        }

        $id = $this->repo->createRegularization(
            $user['id'],
            $date,
            $data['punch_in']  ?? '',
            $data['punch_out'] ?? '',
            $reason
        );

        return ['id' => $id, 'message' => 'Regularization request submitted successfully'];
    }

    // ─── List Requests ────────────────────────────────────────────────────────

    public function regularizationRequests(array $user, string $status): array
    {
        $role   = $user['role'];
        $userId = in_array($role, ['hr_admin', 'super_admin', 'hr_executive'], true)
                    ? null
                    : $user['id'];
        $deptId = $user['department_id'] ?? null;

        return $this->repo->getRegularizations($status, $role, $userId, $deptId);
    }

    // ─── Approve ─────────────────────────────────────────────────────────────

    public function approveRegularization(int $id, array $approver): void
    {
        $req = $this->repo->findRegularization($id);
        if (!$req) { errorResponse('Regularization request not found', 404); }

        $this->repo->approveRegularization($id, $approver['id']);
        $this->repo->upsertFromRegularization($req);
    }

    // ─── Reject ───────────────────────────────────────────────────────────────

    public function rejectRegularization(int $id, array $approver, string $reason): void
    {
        $req = $this->repo->findRegularization($id);
        if (!$req) { errorResponse('Regularization request not found', 404); }

        $this->repo->rejectRegularization($id, $approver['id'], $reason);
    }
}
