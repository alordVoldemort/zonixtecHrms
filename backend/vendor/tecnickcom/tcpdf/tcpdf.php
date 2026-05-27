<?php
/**
 * Simple Salary Slip PDF Generator
 * Creates professional PDF with all employee and salary data
 */
class TCPDF {
    private $w = 595;  // Page width
    private $h = 842;  // Page height
    private $m = 40;   // Margin
    private $cw;       // Content width
    
    private $data = [];
    private $month = '';
    
    public function __construct($o = "P", $u = "mm", $f = "A4") {
        $this->cw = $this->w - (2 * $this->m);
    }
    
    public function SetCreator($c) {}
    public function SetAuthor($a) {}
    public function SetTitle($t) {}
    public function setPrintHeader($p) {}
    public function setPrintFooter($p) {}
    public function SetMargins($l, $t, $r) {}
    public function SetAutoPageBreak($a, $m) {}
    public function SetFont($f, $s = "", $sz = 12) {}
    public function AddPage() {}
    public function Image($f, $x, $y, $w, $h = 0, $t = "", $l = "") {}
    public function Ln($h = null) {}
    public function getPageWidth() { return 210; }
    
    public function writeHTML($html, $ln = true, $fill = false, $reseth = true, $cell = false, $align = "") {
        // Extract all td content
        preg_match_all('/<td[^>]*>([^<]*)<\/td>/i', $html, $matches);
        if (!empty($matches[1])) {
            $cells = array_map('trim', $matches[1]);
            
            // Process pairs - each row should have exactly 2 cells
            for ($i = 0; $i < count($cells) - 1; $i += 2) {
                $key = $cells[$i];
                $val = $cells[$i + 1] ?? '';
                if (!empty($key)) {
                    $this->data[$key] = $val;
                }
            }
        }
        
        // Get month from MONTH key
        if (isset($this->data['MONTH'])) {
            $this->month = strtoupper($this->data['MONTH']);
        }
    }
    
    public function Output($name = "doc.pdf", $dest = "I") {
        $pdf = $this->makePDF();
        if ($dest === "F") {
            return file_put_contents($name, $pdf) !== false;
        } elseif ($dest === "S") {
            return $pdf;
        }
        header('Content-Type: application/pdf');
        echo $pdf;
        return true;
    }
    
    private function g($k, $d = 'N/A') {
        return isset($this->data[$k]) && $this->data[$k] !== '' ? $this->data[$k] : $d;
    }
    
    private function n($k) {
        return floatval(preg_replace('/[^0-9.]/', '', $this->g($k, '0')));
    }
    
    private function f($v) {
        return number_format(floatval($v), 2);
    }
    
