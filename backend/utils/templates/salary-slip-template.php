<?php
/**
 * TCPDF HTML template for Salary Slip PDF attachment.
 *
 * Variables injected by SalarySlipPDF::buildHtml():
 *   $d            – payslip data array
 *   $logoPath     – absolute server path to logo image (may not exist)
 *   $cname        – company name string
 *   $mnLabel      – "January 2026" style month string
 *   $amountInWords – net salary spelled out in words
 */

// ── Helper ──────────────────────────────────────────────────────────────
if (!function_exists('_slipFmtMoney')) {
    function _slipFmtMoney($v): string {
        return 'Rs. ' . number_format((float)$v, 2);
    }
}

// ── Employee info ────────────────────────────────────────────────────────
$fn    = htmlspecialchars(trim(($d['first_name'] ?? '') . ' ' . ($d['last_name'] ?? '')) ?: 'N/A');
$empId = htmlspecialchars($d['employee_id'] ?? 'N/A');
$desig = htmlspecialchars($d['designation'] ?? 'N/A');
$dept  = htmlspecialchars($d['department_name'] ?? 'N/A');
$doj   = !empty($d['date_of_joining'])
            ? htmlspecialchars(date('d-m-Y', strtotime($d['date_of_joining'])))
            : 'N/A';
$uan   = htmlspecialchars($d['uan'] ?? 'N/A');
$bank  = htmlspecialchars($d['bank_name'] ?? 'N/A');
$acct  = htmlspecialchars($d['bank_account'] ?? 'N/A');

// ── Days ────────────────────────────────────────────────────────────────
$wdays   = (int)($d['working_days'] ?? 0);
$lopDays = (float)($d['lop_days'] ?? 0);
$paidDays = max(0, $wdays - $lopDays);
$lopFmt   = ($lopDays  == floor($lopDays))  ? (int)$lopDays  : number_format($lopDays,  1);
$paidFmt  = ($paidDays == floor($paidDays)) ? (int)$paidDays : number_format($paidDays, 1);

// ── Amounts ─────────────────────────────────────────────────────────────
$ctc   = _slipFmtMoney($d['annual_ctc']    ?? 0);
$pday  = _slipFmtMoney($d['per_day_salary'] ?? 0);
$basic = _slipFmtMoney($d['basic_salary']   ?? 0);
$hra   = _slipFmtMoney($d['hra']            ?? 0);
$tel   = _slipFmtMoney($d['telephonic_allowance'] ?? 0);
$med   = _slipFmtMoney($d['medical_allowance']    ?? 0);
$conv  = _slipFmtMoney($d['conveyance_allowance'] ?? 0);
$spl   = _slipFmtMoney($d['special_allowance']    ?? 0);
$gross = _slipFmtMoney($d['gross_salary']   ?? 0);

