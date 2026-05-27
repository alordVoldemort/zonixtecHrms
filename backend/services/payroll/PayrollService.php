<?php

/**
 * Payroll Service
 *
 * Orchestrates payslip generation, sending, bulk operations,
 * and all PDF/email rendering. Delegates DB access to PayrollRepository
 * and all calculations to PayrollCalculationService.
 */
class PayrollService
{
    public function __construct(
        private PayrollRepository        $repo,
        private PayrollCalculationService $calc
    ) {}

    // -------------------------------------------------------------------------
    // HR payroll overview list
    // -------------------------------------------------------------------------

    public function getPayrollList(int $month, int $year, ?int $department, ?string $status): array
    {
        $employees = $this->repo->getPayrollList($month, $year, $department, $status);
        $payrolls  = [];

        foreach ($employees as $emp) {
            if (empty($emp['payslip_id'])) {
                $est = $this->calc->calculatePayslip($emp, $month, $year);
                if (!isset($est['message'])) {
                    $payrolls[] = $this->buildEstimatedPayrollRow($emp, $est, $month, $year);
                    continue;
                }
                // No salary configured — fall through to defaults
            }

            $attStats   = $this->calc->getAttendanceStats($emp['id'], $month, $year);
            $payrolls[] = $this->buildGeneratedPayrollRow($emp, $attStats, $month, $year);
        }

        return $payrolls;
    }

    // -------------------------------------------------------------------------
    // Current-month payslip for the authenticated employee
    // -------------------------------------------------------------------------

    public function getCurrentPayslip(array $user): array
    {
        $month = (int) nowIST('n');
        $year  = (int) nowIST('Y');

        $payslip = $this->repo->findPayslipByUserAndMonth($user['id'], $month, $year);

        if (!$payslip) {
            $est = $this->calc->calculatePayslip($user, $month, $year);
            if (isset($est['message'])) {
                return $est;
            }
            return $this->buildEstimatedCurrentPayslip($est, $month, $year);
        }

        $payslip   = $this->calc->normalizePayslipRow($payslip);
        $attStats  = $this->calc->getAttendanceStats($user['id'], $month, $year);
        $payslip['absent_days']    = $attStats['absent_days'];
        $payslip['late_marks']     = $attStats['late_marks'];
        $payslip['late_penalty']   = $attStats['late_penalty'];
        $payslip['half_day_count'] = $attStats['half_day_count'];

        return $payslip;
    }

    // -------------------------------------------------------------------------
    // Payslip history
    // -------------------------------------------------------------------------

    public function getPayslipHistory(int $userId, int $year): array
    {
        $rows = $this->repo->getPayslipHistory($userId, $year);
        return array_map(fn($r) => $this->calc->normalizePayslipRow($r), $rows);
    }

    // -------------------------------------------------------------------------
    // Single payslip (with role-based access)
    // -------------------------------------------------------------------------

    public function getPayslip(int $id, array $user): array
    {
        $payslip = $this->repo->findPayslipByIdAndUser($id, $user['id']);

        if (!$payslip && hasMinimumRole($user, 'hr_admin')) {
            $payslip = $this->repo->findPayslipById($id);
        }

        if (!$payslip) {
            errorResponse('Payslip not found', 404);
        }

        return $this->calc->normalizePayslipRow($payslip);
    }

    // -------------------------------------------------------------------------
    // Download (returns payslip + employee for HTML rendering)
    // -------------------------------------------------------------------------

    public function getPayslipForDownload(int $id, array $user): array
    {
        $payslip = $this->repo->findPayslipByIdAndUser($id, $user['id']);

        if (!$payslip && hasMinimumRole($user, 'hr_admin')) {
            $payslip = $this->repo->findPayslipById($id);
        }

        if (!$payslip) {
            errorResponse('Payslip not found', 404);
        }

        $employee = $this->repo->findEmployeeWithDepartment((int) $payslip['user_id']) ?: [];

        return [$payslip, $employee];
    }

    // -------------------------------------------------------------------------
    // Generate payslip
    // -------------------------------------------------------------------------