    private function makePDF() {
        $s = "";
        $y = $this->h - $this->m;
        
        // === HEADER (Blue) ===
        $hh = 60;
        $hy = $y - $hh;
        $s .= "0.12 0.23 0.37 rg\n{$this->m} {$hy} {$this->cw} {$hh} re f\n";
        
        // Company name
        $s .= "BT\n1 1 1 rg\n/F2 16 Tf\n" . ($this->m + 20) . " " . ($hy + 35) . " Td\n";
        $s .= "(ZONIXTEC TECHNOLOGIES PVT. LTD.) Tj\nET\n";
        
        // Tagline
        $s .= "BT\n0.8 0.8 0.8 rg\n/F1 9 Tf\n" . ($this->m + 20) . " " . ($hy + 18) . " Td\n";
        $s .= "(IT Solutions \\& Services | hr@zonixtec.com) Tj\nET\n";
        
        $y = $hy - 5;
        
        // === TITLE BAR (Green) ===
        $th = 25;
        $ty = $y - $th;
        $s .= "0.3 0.69 0.31 rg\n{$this->m} {$ty} {$this->cw} {$th} re f\n";
        $s .= "BT\n1 1 1 rg\n/F2 11 Tf\n" . ($this->m + $this->cw/2 - 60) . " " . ($ty + 8) . " Td\n";
        $s .= "(PAYSLIP FOR " . $this->esc($this->month ?: 'SALARY SLIP') . ") Tj\nET\n";
        
        $y = $ty - 8;
        
        // === EMPLOYEE INFO HEADER ===
        $s .= "0.94 0.94 0.94 rg\n{$this->m} " . ($y - 18) . " {$this->cw} 18 re f\n";
        $s .= "BT\n0.12 0.23 0.37 rg\n/F2 9 Tf\n" . ($this->m + 10) . " " . ($y - 13) . " Td\n";
        $s .= "(EMPLOYEE INFORMATION) Tj\nET\n";
        $y -= 18;
        
        // === EMPLOYEE TABLE ===
        $rh = 16;
        $hw = $this->cw / 2;
        $rows = [
            ['Employee Name', $this->g('Employee Name'), 'Working Days', $this->g('Working Days', '26')],
            ['Employee ID', $this->g('Employee ID'), 'LOP Days', $this->g('LOP Days', '0')],
            ['Designation', $this->g('Designation'), 'Paid Days', $this->g('Paid Days', '26')],
            ['Department', $this->g('Department'), 'Bank Name', $this->g('Bank Name')],
            ['Date of Joining', $this->g('Date of Joining'), 'Bank A/c No', $this->g('Bank A/c No')],
            ['UAN', $this->g('UAN', '-'), '', ''],
        ];
        
        // Table border
        $tableH = count($rows) * $rh;
        $s .= "0.7 0.7 0.7 RG\n0.5 w\n{$this->m} " . ($y - $tableH) . " {$this->cw} {$tableH} re S\n";
        $s .= ($this->m + $hw) . " " . ($y - $tableH) . " m " . ($this->m + $hw) . " {$y} l S\n";
        
        foreach ($rows as $i => $r) {
            $ry = $y - (($i + 1) * $rh) + 4;
            
            // Left side
            $s .= "BT\n0.4 0.4 0.4 rg\n/F1 8 Tf\n" . ($this->m + 8) . " {$ry} Td\n({$this->esc($r[0])}:) Tj\nET\n";
            $s .= "BT\n0 0 0 rg\n/F2 9 Tf\n" . ($this->m + 85) . " {$ry} Td\n({$this->esc($r[1])}) Tj\nET\n";
            
            // Right side
            if ($r[2]) {
                $s .= "BT\n0.4 0.4 0.4 rg\n/F1 8 Tf\n" . ($this->m + $hw + 8) . " {$ry} Td\n({$this->esc($r[2])}:) Tj\nET\n";
                $s .= "BT\n0 0 0 rg\n/F2 9 Tf\n" . ($this->m + $hw + 85) . " {$ry} Td\n({$this->esc($r[3])}) Tj\nET\n";
            }
            
            // Row line
            if ($i < count($rows) - 1) {
                $lineY = $y - (($i + 1) * $rh);
                $s .= "{$this->m} {$lineY} m " . ($this->m + $this->cw) . " {$lineY} l S\n";
            }
        }
        
        $y -= $tableH + 10;
        
        // === SALARY HEADER ===
        $s .= "0.94 0.94 0.94 rg\n{$this->m} " . ($y - 18) . " {$this->cw} 18 re f\n";
        $s .= "BT\n0.12 0.23 0.37 rg\n/F2 9 Tf\n" . ($this->m + 10) . " " . ($y - 13) . " Td\n";
        $s .= "(SALARY DETAILS) Tj\nET\n";
        $y -= 18;
        
        // === EARNINGS / DEDUCTIONS HEADERS ===
        $colH = 20;
        $colY = $y - $colH;
        $s .= "0.12 0.23 0.37 rg\n{$this->m} {$colY} {$hw} {$colH} re f\n";
        $s .= "BT\n1 1 1 rg\n/F2 9 Tf\n" . ($this->m + 10) . " " . ($colY + 6) . " Td\n(EARNINGS) Tj\nET\n";
        $s .= "BT\n1 1 1 rg\n/F2 9 Tf\n" . ($this->m + $hw - 55) . " " . ($colY + 6) . " Td\n(Amount) Tj\nET\n";
        
        $s .= "0.12 0.23 0.37 rg\n" . ($this->m + $hw) . " {$colY} {$hw} {$colH} re f\n";
        $s .= "BT\n1 1 1 rg\n/F2 9 Tf\n" . ($this->m + $hw + 10) . " " . ($colY + 6) . " Td\n(DEDUCTIONS) Tj\nET\n";
        $s .= "BT\n1 1 1 rg\n/F2 9 Tf\n" . ($this->m + $this->cw - 55) . " " . ($colY + 6) . " Td\n(Amount) Tj\nET\n";
        
        $y = $colY;
        
        // === EARNINGS & DEDUCTIONS ROWS ===
        $earn = [
            ['Basic Salary', $this->f($this->n('base_salary'))],
            ['HRA', $this->f($this->n('hra'))],
            ['Conveyance', $this->f($this->n('conveyance'))],
            ['Special Allowance', $this->f($this->n('special'))],
            ['Medical', $this->f($this->n('medical'))],
            ['Bonus', $this->f($this->n('bonus'))],
        ];
        
        $ded = [
            ['EPF', $this->f($this->n('epf'))],
            ['Professional Tax', $this->f($this->n('professional_tax'))],
            ['ESI', $this->f($this->n('esi'))],
            ['Leave Deduction', $this->f($this->n('leave_deduction'))],
            ['Other', $this->f($this->n('other_deductions'))],
            ['', ''],
        ];
        
        $srh = 18;
        for ($i = 0; $i < 6; $i++) {
            $ry = $y - (($i + 1) * $srh);
            
            // Alternate bg
            if ($i % 2 == 0) {
                $s .= "0.97 0.97 0.97 rg\n{$this->m} {$ry} {$hw} {$srh} re f\n";
                $s .= ($this->m + $hw) . " {$ry} {$hw} {$srh} re f\n";
            }
            
            // Earnings
            $s .= "BT\n0.2 0.2 0.2 rg\n/F1 8 Tf\n" . ($this->m + 10) . " " . ($ry + 5) . " Td\n({$this->esc($earn[$i][0])}) Tj\nET\n";
            $s .= "BT\n0.13 0.55 0.13 rg\n/F2 9 Tf\n" . ($this->m + $hw - 55) . " " . ($ry + 5) . " Td\n({$earn[$i][1]}) Tj\nET\n";
            
            // Deductions
            if ($ded[$i][0]) {
                $s .= "BT\n0.2 0.2 0.2 rg\n/F1 8 Tf\n" . ($this->m + $hw + 10) . " " . ($ry + 5) . " Td\n({$this->esc($ded[$i][0])}) Tj\nET\n";
                $s .= "BT\n0.8 0.2 0.2 rg\n/F2 9 Tf\n" . ($this->m + $this->cw - 55) . " " . ($ry + 5) . " Td\n({$ded[$i][1]}) Tj\nET\n";
            }
        }
        
        $y -= 6 * $srh;
        
        // === TOTALS ===
        $totH = 24;
        $totY = $y - $totH;
        $gross = $this->f($this->n('gross_earnings'));
        $totDed = $this->f($this->n('total_deductions'));
        
        // Gross (green)
        $s .= "0.88 0.95 0.88 rg\n{$this->m} {$totY} {$hw} {$totH} re f\n";
        $s .= "BT\n0.13 0.55 0.13 rg\n/F2 9 Tf\n" . ($this->m + 10) . " " . ($totY + 8) . " Td\n(GROSS EARNINGS) Tj\nET\n";
        $s .= "BT\n0.13 0.55 0.13 rg\n/F2 10 Tf\n" . ($this->m + $hw - 70) . " " . ($totY + 8) . " Td\n(Rs. {$gross}) Tj\nET\n";
        
        // Deductions (red)
        $s .= "1 0.9 0.9 rg\n" . ($this->m + $hw) . " {$totY} {$hw} {$totH} re f\n";
        $s .= "BT\n0.8 0.2 0.2 rg\n/F2 9 Tf\n" . ($this->m + $hw + 10) . " " . ($totY + 8) . " Td\n(TOTAL DEDUCTIONS) Tj\nET\n";
        $s .= "BT\n0.8 0.2 0.2 rg\n/F2 10 Tf\n" . ($this->m + $this->cw - 70) . " " . ($totY + 8) . " Td\n(Rs. {$totDed}) Tj\nET\n";
        
        $y = $totY - 10;
        
        // === NET PAY ===
        $netH = 50;
        $netY = $y - $netH;
        $net = $this->f($this->n('net_salary'));
        $words = $this->words((int)$this->n('net_salary'));
        
        $s .= "0.13 0.55 0.13 rg\n{$this->m} {$netY} {$this->cw} {$netH} re f\n";
        $s .= "BT\n1 1 1 rg\n/F1 10 Tf\n" . ($this->m + 15) . " " . ($netY + 35) . " Td\n(NET SALARY PAYABLE) Tj\nET\n";
        $s .= "BT\n1 1 1 rg\n/F2 18 Tf\n" . ($this->m + $this->cw - 150) . " " . ($netY + 30) . " Td\n(Rs. {$net}) Tj\nET\n";
        $s .= "BT\n0.85 1 0.85 rg\n/F1 8 Tf\n" . ($this->m + 15) . " " . ($netY + 10) . " Td\n(In Words: {$this->esc($words)} Rupees Only) Tj\nET\n";
        
        $y = $netY - 12;
        
        // === FOOTER ===
        $s .= "0.95 0.95 0.95 rg\n{$this->m} " . ($y - 30) . " {$this->cw} 30 re f\n";
        $s .= "BT\n0.5 0.5 0.5 rg\n/F1 8 Tf\n" . ($this->m + $this->cw/2 - 130) . " " . ($y - 18) . " Td\n";
        $s .= "(This is a system-generated payslip and does not require a signature.) Tj\nET\n";
        
        return $this->build($s);
    }
    
