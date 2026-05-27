<?php
/**
 * Attendance Request Controller
 * Thin HTTP layer — authentication, input parsing, and HTTP responses only.
 * All business logic is delegated to AttendanceRequestService and AttendanceApprovalService.
 */

class AttendanceRequestController extends BaseController{
    private AttendanceRequestService  $requestService;
    private AttendanceApprovalService $approvalService;

    public function __construct()
    {
        $this->requestService  = new AttendanceRequestService();
        $this->approvalService = new AttendanceApprovalService();
    }

    // ── Employee: list own requests ──────────────────────────────────────

    public function myRequests(): void
    {
        successResponse($this->requestService->myRequests(requireAuth()));
    }

    // ── Employee: submit missed-punch request ────────────────────────────

    public function submitMissedPunch(): void
    {
        $user = requireAuth();

        $data = validate(input(), [
            'request_date'       => 'required|date',
            'request_type'       => 'required|in:missed_punch_in,missed_punch_out,both',
            'reason'             => 'required|min:10|max:1000',
            'expected_punch_in'  => 'nullable',
            'expected_punch_out' => 'nullable',
        ]);

        if ($data['request_date'] > nowIST('Y-m-d')) {
            errorResponse('Cannot submit missed punch request for a future date.', 400);
        }

        successResponse(
            $this->requestService->submitMissedPunch($user, $data),
            'Missed punch request submitted successfully.'
        );
    }

    // ── Employee: submit half-day request ────────────────────────────────

    public function submitHalfDay(): void
    {
        $user = requireAuth();
        $data = validate(input(), [
            'request_date' => 'required|date',
            'half_type'    => 'required|in:first_half,second_half',
            'reason'       => 'required|min:10|max:1000',
        ]);

        successResponse(
            $this->requestService->submitHalfDay($user, $data),
            'Half-day request submitted successfully.'
        );
    }

    // ── Employee: cancel own pending request ─────────────────────────────

    public function cancel(int $id): void
    {
        $this->requestService->cancel(requireAuth(), $id, input('type', 'missed_punch'));
        successResponse(null, 'Request cancelled.');
    }

    // ── HR / Admin: list all requests ────────────────────────────────────

    public function allRequests(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        successResponse($this->approvalService->allRequests(input('status', 'pending')));
    }

    // ── HR / Admin: approve ──────────────────────────────────────────────

    public function approve(int $id): void
    {
        $reviewer = requireRole(['hr_admin', 'super_admin']);
        $type     = $_GET['type'] ?? 'missed_punch';
        $note     = input('review_note') ?: input('note', '');
        $result   = $this->approvalService->approve($id, $reviewer, $type, $note);

        if ($result !== null) {
            successResponse(
                ['outcome' => $result['outcome'], 'actual_hours' => $result['actual_hours']],
                "Half-day request approved. Outcome: {$result['outcome_label']}"
            );
        } else {
            successResponse(null, 'Missed punch request approved and attendance updated.');
        }
    }

    // ── HR / Admin: reject ───────────────────────────────────────────────

    public function reject(int $id): void
    {
        $reviewer = requireRole(['hr_admin', 'super_admin']);
        $type     = $_GET['type'] ?? 'missed_punch';
        $note     = input('review_note') ?: input('note') ?: input('reason', '');
        $this->approvalService->reject($id, $reviewer, $type, $note);
        successResponse(null, 'Request rejected.');
    }
}