    public function generatePayslip(int $userId, int $month, int $year, array $generatedBy): array
    {
        $this->assertPastMonth($month, $year);

        $employee = $this->repo->findEmployeeWithDepartment($userId);
        if (!$employee) {
            errorResponse('Employee not found', 404);
        }

        $payslipData = $this->calc->calculatePayslip($employee, $month, $year);
        if (isset($payslipData['message'])) {
            errorResponse($payslipData['message'], 400);
        }

        $this->repo->deletePayslip($userId, $month, $year);

        $this->repo->beginTransaction();
        try {
            $payslipId = $this->repo->insertPayslip($userId, $generatedBy['id'], $month, $year, $payslipData);
            $this->repo->commit();
        } catch (\Exception $e) {
            $this->repo->rollBack();
            errorResponse('Failed to save payslip: ' . $e->getMessage(), 500);
        }

        $emailSent = $this->sendPayslipEmail($payslipId, $payslipData, $employee, $month, $year);

        return [
            'id'             => $payslipId,
            'payslip'        => $payslipData,
            'email_sent'     => $emailSent,
            'employee_email' => $employee['email'],
        ];
    }

    // -------------------------------------------------------------------------
    // Update payslip
    // -------------------------------------------------------------------------

    public function updatePayslip(int $id, array $input): void
    {
        $payslip = $this->repo->findPayslipById($id);
        if (!$payslip) {
            errorResponse('Payslip not found', 404);
        }

        // ── CTC-driven recalculation ──────────────────────────────────────────
        // When annual_ctc is supplied, derive all components from it (same
        // percentages used during generation) and persist back to user_salary.
        if (!empty($input['annual_ctc']) && (float) $input['annual_ctc'] > 0) {
            $ctc     = (float) $input['annual_ctc'];
            $monthly = $ctc / 12;

            $input['basic_salary']          = round($monthly * 0.50,   2);
            $input['hra']                   = round($monthly * 0.25,   2);
            $input['telephonic_allowance']  = round($monthly * 0.0090, 2);
            $input['medical_allowance']     = round($monthly * 0.0375, 2);
            $input['conveyance_allowance']  = round($monthly * 0.0480, 2);
            $input['special_allowance']     = round($monthly * 0.0955, 2);
            $input['pf_deduction']          = round($input['basic_salary'] * 0.12, 2);

            // Persist updated CTC + components to the employee salary record
            $userId = (int) $payslip['user_id'];
            $existing = $this->repo->getLatestSalaryRecord($userId);
            if ($existing) {
                $this->repo->updateSalaryRecord(
                    (int) $existing['id'], $ctc,
                    $input['basic_salary'], $input['hra'],
                    $input['special_allowance'], $input['telephonic_allowance']
                );
            } else {
                $this->repo->createSalaryRecord(
                    $userId, $ctc,
                    $input['basic_salary'], $input['hra'],
                    $input['special_allowance'], $input['telephonic_allowance']
                );
            }
        }

        // Map frontend field names → DB column names
        $fieldMap = ['professional_tax' => 'tax_deduction'];
        $allowed  = [
            'annual_ctc', 'basic_salary', 'hra', 'telephonic_allowance', 'medical_allowance',
            'conveyance_allowance', 'special_allowance', 'pf_deduction',
            'professional_tax', 'leave_deduction', 'status',
        ];

        $fields = [];
        foreach ($allowed as $f) {
            if (isset($input[$f])) {
                $fields[$fieldMap[$f] ?? $f] = $input[$f];
            }
        }

        if (empty($fields)) {
            errorResponse('No fields to update', 400);
        }

        // Recalculate totals
        $earnings = ($input['basic_salary']         ?? $payslip['basic_salary'])          +
                    ($input['hra']                  ?? $payslip['hra'])                   +
                    ($input['telephonic_allowance'] ?? $payslip['telephonic_allowance'] ?? 0) +
                    ($input['medical_allowance']    ?? $payslip['medical_allowance']    ?? 0) +
                    ($input['conveyance_allowance'] ?? $payslip['conveyance_allowance'] ?? 0) +
                    ($input['special_allowance']    ?? $payslip['special_allowance']    ?? 0);

        // When CTC changed, per-day salary changes → recalculate LOP deduction
        // using the same formula as generation: lop_days × (gross / PAYROLL_WORKING_DAYS)
        if (!empty($input['annual_ctc']) && (float) $input['annual_ctc'] > 0) {
            $lopDays = (float) ($payslip['lop_days'] ?? 0);
            if ($lopDays > 0) {
                $newPerDay               = $earnings / PAYROLL_WORKING_DAYS;
                $input['leave_deduction'] = round($lopDays * $newPerDay, 2);
                $fields['leave_deduction'] = $input['leave_deduction'];
            }
            // Also keep per_day_salary in sync in the fields map
            $fields['per_day_salary'] = round($earnings / PAYROLL_WORKING_DAYS, 4);
        }

        $deductions = ($input['pf_deduction']    ?? $payslip['pf_deduction'])                  +
                      ($input['professional_tax'] ?? $payslip['tax_deduction']             ?? 0) +
                      ($input['leave_deduction']  ?? $payslip['leave_deduction'] ?? $payslip['other_deduction'] ?? 0);

        $fields['gross_salary']    = $earnings;
        $fields['total_deduction'] = $deductions;
        $fields['net_salary']      = $earnings - $deductions;
        // per_day_salary already set above when CTC changes; set here for manual-component edits
        if (!isset($fields['per_day_salary'])) {
            $fields['per_day_salary'] = round($earnings / PAYROLL_WORKING_DAYS, 4);
        }

        $this->repo->updatePayslip($id, $fields);
    }

