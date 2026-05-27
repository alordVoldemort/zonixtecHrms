<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payslip &mdash; <?= htmlspecialchars($employeeName) ?> &mdash; <?= htmlspecialchars($monthName) ?></title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
            font-family: 'Inter', 'Segoe UI', Arial, sans-serif;
            font-size: 12px;
            line-height: 1.5;
            background: #dde2ec;
            padding: 32px 16px 52px;
            color: #1a1f36;
        }

      
        .action-bar {
            position: fixed;
            top: 16px; right: 20px;
            display: flex; gap: 10px;
            z-index: 100;
        }
        .action-bar button {
            font-family: inherit;
            font-size: 13px; font-weight: 600;
            padding: 9px 22px;
            border: none; border-radius: 8px;
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(0,0,0,.18);
            transition: opacity .15s;
        }
        .action-bar button:hover { opacity: .85; }
        .btn-print { background: #1e3a5f; color: #fff; }
        .btn-close  { background: #fff; color: #1e3a5f; border: 1.5px solid #b8c6d8; }

        
        .slip {
            max-width: 860px;
            margin: 0 auto;
            background: #fff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 8px 40px rgba(20,40,80,.15);
            border: 1px solid #c8d4e4;
        }

       
        .slip-header {
            background: linear-gradient(135deg, #1e3a5f 0%, #0f2240 100%);
            padding: 0;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
        }
        .header-table td { padding: 22px 28px; vertical-align: middle; }
        .hd-logo  { width: 120px; }
        .hd-logo img { height: 50px; display: block; }
        .hd-title { text-align: center; }
        .hd-title .company-name {
            color: #fff;
            font-size: 20px; font-weight: 800; letter-spacing: .4px;
        }
        .hd-title .payslip-label {
            color: #93b8d8;
            font-size: 12px; font-weight: 500;
            margin-top: 3px; letter-spacing: .5px; text-transform: uppercase;
        }
        .hd-period { text-align: right; }
        .hd-period .period-badge {
            display: inline-block;
            background: rgba(255,255,255,.12);
            border: 1.5px solid rgba(255,255,255,.2);
            border-radius: 8px;
            padding: 8px 18px;
        }
        .period-badge .p-label { color: #93b8d8; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .7px; }
        .period-badge .p-value { color: #fff; font-size: 15px; font-weight: 700; margin-top: 2px; }

       
        .sec-head {
            width: 100%;
            background: #eef2f8;
            border-top: 1px solid #d4dcea;
            border-bottom: 1px solid #d4dcea;
        }
        .sec-head td {
            padding: 8px 20px;
            font-size: 10.5px; font-weight: 700;
            letter-spacing: 1px; text-transform: uppercase;
            color: #1e3a5f;
            border-left: 4px solid #1e3a5f;
        }

       
        .info-table {
            width: 100%;
            border-collapse: collapse;
        }
        .info-table td {
            padding: 8px 14px 8px 20px;
            border-bottom: 1px solid #edf1f7;
            vertical-align: top;
        }
        /* 4-column: label | value | label | value */
        .info-table .col-lbl {
            width: 18%;
            color: #64718e;
            font-weight: 500;
            font-size: 11.5px;
            white-space: nowrap;
        }
        .info-table .col-val {
            width: 32%;
            color: #1a1f36;
            font-weight: 600;
            font-size: 12px;
            padding-right: 28px;
            border-right: 1px dashed #d8e0ec;
            white-space: nowrap;
        }
        .info-table .col-lbl2 {
            width: 18%;
            color: #64718e;
            font-weight: 500;
            font-size: 11.5px;
            white-space: nowrap;
            padding-left: 28px;
        }
        .info-table .col-val2 {
            width: 32%;
            color: #1a1f36;
            font-weight: 600;
            font-size: 12px;
            white-space: nowrap;
        }
        .info-table tr:last-child td { border-bottom: none; }

       
        /* 4-column: earning-name | earn-amt | ded-name | ded-amt */
        .ed-table {
            width: 100%;
            border-collapse: collapse;
        }
        .ed-table thead tr th {
            padding: 10px 16px;
            font-size: 11px; font-weight: 700;
            letter-spacing: .6px; text-transform: uppercase;
            color: #fff;
        }
        .ed-table thead .th-earn  { background: #1e3a5f; width: 38%; text-align: left; }
        .ed-table thead .th-earn-amt { background: #1e3a5f; width: 12%; text-align: right; border-right: 2px solid #2d5182; }
        .ed-table thead .th-ded   { background: #243f6b; width: 38%; text-align: left; padding-left: 20px; }
        .ed-table thead .th-ded-amt  { background: #243f6b; width: 12%; text-align: right; }

        .ed-table tbody tr td {
            padding: 9px 16px;
            border-bottom: 1px solid #f0f3f8;
            font-size: 12px;
            vertical-align: middle;
        }
        .ed-table tbody tr:last-child td { border-bottom: none; }

        .td-earn-name { color: #3a4460; width: 38%; }
        .td-earn-amt  { color: #1a1f36; font-weight: 600; text-align: right; width: 12%; border-right: 2px solid #e0e8f4; white-space: nowrap; }
        .td-ded-name  { color: #3a4460; width: 38%; padding-left: 20px; }
        .td-ded-amt   { color: #c0392b; font-weight: 600; text-align: right; width: 12%; white-space: nowrap; }
        .td-ded-amt.muted { color: #8a96ad; font-size: 11.5px; }
        .td-empty     { border-right: 2px solid #e0e8f4; }

        .row-pct { color: #9aa5bb; font-size: 11px; margin-left: 4px; }

        /* Totals row */
        .ed-table tfoot tr td {
            padding: 11px 16px;
            font-weight: 700; font-size: 12.5px;
            background: #f0f4fa;
            border-top: 2px solid #c8d4e4;
        }
        .tf-earn-lbl { color: #1e3a5f; }
        .tf-earn-amt { color: #1e3a5f; text-align: right; border-right: 2px solid #c8d4e4; }
        .tf-ded-lbl  { color: #b03020; padding-left: 20px; }
        .tf-ded-amt  { color: #b03020; text-align: right; }

        .net-table {
            width: 100%;
            border-collapse: collapse;
            background: linear-gradient(135deg, #1e3a5f 0%, #243f70 100%);
        }
        .net-table td { padding: 22px 28px; vertical-align: middle; }
        .net-left-cell { }
        .net-lbl  { color: #93b8d8; font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .7px; }
        .net-amt  { color: #fff; font-size: 32px; font-weight: 800; letter-spacing: -.5px; margin-top: 4px; white-space: nowrap; }
        .net-right-cell { text-align: right; }
        .net-words-lbl { color: #93b8d8; font-size: 10.5px; font-weight: 500; text-transform: uppercase; letter-spacing: .5px; }
        .net-words-val { color: #dde8f8; font-size: 12.5px; font-weight: 500; font-style: italic; margin-top: 5px; }

    
        .slip-footer {
            background: #f7f9fc;
            border-top: 1px solid #e0e8f4;
            padding: 13px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }
        .slip-footer p     { color: #8a96ad; font-size: 10.5px; }
        .slip-footer .stamp { font-size: 10.5px; color: #b0bac8; font-style: italic; white-space: nowrap; }

        /* ===================================================
           TABLET  600px - 859px
           =================================================== */
        @media screen and (min-width: 600px) and (max-width: 859px) {
            body { padding: 20px 12px 40px; }
            .slip { border-radius: 8px; }
            .action-bar { top: 10px; right: 12px; gap: 8px; }
            .action-bar button { padding: 8px 16px; font-size: 12px; }

            .header-table td { padding: 16px 18px; }
            .hd-logo img { height: 40px; }
            .hd-title .company-name { font-size: 16px; }
            .period-badge .p-value { font-size: 13px; }

            .info-table td { padding: 7px 10px 7px 14px; }
            .info-table .col-lbl, .info-table .col-lbl2 { font-size: 11px; white-space: normal; }
            .info-table .col-lbl2 { padding-left: 16px; }
            .info-table .col-val  { padding-right: 16px; }

            .ed-table thead tr th { padding: 8px 10px; font-size: 10px; }
            .ed-table tbody tr td { padding: 8px 10px; font-size: 11.5px; }
            .ed-table tfoot tr td { padding: 9px 10px; font-size: 11.5px; }
            .td-ded-name { padding-left: 12px; }
            .tf-ded-lbl  { padding-left: 12px; }

            .net-table td { padding: 18px 22px; }
            .net-amt { font-size: 26px; }
        }

        /* ===================================================
           MOBILE  up to 599px
           =================================================== */
        @media screen and (max-width: 599px) {
            body { padding: 0 0 72px; background: #eef1f8; }

            /* Sticky bottom action bar */
            .action-bar {
                position: fixed;
                bottom: 0; top: auto; left: 0; right: 0;
                flex-direction: row;
                padding: 10px 12px;
                background: #fff;
                border-top: 1.5px solid #d4dcea;
                border-radius: 0;
                box-shadow: 0 -3px 12px rgba(0,0,0,.1);
                gap: 8px;
            }
            .action-bar button { flex: 1; padding: 11px 8px; font-size: 12px; border-radius: 7px; box-shadow: none; }

            .slip { border-radius: 0; border-left: none; border-right: none; }

            /* Header: stack centered */
            .header-table, .header-table tbody, .header-table tr { display: block; }
            .header-table td { display: block; width: 100%; text-align: center; }
            .hd-logo  { padding: 18px 16px 6px; }
            .hd-logo img { margin: 0 auto; height: 38px; }
            .hd-title  { padding: 2px 16px 6px; }
            .hd-title .company-name { font-size: 15px; }
            .hd-title .payslip-label { font-size: 11px; }
            .hd-period { padding: 4px 16px 18px; text-align: center; }
            .hd-period .period-badge { display: inline-block; padding: 7px 20px; }
            .period-badge .p-value { font-size: 14px; }

            /* Section head */
            .sec-head td { padding: 7px 14px; font-size: 9.5px; letter-spacing: .7px; }

            /* Employee info: 4-col wraps to 2-col pairs */
            .info-table, .info-table tbody { display: block; }
            .info-table tr { display: flex; flex-wrap: wrap; border-bottom: 1px solid #edf1f7; }
            .info-table tr:last-child { border-bottom: none; }
            .info-table td { display: inline-block; padding: 6px 10px; border-bottom: none; }
            .info-table .col-lbl  { width: 42%; white-space: normal; border-right: none; padding-left: 12px; }
            .info-table .col-val  { width: 58%; padding-right: 10px; border-right: none; }
            .info-table .col-lbl2 { width: 42%; padding-left: 10px; }
            .info-table .col-val2 { width: 58%; }

            /* E&D: reflow — earning pair on top, deduction pair below within each row */
            .ed-table, .ed-table tbody, .ed-table tfoot { display: block; }
            .ed-table thead { display: none; }
            .ed-table tbody tr { display: flex; flex-wrap: wrap; border-bottom: 2px solid #e8edf7; }
            .ed-table tbody tr:last-child { border-bottom: none; }

            .td-earn-name {
                order: 1; width: 65%;
                padding: 9px 6px 5px 12px;
                background: #f4f7fd; border-right: none; border-bottom: none;
                font-size: 11.5px;
            }
            .td-earn-name::before {
                content: "EARNING";
                display: block; font-size: 9px; font-weight: 700;
                color: #1e3a5f; letter-spacing: .7px; margin-bottom: 3px;
            }
            .td-earn-amt {
                order: 2; width: 35%;
                padding: 9px 12px 5px 4px;
                background: #f4f7fd; border-right: none; border-bottom: none;
                text-align: right;
            }
            .td-earn-amt::before {
                content: "AMOUNT";
                display: block; font-size: 9px; font-weight: 700;
                color: #1e3a5f; letter-spacing: .7px; margin-bottom: 3px; text-align: right;
            }
            .td-ded-name {
                order: 3; width: 65%;
                padding: 5px 6px 9px 12px;
                border-right: none; border-bottom: none; font-size: 11.5px;
            }
            .td-ded-name::before {
                content: "DEDUCTION";
                display: block; font-size: 9px; font-weight: 700;
                color: #c0392b; letter-spacing: .7px; margin-bottom: 3px;
            }
            .td-ded-amt {
                order: 4; width: 35%;
                padding: 5px 12px 9px 4px;
                border-bottom: none; text-align: right;
            }
            .td-ded-amt::before {
                content: "AMOUNT";
                display: block; font-size: 9px; font-weight: 700;
                color: #c0392b; letter-spacing: .7px; margin-bottom: 3px; text-align: right;
            }
            /* Hide empty deduction cells (rows where no deduction exists) */
            .td-ded-name.td-empty,
            .td-ded-name.td-empty ~ .td-ded-amt { display: none !important; }

            /* Tfoot totals */
            .ed-table tfoot tr { display: flex; flex-wrap: wrap; border-top: 2px solid #c8d4e4; }
            .ed-table tfoot td { display: inline-block; padding: 10px 12px; font-size: 12px; border-top: none; }
            .tf-earn-lbl { order: 1; width: 60%; }
            .tf-earn-amt { order: 2; width: 40%; text-align: right; border-right: none; }
            .tf-ded-lbl  { order: 3; width: 60%; padding-left: 12px; }
            .tf-ded-amt  { order: 4; width: 40%; text-align: right; }

            /* Net Pay: stack vertically */
            .net-table, .net-table tbody, .net-table tr { display: block; }
            .net-table td { display: block; width: 100%; padding: 16px 20px; text-align: center; }
            .net-amt { font-size: 26px; }
            .net-right-cell { padding-top: 8px !important; border-top: 1px solid rgba(255,255,255,.15); }

            /* Footer */
            .slip-footer { flex-direction: column; align-items: center; text-align: center; padding: 12px 16px; gap: 4px; }
            .slip-footer .stamp { white-space: normal; }
        }

        /* Print — restore table layout overridden by mobile flex */
        @media print {
            body { background: #fff; padding: 0; }
            .action-bar { display: none; }
            .slip { box-shadow: none; border-radius: 0; border: none; max-width: 100%; }
            .ed-table thead { display: table-header-group !important; }
            .ed-table, .ed-table tbody, .ed-table tfoot,
            .info-table, .info-table tbody,
            .net-table, .net-table tbody, .net-table tr { display: table !important; }
            .info-table tr, .ed-table tbody tr, .ed-table tfoot tr { display: table-row !important; }
            .info-table td, .ed-table tbody td, .ed-table tfoot td,
            .net-table td { display: table-cell !important; }
            .td-earn-name::before, .td-earn-amt::before,
            .td-ded-name::before, .td-ded-amt::before { display: none !important; }
        }
    </style>
</head>
<body>

    <div class="action-bar">
        <button class="btn-close" onclick="window.close()">&#10005;&nbsp; Close</button>
        <button class="btn-print" onclick="window.print()">&#128424;&nbsp; Print / Save PDF</button>
    </div>

    <div class="slip">

        <div class="slip-header">
            <table class="header-table">
                <tr>
                    <td class="hd-logo">
                        <img src="https://zonixtec.com/zonixtec_logo_W.png" alt="<?= htmlspecialchars($companyName) ?> Logo">
                    </td>
                    
                    <td class="hd-period">
                        <div class="period-badge">
                            <div class="p-label">Salary Period</div>
                            <div class="p-value"><?= htmlspecialchars($monthName) ?></div>
                        </div>
                    </td>
                </tr>
            </table>
        </div>
        <table class="sec-head"><tr><td>Employee Information</td></tr></table>
        <table class="info-table">
            <tr>
                <td class="col-lbl">Employee Name</td>
                <td class="col-val"><?= htmlspecialchars($employeeName) ?></td>
                <td class="col-lbl2">Annual CTC</td>
                <td class="col-val2">&#8377;<?= $annualCTCFmt ?></td>
            </tr>
            <tr>
                <td class="col-lbl">Employee ID</td>
                <td class="col-val"><?= htmlspecialchars($employeeId) ?></td>
                <td class="col-lbl2">Per Day Salary</td>
                <td class="col-val2">&#8377;<?= $perDaySalary ?></td>
            </tr>
            <tr>
                <td class="col-lbl">Designation</td>
                <td class="col-val"><?= htmlspecialchars($designation) ?></td>
                <td class="col-lbl2">Total Working Days</td>
                <td class="col-val2"><?= $workingDays ?></td>
            </tr>
            <tr>
                <td class="col-lbl">Department</td>
                <td class="col-val"><?= htmlspecialchars($department) ?></td>
                <td class="col-lbl2">LOP Days</td>
                <td class="col-val2"><?= $lopDaysFmt ?></td>
            </tr>
            <tr>
                <td class="col-lbl">Date of Joining</td>
                <td class="col-val"><?= htmlspecialchars($dateOfJoining) ?></td>
                <td class="col-lbl2">Paid Days</td>
                <td class="col-val2"><?= $paidDaysFmt ?></td>
            </tr>
            <tr>
                <td class="col-lbl">UAN</td>
                <td class="col-val"><?= htmlspecialchars($uan) ?></td>
                <td class="col-lbl2">Bank Name</td>
                <td class="col-val2"><?= htmlspecialchars($bankName) ?></td>
            </tr>
            <tr>
                <td class="col-lbl"></td>
                <td class="col-val"></td>
                <td class="col-lbl2">Bank A/c No.</td>
                <td class="col-val2"><?= htmlspecialchars($bankAccount) ?></td>
            </tr>
        </table>


        <table class="sec-head"><tr><td>Earnings &amp; Deductions</td></tr></table>
        <table class="ed-table">
            <thead>
                <tr>
                    <th class="th-earn">Earnings</th>
                    <th class="th-earn-amt">Amount (&#8377;)</th>
                    <th class="th-ded">Deductions</th>
                    <th class="th-ded-amt">Amount (&#8377;)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class="td-earn-name">Basic Salary <span class="row-pct">(50%)</span></td>
                    <td class="td-earn-amt"><?= $basicSalary ?></td>
                    <td class="td-ded-name">Employee PF <span class="row-pct">(6% of Basic)</span></td>
                    <td class="td-ded-amt"><?= $pfDeduction ?></td>
                </tr>
                <tr>
                    <td class="td-earn-name">House Rent Allowance <span class="row-pct">(25%)</span></td>
                    <td class="td-earn-amt"><?= $hra ?></td>
                    <td class="td-ded-name">Employer PF <span class="row-pct">(Employer Contribution)</span></td>
                    <td class="td-ded-amt muted"><?= $employerPFAmt ?></td>
                </tr>
                <tr>
                    <td class="td-earn-name">Telephonic Allowance <span class="row-pct">(0.90%)</span></td>
                    <td class="td-earn-amt"><?= $telephonicAllowance ?></td>
                    <td class="td-ded-name">Professional Tax</td>
                    <td class="td-ded-amt"><?= $professionalTax ?></td>
                </tr>
                <tr>
                    <td class="td-earn-name">Medical Allowance <span class="row-pct">(3.75%)</span></td>
                    <td class="td-earn-amt"><?= $medicalAllowance ?></td>
                    <td class="td-ded-name"><?= htmlspecialchars($lopLabelDetail) ?></td>
                    <td class="td-ded-amt"><?= $leaveDeduction ?></td>
                </tr>
                <tr>
                    <td class="td-earn-name">Conveyance Allowance <span class="row-pct">(4.80%)</span></td>
                    <td class="td-earn-amt"><?= $conveyanceAllowance ?></td>
                    <td class="td-ded-name td-empty"></td>
                    <td class="td-ded-amt"></td>
                </tr>
                <tr>
                    <td class="td-earn-name">Special Allowance <span class="row-pct">(9.55%)</span></td>
                    <td class="td-earn-amt"><?= $specialAllowance ?></td>
                    <td class="td-ded-name td-empty"></td>
                    <td class="td-ded-amt"></td>
                </tr>
            </tbody>
            <tfoot>
                <tr>
                    <td class="tf-earn-lbl">Gross Salary</td>
                    <td class="tf-earn-amt"><?= $grossSalary ?></td>
                    <td class="tf-ded-lbl">Total Deductions</td>
                    <td class="tf-ded-amt"><?= $totalDeduction ?></td>
                </tr>
            </tfoot>
        </table>

        <table class="net-table">
            <tr>
                <td class="net-left-cell">
                    <div class="net-lbl">Net Payable Salary</div>
                    <div class="net-amt">&#8377;<?= $netSalary ?></div>
                </td>
                <td class="net-right-cell">
                    <div class="net-words-lbl">Amount in Words</div>
                    <div class="net-words-val"><?= htmlspecialchars($netSalaryWords) ?> Rupees Only</div>
                </td>
            </tr>
        </table>

    
        <div class="slip-footer">
            <p>This is a system-generated payslip and does not require a signature. For queries, contact HR.</p>
            <span class="stamp">Confidential &mdash; <?= htmlspecialchars($companyName) ?></span>
        </div>

    </div>

</body>
</html>
