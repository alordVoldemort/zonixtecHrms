<?php
/**
 * SalarySlipPDF
 * Generates a professional A4 salary slip PDF using TCPDF + HTML template.
 *
 * Usage:
 *   $pdf  = new SalarySlipPDF();
 *   $path = $pdf->saveToDisk($data);   // returns absolute tmp file path or null
 *   // attach $path to email, then unlink($path)
 *
 * $data keys (from PayrollController::buildEmailPayslipData() + month/year):
 *   first_name, last_name, employee_id, designation, department_name,
 *   month (int 1-12), year (int),
 *   basic_salary, hra, telephonic_allowance, medical_allowance,
 *   conveyance_allowance, special_allowance, gross_salary,
 *   pf_deduction, esi_deduction, tax_deduction, leave_deduction, total_deduction,
 *   net_salary, working_days, lop_days
 */

class SalarySlipPDF
{
    private string $tcpdfPath;
    private string $logoPath;
    private string $templatePath;

    public function __construct()
    {
        $this->tcpdfPath    = __DIR__ . '/../vendor/tecnickcom/tcpdf/tcpdf.php';
        $this->logoPath     = __DIR__ . '/../uploads/logo.png';
        $this->templatePath = __DIR__ . '/templates/salary-slip-template.php';
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Public API
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Generate the PDF, write to a temp file and return its absolute path.
     * Returns null if TCPDF is missing or an error occurs.
     */
    public function saveToDisk(array $data): ?string
    {
        if (!file_exists($this->tcpdfPath)) {
            error_log('[SalarySlipPDF] TCPDF not found: ' . $this->tcpdfPath);
            return null;
        }

        if (!file_exists($this->templatePath)) {
            error_log('[SalarySlipPDF] Template not found: ' . $this->templatePath);
            return null;
        }

        require_once $this->tcpdfPath;

        $month = (int) ($data['month'] ?? 1);
        $year  = (int) ($data['year']  ?? (int) date('Y'));

        try {
            $pdf = new TCPDF('P', 'mm', 'A4', true, 'UTF-8', false);

            $cname = defined('COMPANY_NAME') ? COMPANY_NAME : 'Zonixtec';

            $pdf->SetCreator($cname . ' HRMS');
            $pdf->SetAuthor($cname);
            $pdf->SetTitle('Salary Slip - ' . $this->monthLabel($month, $year));
            $pdf->SetSubject('Payslip');

            $pdf->setPrintHeader(false);
            $pdf->setPrintFooter(false);
            $pdf->SetMargins(10, 10, 10);
            $pdf->SetAutoPageBreak(true, 15);
            $pdf->AddPage();

            $html = $this->buildHtml($data, $month, $year);
            $pdf->writeHTML($html, true, false, true, false, '');

            $empId   = preg_replace('/[^A-Za-z0-9_-]/', '_', $data['employee_id'] ?? 'EMP');
            $mn      = str_replace(' ', '_', $this->monthLabel($month, $year));
            $fname   = "Salary_Slip_{$empId}_{$mn}.pdf";
            $tmpPath = rtrim(sys_get_temp_dir(), DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . $fname;

            $pdf->Output($tmpPath, 'F');

            if (!file_exists($tmpPath) || filesize($tmpPath) === 0) {
                error_log('[SalarySlipPDF] Output file is empty or missing.');
                return null;
            }

            return $tmpPath;

        } catch (\Throwable $e) {
            error_log('[SalarySlipPDF] ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
            return null;
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // HTML generation
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Renders the salary slip HTML by loading the template with all variables in scope.
     * Template receives: $d, $logoPath, $cname, $mnLabel, $amountInWords
     */
    private function buildHtml(array $data, int $month, int $year): string
    {
        $d             = $data;
        $logoPath      = $this->logoPath;
        $cname         = defined('COMPANY_NAME') ? COMPANY_NAME : 'Zonixtec';
        $mnLabel       = $this->monthLabel($month, $year);
        $amountInWords = $this->numberToWords((float) ($data['net_salary'] ?? 0));

        ob_start();
        include $this->templatePath;
        return ob_get_clean();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Utilities  — do NOT modify these
    // ─────────────────────────────────────────────────────────────────────────

    private function monthLabel(int $month, int $year): string
    {
        $names = ['', 'January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
        return ($names[$month] ?? 'Month') . ' ' . $year;
    }

    /**
     * Convert a numeric amount to Indian English words.
     * e.g. 45250.50 -> "Forty-Five Thousand Two Hundred Fifty Rupees and Fifty Paise"
     */
    public function numberToWords(float $number): string
    {
        $number  = round($number, 2);
        $intPart = (int) $number;
        $decPart = (int) round(($number - $intPart) * 100);

        $out = $this->intToWords($intPart) . ' Rupees';
        if ($decPart > 0) {
            $out .= ' and ' . $this->intToWords($decPart) . ' Paise';
        }
        return $out;
    }

    private function intToWords(int $n): string
    {
        if ($n === 0) return 'Zero';
        if ($n < 0)  return 'Minus ' . $this->intToWords(-$n);

        $ones = [
            '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
            'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
            'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
        ];
        $tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        if ($n < 20)  return $ones[$n];
        if ($n < 100) return $tens[(int)($n / 10)] . ($n % 10 ? '-' . $ones[$n % 10] : '');

        $units = [
            [10000000, 'Crore'],
            [100000,   'Lakh'],
            [1000,     'Thousand'],
            [100,      'Hundred'],
        ];
        foreach ($units as [$div, $label]) {
            if ($n >= $div) {
                $q = (int)($n / $div);
                $r = $n % $div;
                return $this->intToWords($q) . ' ' . $label . ($r > 0 ? ' ' . $this->intToWords($r) : '');
            }
        }
        return '';
    }