    // -------------------------------------------------------------------------
    // Bulk generate
    // -------------------------------------------------------------------------

    public function bulkGenerate(int $month, int $year, ?int $departmentId, array $generatedBy): array
    {
        $this->assertPastMonth($month, $year);

        $employees = $this->repo->findActiveEmployees($departmentId);

        if (!empty($employees)) {
            $this->repo->deleteBulkPayslips(array_column($employees, 'id'), $month, $year);
        }

        $generated  = 0;
        $emailsSent = 0;
        $errors     = [];

        foreach ($employees as $employee) {
            try {
                $payslipData = $this->calc->calculatePayslip($employee, $month, $year);

                if (isset($payslipData['message'])) {
                    $errors[] = "{$employee['first_name']} {$employee['last_name']}: {$payslipData['message']}";
                    continue;
                }

                $payslipId = $this->repo->insertPayslip(
                    (int) $employee['id'], $generatedBy['id'], $month, $year, $payslipData
                );
                $generated++;

                if ($this->sendPayslipEmail($payslipId, $payslipData, $employee, $month, $year)) {
                    $emailsSent++;
                }
            } catch (\Throwable $e) {
                $errors[] = "{$employee['first_name']} {$employee['last_name']}: " . $e->getMessage();
            }
        }

        return [
            'generated'   => $generated,
            'skipped'     => 0,
            'emails_sent' => $emailsSent,
            'errors'      => $errors,
        ];
    }

    // -------------------------------------------------------------------------
    // Send single payslip
    // -------------------------------------------------------------------------

    public function send(int $id): array
    {
        $payslip = $this->repo->findPayslipWithEmployee($id);
        if (!$payslip) {
            errorResponse('Payslip not found', 404);
        }
        if ($payslip['status'] !== PAYSLIP_STATUS_GENERATED) {
            errorResponse('Only generated payslips can be sent', 400);
        }

        $monthName  = $this->getMonthName((int) $payslip['month'], (int) $payslip['year']);
        $emailSent  = $this->dispatchPayslipEmail($payslip, $monthName);

        // Always mark as paid and notify — don't leave in limbo if email failed
        $this->repo->markPayslipAsPaid($id);
        $this->repo->createPayslipNotification(
            (int) $payslip['user_id'], $id, $monthName, (float) $payslip['net_salary']
        );

        return ['email' => $payslip['email'], 'email_sent' => $emailSent];
    }

    // -------------------------------------------------------------------------
    // Bulk send
    // -------------------------------------------------------------------------

    public function bulkSend(int $month, int $year): array
    {
        $payslips = $this->repo->findPayslipsByMonthYearAndStatus($month, $year, PAYSLIP_STATUS_GENERATED);

        $sent          = 0;
        $failed        = 0;
        $errors        = [];
        $paidIds       = [];      // collected for batch UPDATE
        $notifications = [];      // collected for batch INSERT

        foreach ($payslips as $p) {
            try {
                $monthName = $this->getMonthName((int) $p['month'], (int) $p['year']);
                $this->dispatchPayslipEmail($p, $monthName);
                // Collect instead of firing individual DB writes per loop iteration
                $paidIds[]       = (int) $p['id'];
                $notifications[] = [
                    'user_id'    => (int) $p['user_id'],
                    'payslip_id' => (int) $p['id'],
                    'title'      => "Payslip for $monthName",
                    'message'    => "Your payslip for $monthName has been sent to your email. Net Salary: ₹" . number_format((float) $p['net_salary'], 0),
                ];
                $sent++;
            } catch (\Throwable $e) {
                $failed++;
                $errors[] = "Payslip #{$p['id']}: " . $e->getMessage();
            }
        }

        // One UPDATE and one INSERT for all successfully sent payslips
        if (!empty($paidIds)) {
            $this->repo->markPayslipsBatchPaid($paidIds);
            $this->repo->createPayslipNotificationsBatch($notifications);
        }

        return ['sent' => $sent, 'failed' => $failed, 'errors' => $errors];
    }