    private function esc($s) {
        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $s);
    }
    
    private function words($n) {
        if ($n == 0) return 'Zero';
        $o = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
        $t = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
        $w = '';
        if ($n >= 100000) { $w .= $this->words(floor($n/100000)).' Lakh '; $n %= 100000; }
        if ($n >= 1000) { $w .= $this->words(floor($n/1000)).' Thousand '; $n %= 1000; }
        if ($n >= 100) { $w .= $o[floor($n/100)].' Hundred '; $n %= 100; }
        if ($n >= 20) { $w .= $t[floor($n/10)].' '; $n %= 10; }
        if ($n > 0) { $w .= $o[$n]; }
        return trim($w);
    }
    
    private function build($stream) {
        $pdf = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
        $o = [];
        
        $o[1] = strlen($pdf);
        $pdf .= "1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n";
        
        $o[2] = strlen($pdf);
        $pdf .= "2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n";
        
        $o[3] = strlen($pdf);
        $pdf .= "3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 {$this->w} {$this->h}]/Resources<</Font<</F1 4 0 R/F2 5 0 R>>>>/Contents 6 0 R>>\nendobj\n";
        
        $o[4] = strlen($pdf);
        $pdf .= "4 0 obj\n<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>\nendobj\n";
        
        $o[5] = strlen($pdf);
        $pdf .= "5 0 obj\n<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>\nendobj\n";
        
        $len = strlen($stream);
        $o[6] = strlen($pdf);
        $pdf .= "6 0 obj\n<</Length {$len}>>\nstream\n{$stream}endstream\nendobj\n";
        
        $xref = strlen($pdf);
        $pdf .= "xref\n0 7\n0000000000 65535 f \n";
        for ($i = 1; $i <= 6; $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $o[$i]);
        }
        $pdf .= "trailer\n<</Size 7/Root 1 0 R>>\nstartxref\n{$xref}\n%%EOF\n";
        
        return $pdf;
    }
}
