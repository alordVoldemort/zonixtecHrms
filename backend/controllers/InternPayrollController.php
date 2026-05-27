<?php

/**
 * Intern Payroll Controller
 *
 * Handles HTTP requests for intern stipend payslips.
 */
class InternPayrollController extends BaseController
{
    private InternPayrollService $service;

    public function __construct()
    {
        $repo          = new InternPayrollRepository();
        $this->service = new InternPayrollService($repo);
    }

    // -------------------------------------------------------------------------
    // GET /api/intern-payroll/list
    // -------------------------------------------------------------------------

    public function list(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $month  = (int) input('month', (int) nowIST('n'));
        $year   = (int) input('year',  (int) nowIST('Y'));
        $status = input('status') ?: null;

        successResponse([
            'interns' => $this->service->getInternList($month, $year, $status),
            'month'   => $month,
            'year'    => $year,
        ]);
    }

    // -------------------------------------------------------------------------
    // POST /api/intern-payroll/generate
    // -------------------------------------------------------------------------

    public function generate(): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $body = jsonBody();

        $userId  = (int) ($body['user_id']       ?? 0);
        $month   = (int) ($body['month']          ?? 0);
        $year    = (int) ($body['year']           ?? 0);
        $stipend = (float) ($body['stipend_amount'] ?? 0);
        $notes   = trim($body['notes'] ?? '');

        if (!$userId || !$month || !$year || $stipend <= 0) {
            errorResponse('user_id, month, year and stipend_amount are required', 422);
        }

        try {
            $result = $this->service->generate($userId, $month, $year, $stipend, $notes, $user);
            successResponse($result, 201);
        } catch (\Throwable $e) {
            error_log('[InternPayroll::generate] ' . $e->getMessage());
            errorResponse('Failed to generate intern payslip', 500);
        }
    }

    // -------------------------------------------------------------------------
    // POST /api/intern-payroll/{id}/send
    // -------------------------------------------------------------------------

    public function send(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);

        try {
            $result = $this->service->send($id);
            successResponse($result);
        } catch (\Throwable $e) {
            error_log('[InternPayroll::send] ' . $e->getMessage());
            errorResponse('Failed to send intern payslip', 500);
        }
    }

    // -------------------------------------------------------------------------
    // PUT /api/intern-payroll/{id}
    // -------------------------------------------------------------------------

    public function update(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $body    = jsonBody();
        $stipend = (float) ($body['stipend_amount'] ?? 0);
        $notes   = trim($body['notes'] ?? '');

        if ($stipend <= 0) {
            errorResponse('stipend_amount is required', 422);
        }

        try {
            $this->service->update($id, $stipend, $notes);
            successResponse(['message' => 'Intern payslip updated']);
        } catch (\Throwable $e) {
            error_log('[InternPayroll::update] ' . $e->getMessage());
            errorResponse('Failed to update intern payslip', 500);
        }
    }

    // -------------------------------------------------------------------------
    // DELETE /api/intern-payroll/{id}
    // -------------------------------------------------------------------------

    public function delete(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);

        $repo    = new InternPayrollRepository();
        $payslip = $repo->findById($id);
        if (!$payslip) {
            errorResponse('Intern payslip not found', 404);
        }

        $repo->deleteByUserAndMonth((int) $payslip['user_id'], (int) $payslip['month'], (int) $payslip['year']);
        successResponse(['message' => 'Intern payslip deleted']);
    }
}