    // -------------------------------------------------------------------------
    // PDF / HTML rendering (called by controller download())
    // -------------------------------------------------------------------------

    public function generatePayslipPdfHtml(array $payslip, array $employee, string $monthName): string
    {
        $companyName  = COMPANY_NAME;
        $employeeName = trim(($employee['first_name'] ?? '') . ' ' . ($employee['last_name'] ?? '')) ?: 'N/A';
        $employeeId   = $employee['employee_id']    ?? 'N/A';
        $designation  = $employee['designation']    ?? 'N/A';
        $department   = $employee['department_name'] ?? 'N/A';
        $dateOfJoining = !empty($employee['date_of_joining'])
            ? date('d-m-Y', strtotime($employee['date_of_joining']))
            : 'N/A';
        $bankName    = $employee['bank_name']    ?? 'N/A';
        $bankAccount = $employee['bank_account'] ?? 'N/A';
        $uan         = $employee['uan']          ?? 'N/A';

        $workingDays     = (int) ($payslip['working_days'] ?? 24);
        $presentDays     = (float) ($payslip['present_days'] ?? 0);
        $leaveDays       = (float) ($payslip['leave_days']   ?? 0);
        $lopDays         = (float) ($payslip['lop_days']     ?? 0);
        $paidDays        = max(0, $workingDays - $lopDays);
        $perDaySalaryRaw = (float) ($payslip['per_day_salary'] ?? 0);

        // Earnings
        $basicSalary         = number_format($payslip['basic_salary']         ?? 0, 2);
        $hra                 = number_format($payslip['hra']                   ?? 0, 2);
        $telephonicAllowance = number_format($payslip['telephonic_allowance'] ?? 0, 2);
        $medicalAllowance    = number_format($payslip['medical_allowance']    ?? 0, 2);
        $conveyanceAllowance = number_format($payslip['conveyance_allowance'] ?? 0, 2);
        $specialAllowance    = number_format($payslip['special_allowance']    ?? 0, 2);
        $grossSalary         = number_format($payslip['gross_salary']         ?? 0, 2);
        $annualCTCFmt        = number_format($payslip['annual_ctc']           ?? 0, 2);

        $perDaySalary = number_format($perDaySalaryRaw, 2);
        $lopDaysFmt   = ($lopDays == floor($lopDays)) ? (int) $lopDays : number_format($lopDays, 1);
        $paidDaysFmt  = ($paidDays == floor($paidDays)) ? (int) $paidDays : number_format($paidDays, 1);
        $lopLabelDetail = ($lopDays > 0 && $perDaySalaryRaw > 0)
            ? "LOP Deduction ({$lopDaysFmt} day(s) × ₹{$perDaySalary})"
            : 'LOP Deduction (Loss of Pay)';

        // Deductions
        $pfDeduction     = number_format($payslip['pf_deduction']    ?? 0, 2);
        $employerPFAmt   = number_format($payslip['esi_deduction']   ?? 0, 2);
        $professionalTax = number_format($payslip['tax_deduction']   ?? 0, 2);
        $leaveDeduction  = number_format($payslip['leave_deduction'] ?? $payslip['other_deduction'] ?? 0, 2);
        $totalDeduction  = number_format($payslip['total_deduction'] ?? 0, 2);

        // Net pay
        $netSalary      = number_format($payslip['net_salary'] ?? 0, 2);
        $netSalaryWords = $this->numberToWords((float) ($payslip['net_salary'] ?? 0));

        ob_start();
        include __DIR__ . '/../../views/payslip_print.php';
        return ob_get_clean() ?: '';
    }

