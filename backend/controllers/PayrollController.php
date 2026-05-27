<?php

/**
 * Payroll Controller
 *
 * Thin HTTP layer � auth, validate, delegate to PayrollService, respond.
 */
class PayrollController extends BaseController{
    private PayrollService $service;

    public function __construct()
    {
        $repo          = new PayrollRepository();
        $calc          = new PayrollCalculationService($repo);
        $this->service = new PayrollService($repo, $calc);
    }

    // -------------------------------------------------------------------------
    // GET /payroll/list
    // -------------------------------------------------------------------------

    public function list(): void
    {
        $user       = requireRole(['hr_admin', 'super_admin']);
        $month      = (int) input('month', (int) nowIST('n'));
        $year       = (int) input('year',  (int) nowIST('Y'));
        $department = input('department') ? (int) input('department') : null;
        $status     = input('status') ?: null;

        $payrolls = $this->service->getPayrollList($month, $year, $department, $status);

        successResponse([
            'data'  => $payrolls,
            'month' => $month,
            'year'  => $year,
        ]);
    }

    // -------------------------------------------------------------------------
    // GET /payroll/current
    // -------------------------------------------------------------------------

    public function current(): void
    {
        $user    = requireAuth();
        $payslip = $this->service->getCurrentPayslip($user);
        successResponse($payslip);
    }

    // -------------------------------------------------------------------------
    // GET /payroll/history
    // -------------------------------------------------------------------------

    public function history(): void
    {
        $user = requireAuth();
        $year = (int) input('year', (int) nowIST('Y'));
        successResponse($this->service->getPayslipHistory($user['id'], $year));
    }

    // -------------------------------------------------------------------------
    // GET /payroll/{id}
    // -------------------------------------------------------------------------

    public function show(int $id): void
    {
        $user = requireAuth();
        successResponse($this->service->getPayslip($id, $user));
    }

    // -------------------------------------------------------------------------
    // GET /payroll/{id}/download
    // -------------------------------------------------------------------------

    public function download(int $id): void
    {
        $user = requireAuth();
        [$payslip, $employee] = $this->service->getPayslipForDownload($id, $user);

        $monthName = $this->service->getMonthName((int) $payslip['month'], (int) $payslip['year']);

        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        header('Content-Type: text/html; charset=utf-8');

        try {
            $html = $this->service->generatePayslipPdfHtml($payslip, $employee, $monthName);
        } catch (\Throwable $e) {
            error_log('[PayrollController::download] HTML generation failed: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
            $html = '';
        }

        if (empty(trim($html))) {
            echo '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Payslip</title>'
               . '<style>body{font-family:Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f3f4f6}'
               . '.box{text-align:center;padding:48px 64px;background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,.1)}'
               . 'h2{margin:0 0 12px;color:#dc2626}p{margin:0;color:#6b7280}</style></head>'
               . '<body><div class="box"><h2>Unable to Load Payslip</h2>'
               . '<p>The payslip could not be rendered. Please try again or contact HR.</p></div></body></html>';
        } else {
            echo $html;
        }
        exit;
    }

    // -------------------------------------------------------------------------
    // POST /payroll/generate
    // -------------------------------------------------------------------------

    public function generate(): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'user_id' => 'required|exists:users,id',
            'month'   => 'required|integer|min:1|max:12',
            'year'    => 'required|integer',
        ]);

        $result  = $this->service->generatePayslip((int) $data['user_id'], (int) $data['month'], (int) $data['year'], $user);
        $message = $result['email_sent']
            ? 'Payslip generated and sent to employee email successfully'
            : 'Payslip generated successfully (email could not be sent)';

        successResponse($result, $message, 201);
    }

    // -------------------------------------------------------------------------
    // PUT /payroll/{id}
    // -------------------------------------------------------------------------

    public function update(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $this->service->updatePayslip($id, input());
        successResponse(null, 'Payslip updated successfully');
    }

    // -------------------------------------------------------------------------
    // POST /payroll/bulk-generate
    // -------------------------------------------------------------------------

    public function bulkGenerate(): void
    {
        $user = requireRole(['hr_admin', 'super_admin']);
        $data = validate(input(), [
            'month'         => 'required|integer|min:1|max:12',
            'year'          => 'required|integer',
            'department_id' => 'exists:departments,id',
        ]);

        $departmentId = isset($data['department_id']) ? (int) $data['department_id'] : null;
        $result       = $this->service->bulkGenerate((int) $data['month'], (int) $data['year'], $departmentId, $user);

        successResponse($result, "Generated {$result['generated']} payslips, sent {$result['emails_sent']} emails, skipped {$result['skipped']}");
    }

    // -------------------------------------------------------------------------
    // POST /payroll/{id}/send
    // -------------------------------------------------------------------------

    public function send(int $id): void
    {
        requireRole(['hr_admin', 'super_admin']);
        try {
            $result = $this->service->send($id);
            if ($result['email_sent']) {
                successResponse(['email' => $result['email']], 'Payslip sent successfully');
            } else {
                successResponse(['email' => $result['email']], 'Payslip marked as paid (email could not be sent — check server logs)');
            }
        } catch (\Throwable $e) {
            error_log('[PayrollController::send] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
            errorResponse('Failed to process payslip: ' . $e->getMessage(), 500);
        }
    }

    // -------------------------------------------------------------------------
    // POST /payroll/bulk-send
    // -------------------------------------------------------------------------

    public function bulkSend(): void
    {
        requireRole(['hr_admin', 'super_admin']);
        $data   = validate(input(), [
            'month' => 'required|integer|min:1|max:12',
            'year'  => 'required|integer',
        ]);

        $result = $this->service->bulkSend((int) $data['month'], (int) $data['year']);
        successResponse($result, "Sent {$result['sent']} payslips, {$result['failed']} failed");
    }
}
