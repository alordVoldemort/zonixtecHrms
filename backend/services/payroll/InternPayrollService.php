<?php

/**
 * Intern Payroll Service
 *
 * Handles stipend payslip generation, sending and viewing for interns.
 * Interns get a fixed monthly stipend — no PF, no PT, no salary components.
 */
class InternPayrollService
{
    public function __construct(private InternPayrollRepository $repo) {}

    // -------------------------------------------------------------------------
    // List all interns with payslip status for a given month/year
    // -------------------------------------------------------------------------

    public function getInternList(int $month, int $year, ?string $status): array
    {
        return $this->repo->getInternList($month, $year, $status);
    }

    // -------------------------------------------------------------------------
    // Generate / regenerate a stipend payslip for a single intern
    // -------------------------------------------------------------------------

    public function generate(int $userId, int $month, int $year, float $stipendAmount, string $notes, array $generatedBy): array
    {
        $intern = $this->repo->findInternUser($userId);
        if (!$intern) {
            errorResponse('Intern not found', 404);
        }

        // Attendance-based calculation
        $att         = $this->repo->getAttendanceSummary($userId, $month, $year);
        $workingDays = 26;
        $presentDays = (int) ($att['present_days'] ?? 0) + (int) floor(($att['half_days'] ?? 0) / 2);
        $lopDays     = max(0, $workingDays - $presentDays);
        $perDay      = $stipendAmount / $workingDays;
        $deductions  = round($lopDays * $perDay, 2);
        $netStipend  = max(0, $stipendAmount - $deductions);

        // Delete any existing payslip and regenerate
        $this->repo->deleteByUserAndMonth($userId, $month, $year);
        $id = $this->repo->insert($userId, $generatedBy['id'], $month, $year, $stipendAmount, $workingDays, $presentDays, $lopDays, $deductions, $netStipend, $notes);

        $emailSent = $this->sendStipendEmail($id, $intern, $month, $year, $stipendAmount, $presentDays, $lopDays, $deductions, $netStipend, $notes);

        return [
            'id'             => $id,
            'net_stipend'    => $netStipend,
            'email_sent'     => $emailSent,
            'employee_email' => $intern['email'],
        ];
    }

    // -------------------------------------------------------------------------
    // Send an already-generated payslip
    // -------------------------------------------------------------------------

    public function send(int $id): array
    {
        $payslip = $this->repo->findWithEmployee($id);
        if (!$payslip) {
            errorResponse('Intern payslip not found', 404);
        }

        $mn        = $this->monthName((int) $payslip['month'], (int) $payslip['year']);
        $emailSent = $this->sendStipendEmail(
            $id, $payslip,
            (int) $payslip['month'], (int) $payslip['year'],
            (float) $payslip['stipend_amount'],
            (int)   $payslip['present_days'],
            (int)   $payslip['lop_days'],
            (float) $payslip['deductions'],
            (float) $payslip['net_stipend'],
            $payslip['notes'] ?? ''
        );

        $this->repo->markAsPaid($id);
        return ['email' => $payslip['email'], 'email_sent' => $emailSent];
    }

    // -------------------------------------------------------------------------
    // Update stipend amount / notes
    // -------------------------------------------------------------------------