    // -------------------------------------------------------------------------
    // Utility
    // -------------------------------------------------------------------------

    public function getMonthName(int $month, int $year): string
    {
        $names = ['', 'January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
        return ($names[$month] ?? 'Unknown') . ' ' . $year;
    }

    public function numberToWords(float $number): string
    {
        $ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
                 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        $tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        if ($number == 0) return 'Zero';

        $num          = (int) $number;
        $numToWords   = null;
        $numToWords   = function (int $n) use (&$numToWords, $ones, $tens): string {
            if ($n < 20)       return $ones[$n];
            if ($n < 100)      return $tens[(int) ($n / 10)] . ($n % 10 ? ' ' . $ones[$n % 10] : '');
            if ($n < 1000)     return $ones[(int) ($n / 100)] . ' Hundred' . ($n % 100 ? ' ' . $numToWords($n % 100) : '');
            if ($n < 100000)   return $numToWords((int) ($n / 1000)) . ' Thousand' . ($n % 1000 ? ' ' . $numToWords($n % 1000) : '');
            if ($n < 10000000) return $numToWords((int) ($n / 100000)) . ' Lakh' . ($n % 100000 ? ' ' . $numToWords($n % 100000) : '');
            return $numToWords((int) ($n / 10000000)) . ' Crore' . ($n % 10000000 ? ' ' . $numToWords($n % 10000000) : '');
        };

        return $numToWords($num);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    /**
     * Build and dispatch a payslip email with PDF attachment.
     * Returns true if email was sent; marks payslip as paid on success.
     */
    private function sendPayslipEmail(int $payslipId, array $payslipData, array $employee, int $month, int $year): bool
    {
        try {
            $mn        = $this->getMonthName($month, $year);
            $emailData = $this->buildEmailPayslipData($payslipData, $employee);
            $emailData['month']           = $month;
            $emailData['year']            = $year;
            $emailData['date_of_joining'] = $employee['date_of_joining'] ?? null;
            $emailData['uan']             = $employee['uan']          ?? null;
            $emailData['bank_name']       = $employee['bank_name']    ?? null;
            $emailData['bank_account']    = $employee['bank_account'] ?? null;
            $emailData['per_day_salary']  = $payslipData['per_day_salary'] ?? 0;

            $pdfPath     = $this->generatePdfAttachment($emailData);
            $attachments = $pdfPath ? [['path' => $pdfPath, 'name' => "Salary_Slip_{$mn}.pdf"]] : [];
            $sent        = sendEmail(
                $employee['email'],
                "Your Payslip for $mn - " . COMPANY_NAME,
                $this->generatePayslipEmailHtml($emailData, $mn),
                '',
                $attachments,
                'salary_slip'
            );
            if ($pdfPath) @unlink($pdfPath);

            if ($sent) {
                $this->repo->markPayslipAsPaid($payslipId);
                $this->repo->createPayslipNotification(
                    (int) $employee['id'], $payslipId, $mn, $payslipData['net_salary']
                );
            }
            return $sent;
        } catch (\Throwable $e) {
            error_log('[Payroll] Email failed: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
            return false;
        }
    }

    /**
     * Dispatch email for an already-persisted payslip row (send / bulkSend).
     * Throws on failure so callers can catch and count errors.
     */
    private function dispatchPayslipEmail(array $payslip, string $monthName): bool
    {
        try {
            $htmlBody    = $this->generatePayslipEmailHtml($payslip, $monthName);
            $pdfPath     = $this->generatePdfAttachment($payslip);
            $attachments = $pdfPath ? [['path' => $pdfPath, 'name' => "Salary_Slip_{$monthName}.pdf"]] : [];

            $sent = sendEmail(
                $payslip['email'],
                "Your Payslip for $monthName - " . COMPANY_NAME,
                $htmlBody,
                '',
                $attachments,
                'salary_slip'
            );
            if ($pdfPath) @unlink($pdfPath);

            if (!$sent) {
                error_log('[Payroll] dispatchPayslipEmail: sendEmail returned false for ' . $payslip['email']);
            }
            return (bool) $sent;
        } catch (\Throwable $e) {
            error_log('[Payroll] dispatchPayslipEmail exception: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
            return false;
        }
    }

    /**
     * Map nested calculatePayslip() output + employee row to DB-style flat keys
     * expected by the email template and PDF generator.
     */
    private function buildEmailPayslipData(array $payslipData, array $employee): array
    {
        return array_merge($payslipData, [
            'first_name'           => $employee['first_name'],
            'last_name'            => $employee['last_name'],
            'employee_id'          => $employee['employee_id'],
            'department_name'      => $employee['department_name'],
            'designation'          => $employee['designation'],
            'annual_ctc'           => $payslipData['annual_ctc'],
            'basic_salary'         => $payslipData['earnings']['basic'],
            'hra'                  => $payslipData['earnings']['hra'],
            'telephonic_allowance' => $payslipData['earnings']['telephonic'],
            'medical_allowance'    => $payslipData['earnings']['medical'],
            'conveyance_allowance' => $payslipData['earnings']['conveyance'],
            'special_allowance'    => $payslipData['earnings']['special'],
            'gross_salary'         => $payslipData['earnings']['gross'],
            'pf_deduction'         => $payslipData['deductions']['employee_pf'],
            'esi_deduction'        => 0,
            'tax_deduction'        => $payslipData['deductions']['professional_tax'],
            'leave_deduction'      => $payslipData['deductions']['leave_deduction'],
            'other_deduction'      => $payslipData['deductions']['leave_deduction'],
            'total_deduction'      => $payslipData['deductions']['total'],
            'net_salary'           => $payslipData['net_salary'],
        ]);
    }

    private function generatePdfAttachment(array $data): ?string
    {
        $classFile = __DIR__ . '/../../utils/SalarySlipPDF.php';
        if (!file_exists($classFile)) {
            error_log('[Payroll] SalarySlipPDF.php not found — skipping PDF attachment');
            return null;
        }
        try {
            if (!class_exists('SalarySlipPDF')) {
                require_once $classFile;
            }
            return (new SalarySlipPDF())->saveToDisk($data);
        } catch (\Throwable $e) {
            error_log('[Payroll] PDF generation failed: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
            return null;
        }
    }

    private function generatePayslipEmailHtml(array $payslip, string $monthName): string
    {
        $net          = (float) ($payslip['net_salary'] ?? 0);
        $netFormatted = '&#x20B9;' . number_format($net, 0);
        $companyName  = COMPANY_NAME;
        $firstName    = htmlspecialchars($payslip['first_name']      ?? '');
        $lastName     = htmlspecialchars($payslip['last_name']       ?? '');
        $empId        = htmlspecialchars($payslip['employee_id']     ?? '');
        $department   = htmlspecialchars($payslip['department_name'] ?? '');
        $designation  = htmlspecialchars($payslip['designation']     ?? '');

        return <<<HTML
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px;">
    <div style="max-width: 580px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">

        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%); padding: 32px 30px; text-align: center; color: white;">
            <img src="https://zonixtec.com/zonixtec1.png" alt="{$companyName} Logo" style="height: 40px; margin-bottom: 12px;">
            <p style="margin: 0; font-size: 14px; opacity: 0.85;">Salary Slip &mdash; {$monthName}</p>
        </div>

        <!-- Greeting -->
        <div style="padding: 28px 30px 10px;">
            <p style="margin: 0; font-size: 15px; color: #333;">Dear <strong>{$firstName} {$lastName}</strong>,</p>
            <p style="margin: 12px 0 0; font-size: 14px; color: #555; line-height: 1.6;">
                Please find your salary slip for <strong>{$monthName}</strong> attached to this email as a PDF.
            </p>
        </div>

        <!-- Employee Details -->
        <div style="padding: 20px 30px;">
            <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
                <tr>
                    <td style="padding: 8px 12px; background: #f4f7fb; color: #555; width: 40%; border-radius: 4px;">Employee ID</td>
                    <td style="padding: 8px 12px; color: #222; font-weight: 600;">{$empId}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 12px; color: #555;">Department</td>
                    <td style="padding: 8px 12px; color: #222;">{$department}</td>
                </tr>
                <tr>
                    <td style="padding: 8px 12px; background: #f4f7fb; color: #555;">Designation</td>
                    <td style="padding: 8px 12px; color: #222;">{$designation}</td>
                </tr>
            </table>
        </div>

        <!-- Net Salary Banner -->
        <div style="margin: 0 30px 28px; background: #eef4ff; border: 1px solid #c3d9ff; border-radius: 10px; padding: 20px; text-align: center;">
            <p style="margin: 0; font-size: 13px; color: #556; text-transform: uppercase; letter-spacing: 0.5px;">Net Payable Salary</p>
            <p style="margin: 8px 0 0; font-size: 32px; font-weight: 700; color: #1e3a5f;">{$netFormatted}</p>
        </div>

        <!-- Note -->
        <div style="padding: 0 30px 28px;">
            <p style="margin: 0; font-size: 13px; color: #777; line-height: 1.6;">
                The detailed salary breakdown is available in the attached PDF. If you have any questions, please reach out to the HR team.
            </p>
        </div>

        <!-- Footer -->
        <div style="padding: 16px 30px; background: #f9fafb; border-top: 1px solid #e5e5e5; text-align: center; font-size: 12px; color: #999;">
            <p style="margin: 0;">This is a system-generated email. Please do not reply.</p>
        </div>

    </div>
</body>
</html>
HTML;
    }

    // -------------------------------------------------------------------------
    // Row-building helpers (list view formatting)
    // -------------------------------------------------------------------------

    private function buildEstimatedPayrollRow(array $emp, array $est, int $month, int $year): array
    {
        return [
            'id'                   => $emp['id'],   // user_id — no payslip exists yet
            'payslip_id'           => null,          // explicitly null so frontend knows
            'user_id'              => $emp['id'],
            'employee_id'          => $emp['employee_id'],
            'first_name'           => $emp['first_name'],
            'last_name'            => $emp['last_name'],
            'email'                => $emp['email'],
            'department_name'      => $emp['department_name'],
            'designation'          => $emp['designation'],
            'month'                => $month,
            'year'                 => $year,
            'annual_ctc'           => $est['annual_ctc'] ?? 0,
            'basic_salary'         => $est['earnings']['basic'],
            'hra'                  => $est['earnings']['hra'],
            'telephonic_allowance' => $est['earnings']['telephonic'],
            'medical_allowance'    => $est['earnings']['medical'],
            'conveyance_allowance' => $est['earnings']['conveyance'],
            'special_allowance'    => $est['earnings']['special'],
            'gross_salary'         => $est['earnings']['gross'],
            'per_day_salary'       => $est['per_day_salary'],
            'pf_deduction'         => $est['deductions']['employee_pf'],
            'employer_pf'          => 0,
            'professional_tax'     => $est['deductions']['professional_tax'],
            'leave_deduction'      => $est['deductions']['leave_deduction'],
            'net_salary'           => $est['net_salary'],
            'working_days'         => $est['working_days'],
            'present_days'         => $est['present_days'],
            'leave_days'           => $est['leave_days'],
            'casual_leaves_used'   => $est['casual_leaves'] ?? 0,
            'lop_days'             => $est['lop_days'],
            'late_marks'           => $est['late_marks']    ?? 0,
            'late_penalty'         => $est['late_penalty']  ?? 'none',
            'absent_days'          => $est['absent_days']   ?? 0,
            'half_day_count'       => $est['half_day_count'] ?? 0,
            'lop_breakdown'        => $est['lop_breakdown'] ?? null,
            'status'               => 'pending',
            'generated_at'         => null,
            'sent_at'              => null,
        ];
    }

    private function buildGeneratedPayrollRow(array $emp, array $attStats, int $month, int $year): array
    {
        $basicSalary     = (float) ($emp['basic_salary']         ?? 0);
        $hra             = (float) ($emp['hra']                  ?? 0);
        $telephonicAllow = (float) ($emp['telephonic_allowance'] ?? 0);
        $medicalAllow    = (float) ($emp['medical_allowance']    ?? 0);
        $conveyanceAllow = (float) ($emp['conveyance_allowance'] ?? 0);
        $specialAllow    = (float) ($emp['special_allowance']    ?? 0);
        $annualCTC       = (float) ($emp['annual_ctc']           ?? 0);
        $grossSalary     = (float) ($emp['gross_salary']         ?? ($basicSalary + $hra + $telephonicAllow + $medicalAllow + $conveyanceAllow + $specialAllow));
        $pfDeduction     = (float) ($emp['pf_deduction']         ?? round($basicSalary * 0.12, 2));
        $employerPF      = (float) ($emp['employer_pf']          ?? 0);
        $profTax         = (float) ($emp['professional_tax']     ?? round(2500 / 12, 2));
        $leaveDeduction  = (float) ($emp['leave_deduction']      ?? 0);
        $netSalary       = (float) ($emp['net_salary']           ?? ($grossSalary - $pfDeduction - $profTax - $leaveDeduction));

        $displayStatus = match ($emp['payslip_status'] ?? null) {
            'generated' => 'generated',
            'paid'      => 'sent',
            default     => 'pending',
        };

        return [
            'id'                   => $emp['payslip_id'] ?? $emp['id'],
            'user_id'              => $emp['id'],
            'employee_id'          => $emp['employee_id'],
            'first_name'           => $emp['first_name'],
            'last_name'            => $emp['last_name'],
            'email'                => $emp['email'],
            'department_name'      => $emp['department_name'],
            'designation'          => $emp['designation'],
            'month'                => $month,
            'year'                 => $year,
            'annual_ctc'           => $annualCTC,
            'basic_salary'         => $basicSalary,
            'hra'                  => $hra,
            'telephonic_allowance' => $telephonicAllow,
            'medical_allowance'    => $medicalAllow,
            'conveyance_allowance' => $conveyanceAllow,
            'special_allowance'    => $specialAllow,
            'gross_salary'         => $grossSalary,
            'per_day_salary'       => (float) ($emp['per_day_salary'] ?? round($grossSalary / 24, 4)),
            'pf_deduction'         => $pfDeduction,
            'employer_pf'          => $employerPF,
            'professional_tax'     => $profTax,
            'leave_deduction'      => $leaveDeduction,
            'net_salary'           => $netSalary,
            'working_days'         => (int) ($emp['working_days']     ?? 24),
            'present_days'         => (int) ($emp['present_days']     ?? 0),
            'leave_days'           => (int) ($emp['leave_days']       ?? 0),
            'casual_leaves_used'   => (float) ($emp['casual_leaves_used'] ?? 0),
            'lop_days'             => (float) ($emp['lop_days']       ?? 0),
            'late_marks'           => $attStats['late_marks'],
            'late_penalty'         => $attStats['late_penalty'],
            'absent_days'          => $attStats['absent_days'],
            'half_day_count'       => $attStats['half_day_count'],
            'status'               => $displayStatus,
            'generated_at'         => $emp['generated_at'],
            'sent_at'              => $emp['sent_at'],
        ];
    }

    private function buildEstimatedCurrentPayslip(array $est, int $month, int $year): array
    {
        return [
            'is_estimated'         => true,
            'month'                => $est['month'],
            'year'                 => $est['year'],
            'annual_ctc'           => $est['annual_ctc'] ?? 0,
            'working_days'         => $est['working_days'],
            'present_days'         => $est['present_days'],
            'leave_days'           => $est['leave_days'],
            'casual_leaves_used'   => $est['casual_leaves'] ?? 0,
            'lop_days'             => $est['lop_days'],
            'late_marks'           => $est['late_marks']    ?? 0,
            'late_penalty'         => $est['late_penalty']  ?? 'none',
            'absent_days'          => $est['absent_days']   ?? 0,
            'half_day_count'       => $est['half_day_count'] ?? 0,
            'lop_breakdown'        => $est['lop_breakdown'] ?? null,
            'per_day_salary'       => $est['per_day_salary'],
            'basic_salary'         => $est['earnings']['basic'],
            'hra'                  => $est['earnings']['hra'],
            'telephonic_allowance' => $est['earnings']['telephonic'],
            'medical_allowance'    => $est['earnings']['medical'],
            'conveyance_allowance' => $est['earnings']['conveyance'],
            'special_allowance'    => $est['earnings']['special'],
            'gross_salary'         => $est['earnings']['gross'],
            'pf_deduction'         => $est['deductions']['employee_pf'],
            'employer_pf'          => 0,
            'esi_deduction'        => 0,
            'professional_tax'     => $est['deductions']['professional_tax'],
            'leave_deduction'      => $est['deductions']['leave_deduction'],
            'total_deduction'      => $est['deductions']['total'],
            'net_salary'           => $est['net_salary'],
            'status'               => 'draft',
        ];
    }

    private function assertPastMonth(int $month, int $year): void
    {
        $curMonth = (int) date('n');
        $curYear  = (int) date('Y');
        if ($year > $curYear || ($year === $curYear && $month >= $curMonth)) {
            errorResponse('Payroll can only be generated for a completed month. Please wait until the month ends.', 422);
        }
    }
}