$pf     = _slipFmtMoney($d['pf_deduction']    ?? 0);
$esi    = _slipFmtMoney($d['esi_deduction']   ?? 0);
$pt     = _slipFmtMoney($d['tax_deduction']   ?? 0);
$lopAmt = _slipFmtMoney($d['leave_deduction'] ?? $d['other_deduction'] ?? 0);
$totalD = _slipFmtMoney($d['total_deduction'] ?? 0);
$net    = _slipFmtMoney($d['net_salary']      ?? 0);
?>
<style>
    body          { font-family: dejavusans, helvetica, sans-serif; font-size: 9pt; color: #1a1f36; }
    table         { border-collapse: collapse; width: 100%; }
    .lbl          { color: #64718e; font-size: 8pt; padding: 6px 8px; }
    .val          { color: #1a1f36; font-weight: bold; font-size: 9pt; padding: 6px 8px; }
    .sec-title    { font-size: 8pt; font-weight: bold; letter-spacing: 1px;
                    text-transform: uppercase; color: #1e3a5f; }
    .row-sep      { border-bottom: 1px solid #edf1f7; }
</style>

<!-- ═══ HEADER ═══ -->
<table cellpadding="0" cellspacing="0">
<tr>
  <td width="65%" style="background-color:#1e3a5f; padding:14px 18px; vertical-align:middle;">
    <?php if (file_exists($logoPath)): ?>
      <img src="<?= $logoPath ?>" height="34" alt="<?= htmlspecialchars($cname) ?>">
    <?php else: ?>
      <span style="font-size:14pt; font-weight:bold; color:#ffffff;"><?= htmlspecialchars($cname) ?></span>
    <?php endif; ?>
    <br>
    <span style="font-size:7pt; color:#93b8d8; letter-spacing:1px;">SALARY SLIP &mdash; CONFIDENTIAL</span>
  </td>
  <td width="35%" style="background-color:#1e3a5f; padding:14px 18px; text-align:right; vertical-align:middle;">
    <span style="font-size:7pt; color:#93b8d8; letter-spacing:1px; display:block;">SALARY PERIOD</span>
    <span style="font-size:13pt; font-weight:bold; color:#ffffff;"><?= htmlspecialchars($mnLabel) ?></span>
  </td>
</tr>
</table>

<br>

<!-- ═══ EMPLOYEE INFORMATION ═══ -->
<table cellpadding="0" cellspacing="0" style="margin-bottom:3px;">
<tr>
  <td style="padding:6px 12px 6px 10px; background-color:#eef2f8;
             border-top:1px solid #d4dcea; border-bottom:1px solid #d4dcea;
             border-left:3px solid #1e3a5f;">
    <span class="sec-title">Employee Information</span>
  </td>
</tr>
</table>

<table cellpadding="0" cellspacing="0">
  <tr class="row-sep">
    <td class="lbl" width="22%">Employee Name</td>
    <td class="val" width="28%"><?= $fn ?></td>
    <td class="lbl" width="22%">Annual CTC</td>
    <td class="val" width="28%"><?= $ctc ?></td>
  </tr>
  <tr class="row-sep">
    <td class="lbl">Employee ID</td>
    <td class="val"><?= $empId ?></td>
    <td class="lbl">Per Day Salary</td>
    <td class="val"><?= $pday ?></td>
  </tr>
  <tr class="row-sep">
    <td class="lbl">Designation</td>
    <td class="val"><?= $desig ?></td>
    <td class="lbl">Total Working Days</td>
    <td class="val"><?= $wdays ?></td>
  </tr>
  <tr class="row-sep">
    <td class="lbl">Department</td>
    <td class="val"><?= $dept ?></td>
    <td class="lbl">LOP Days</td>
    <td class="val"><?= $lopFmt ?></td>
  </tr>
  <tr class="row-sep">
    <td class="lbl">Date of Joining</td>
    <td class="val"><?= $doj ?></td>
    <td class="lbl">Paid Days</td>
    <td class="val"><?= $paidFmt ?></td>
  </tr>
  <tr class="row-sep">
    <td class="lbl">UAN</td>
    <td class="val"><?= $uan ?></td>
    <td class="lbl">Bank Name</td>
    <td class="val"><?= $bank ?></td>
  </tr>
  <tr>
    <td class="lbl"></td>
    <td class="val"></td>
    <td class="lbl">Bank A/c No.</td>
    <td class="val"><?= $acct ?></td>
  </tr>
</table>

<br>

<!-- ═══ EARNINGS & DEDUCTIONS ═══ -->
<table cellpadding="0" cellspacing="0" style="margin-bottom:3px;">
<tr>
  <td style="padding:6px 12px 6px 10px; background-color:#eef2f8;
             border-top:1px solid #d4dcea; border-bottom:1px solid #d4dcea;
             border-left:3px solid #1e3a5f;">
    <span class="sec-title">Earnings &amp; Deductions</span>
  </td>
</tr>
</table>

<table cellpadding="7" cellspacing="0">
  <thead>
  <tr>
    <th width="38%" style="background-color:#1e3a5f; color:#ffffff; font-size:8pt;
        letter-spacing:1px; text-align:left;">Earnings</th>
    <th width="12%" style="background-color:#1e3a5f; color:#ffffff; font-size:8pt;
        letter-spacing:1px; text-align:right; border-right:1px solid #2d5182;">Amount</th>
    <th width="38%" style="background-color:#243f6b; color:#ffffff; font-size:8pt;
        letter-spacing:1px; text-align:left; padding-left:14px;">Deductions</th>
    <th width="12%" style="background-color:#243f6b; color:#ffffff; font-size:8pt;
        letter-spacing:1px; text-align:right;">Amount</th>
  </tr>
  </thead>
  <tbody>
  <tr style="border-bottom:1px solid #f0f3f8;">
    <td style="color:#3a4460;">Basic Salary <span style="color:#9aa5bb; font-size:7.5pt;">(50%)</span></td>
    <td style="text-align:right; font-weight:bold; border-right:1px solid #e0e8f4;"><?= $basic ?></td>
    <td style="color:#3a4460; padding-left:14px;">Employee PF <span style="color:#9aa5bb; font-size:7.5pt;">(6% of Basic)</span></td>
    <td style="text-align:right; font-weight:bold; color:#c0392b;"><?= $pf ?></td>
  </tr>
  <tr style="border-bottom:1px solid #f0f3f8;">
    <td style="color:#3a4460;">House Rent Allowance <span style="color:#9aa5bb; font-size:7.5pt;">(25%)</span></td>
    <td style="text-align:right; font-weight:bold; border-right:1px solid #e0e8f4;"><?= $hra ?></td>
    <td style="color:#3a4460; padding-left:14px;">Employer PF <span style="color:#9aa5bb; font-size:7.5pt;">(Contrib)</span></td>
    <td style="text-align:right; font-weight:bold; color:#8a96ad;"><?= $esi ?></td>
  </tr>
  <tr style="border-bottom:1px solid #f0f3f8;">
    <td style="color:#3a4460;">Telephonic Allowance <span style="color:#9aa5bb; font-size:7.5pt;">(0.90%)</span></td>
    <td style="text-align:right; font-weight:bold; border-right:1px solid #e0e8f4;"><?= $tel ?></td>
    <td style="color:#3a4460; padding-left:14px;">Professional Tax</td>
    <td style="text-align:right; font-weight:bold; color:#c0392b;"><?= $pt ?></td>
  </tr>
  <tr style="border-bottom:1px solid #f0f3f8;">
    <td style="color:#3a4460;">Medical Allowance <span style="color:#9aa5bb; font-size:7.5pt;">(3.75%)</span></td>
    <td style="text-align:right; font-weight:bold; border-right:1px solid #e0e8f4;"><?= $med ?></td>
    <td style="color:#3a4460; padding-left:14px;">LOP Deduction</td>
    <td style="text-align:right; font-weight:bold; color:#c0392b;"><?= $lopAmt ?></td>
  </tr>
  <tr style="border-bottom:1px solid #f0f3f8;">
    <td style="color:#3a4460;">Conveyance Allowance <span style="color:#9aa5bb; font-size:7.5pt;">(4.80%)</span></td>
    <td style="text-align:right; font-weight:bold; border-right:1px solid #e0e8f4;"><?= $conv ?></td>
    <td style="padding-left:14px;"></td>
    <td></td>
  </tr>
  <tr>
    <td style="color:#3a4460;">Special Allowance <span style="color:#9aa5bb; font-size:7.5pt;">(9.55%)</span></td>
    <td style="text-align:right; font-weight:bold; border-right:1px solid #e0e8f4;"><?= $spl ?></td>
    <td style="padding-left:14px;"></td>
    <td></td>
  </tr>
  </tbody>
  <tfoot>
  <tr style="background-color:#f0f4fa; border-top:2px solid #c8d4e4;">
    <td style="font-weight:bold; font-size:9.5pt; color:#1e3a5f; padding:9px 7px;">Gross Salary</td>
    <td style="text-align:right; font-weight:bold; font-size:9.5pt; color:#1e3a5f;
               border-right:2px solid #c8d4e4; padding:9px 7px;"><?= $gross ?></td>
    <td style="font-weight:bold; font-size:9.5pt; color:#b03020; padding:9px 7px 9px 14px;">Total Deductions</td>
    <td style="text-align:right; font-weight:bold; font-size:9.5pt; color:#b03020; padding:9px 7px;"><?= $totalD ?></td>
  </tr>
  </tfoot>
</table>

<br>

<!-- ═══ NET PAY ═══ -->
<table cellpadding="14" cellspacing="0">
<tr>
  <td width="55%" style="background-color:#1e3a5f; vertical-align:middle;">
    <span style="font-size:7pt; color:#93b8d8; letter-spacing:1px; display:block;">NET PAYABLE SALARY</span>
    <span style="font-size:17pt; font-weight:bold; color:#ffffff;"><?= $net ?></span>
  </td>
  <td width="45%" style="background-color:#1e3a5f; vertical-align:middle; text-align:right;">
    <span style="font-size:7pt; color:#93b8d8; letter-spacing:1px; display:block;">AMOUNT IN WORDS</span>
    <span style="font-size:8.5pt; font-style:italic; color:#dde8f8;"><?= htmlspecialchars($amountInWords) ?> Only</span>
  </td>
</tr>
</table>

<br>

<p style="font-size:7.5pt; color:#8a96ad; text-align:center;">
  This is a system-generated payslip and does not require a signature. For queries, contact HR.
  &mdash; <?= htmlspecialchars($cname) ?>
</p>