    public function update(int $id, float $stipendAmount, string $notes): void
    {
        $payslip = $this->repo->findById($id);
        if (!$payslip) {
            errorResponse('Intern payslip not found', 404);
        }

        $workingDays = (int) $payslip['working_days'];
        $presentDays = (int) $payslip['present_days'];
        $lopDays     = max(0, $workingDays - $presentDays);
        $perDay      = $stipendAmount / max(1, $workingDays);
        $deductions  = round($lopDays * $perDay, 2);
        $netStipend  = max(0, $stipendAmount - $deductions);

        $this->repo->update($id, $stipendAmount, $workingDays, $presentDays, $lopDays, $deductions, $netStipend, $notes);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private function sendStipendEmail(
        int $payslipId, array $intern,
        int $month, int $year,
        float $stipend, int $presentDays, int $lopDays,
        float $deductions, float $netStipend, string $notes
    ): bool {
        $mn         = $this->monthName($month, $year);
        $name       = htmlspecialchars(trim(($intern['first_name'] ?? '') . ' ' . ($intern['last_name'] ?? '')));
        $empId      = htmlspecialchars($intern['employee_id'] ?? '');
        $desig      = htmlspecialchars($intern['designation'] ?? 'Intern');
        $dept       = htmlspecialchars($intern['department_name'] ?? '');
        $workDays   = 26;
        $stipendFmt = number_format($stipend, 2);
        $dedFmt     = number_format($deductions, 2);
        $netFmt     = number_format($netStipend, 2);
        $co         = defined('COMPANY_NAME') ? COMPANY_NAME : 'Zonixtec';
        $noteHtml   = $notes
            ? '<div style="margin:0 30px 20px;background:#fef9c3;border-radius:8px;border-left:4px solid #f59e0b;padding:14px 18px;">'
              . '<p style="margin:0;font-size:13px;color:#92400e;"><strong>Note:</strong> ' . htmlspecialchars($notes) . '</p></div>'
            : '';

        $html  = '<!DOCTYPE html><html><head><meta charset="UTF-8"></head>';
        $html .= '<body style="font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:20px;">';
        $html .= '<div style="max-width:580px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px rgba(0,0,0,0.1);">';
        $html .= '<div style="background:linear-gradient(135deg,#0d9488 0%,#0891b2 100%);padding:32px 30px;text-align:center;color:#fff;">';
        $html .= '<h2 style="margin:0 0 6px;font-size:22px;">Intern Stipend Slip</h2>';
        $html .= '<p style="margin:0;font-size:14px;opacity:0.85;">' . $mn . ' &mdash; ' . $co . '</p>';
        $html .= '</div>';
        $html .= '<div style="padding:28px 30px 10px;">';
        $html .= '<p style="margin:0;font-size:15px;color:#333;">Dear <strong>' . $name . '</strong>,</p>';
        $html .= '<p style="margin:12px 0 0;font-size:14px;color:#555;line-height:1.6;">Your stipend slip for <strong>' . $mn . '</strong> is ready.</p>';
        $html .= '</div>';
        $html .= '<div style="padding:20px 30px;">';
        $html .= '<table style="width:100%;font-size:14px;border-collapse:collapse;">';
        $html .= '<tr><td style="padding:6px 0;color:#666;">Employee ID</td><td style="padding:6px 0;font-weight:600;color:#111;">' . $empId . '</td></tr>';
        $html .= '<tr><td style="padding:6px 0;color:#666;">Designation</td><td style="padding:6px 0;font-weight:600;color:#111;">' . $desig . '</td></tr>';
        $html .= '<tr><td style="padding:6px 0;color:#666;">Department</td><td style="padding:6px 0;font-weight:600;color:#111;">' . $dept . '</td></tr>';
        $html .= '<tr><td style="padding:6px 0;color:#666;">Working Days</td><td style="padding:6px 0;font-weight:600;color:#111;">' . $workDays . '</td></tr>';
        $html .= '<tr><td style="padding:6px 0;color:#666;">Present Days</td><td style="padding:6px 0;font-weight:600;color:#111;">' . $presentDays . '</td></tr>';
        $html .= '<tr><td style="padding:6px 0;color:#666;">LOP Days</td><td style="padding:6px 0;font-weight:600;color:#dc2626;">' . $lopDays . '</td></tr>';
        $html .= '</table></div>';
        $html .= '<div style="margin:0 30px 24px;background:#f0fdfa;border-radius:10px;border:1px solid #99f6e4;padding:20px;">';
        $html .= '<table style="width:100%;font-size:14px;border-collapse:collapse;">';
        $html .= '<tr><td style="padding:6px 0;color:#0d9488;">Monthly Stipend</td><td style="padding:6px 0;text-align:right;color:#111;">&#8377;' . $stipendFmt . '</td></tr>';
        $html .= '<tr><td style="padding:6px 0;color:#dc2626;">LOP Deduction</td><td style="padding:6px 0;text-align:right;color:#dc2626;">- &#8377;' . $dedFmt . '</td></tr>';
        $html .= '<tr style="border-top:2px solid #0d9488;"><td style="padding:10px 0 6px;font-size:16px;font-weight:700;color:#0d9488;">Net Stipend</td>';
        $html .= '<td style="padding:10px 0 6px;text-align:right;font-size:18px;font-weight:700;color:#0d9488;">&#8377;' . $netFmt . '</td></tr>';
        $html .= '</table></div>';
        $html .= $noteHtml;
        $html .= '<div style="padding:16px 30px 28px;text-align:center;">';
        $html .= '<a href="https://team.zonixtec.com" style="display:inline-block;padding:12px 32px;background:linear-gradient(135deg,#0d9488,#0891b2);color:#fff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">Login to HRMS</a>';
        $html .= '</div>';
        $html .= '<div style="background:#f9fafb;padding:16px 30px;text-align:center;font-size:12px;color:#9ca3af;">&copy; ' . $co . '. All rights reserved.</div>';
        $html .= '</div></body></html>';

        $altBody = "Dear $name,\n\nYour stipend for $mn:\n"
            . "Stipend: Rs.$stipendFmt\nLOP Deduction: Rs.$dedFmt\nNet Stipend: Rs.$netFmt\n"
            . ($notes ? "\nNote: $notes\n" : '');

        try {
            $result = sendEmail($intern['email'], "Your Stipend Slip for $mn - $co", $html, $altBody, [], 'salary_slip');
            if ($result) {
                $this->repo->markAsPaid($payslipId);
            }
            return (bool) $result;
        } catch (\Throwable $e) {
            error_log('[InternPayroll] Email failed: ' . $e->getMessage());
            return false;
        }
    }

    public function monthName(int $month, int $year): string
    {
        $names = ['', 'January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
        return ($names[$month] ?? 'Unknown') . ' ' . $year;
    }
}
