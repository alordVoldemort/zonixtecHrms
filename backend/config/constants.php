<?php
/**
 * Application Constants
 *
 * All time-related calculations use IST (Asia/Kolkata)
 */

    // JWT Configuration
    define('JWT_SECRET', 'your-super-secret-jwt-key-change-in-production');
    define('JWT_EXPIRY', 86400); // 24 hours in seconds
    define('OTP_EXPIRY', 600); // 10 minutes in seconds (increased from 5 minutes)

    // SMTP Email Configuration — Hostinger SMTP
    define('SMTP_HOST',       'smtp.hostinger.com'); // Hostinger SMTP server
    define('SMTP_PORT',       465);                  // 465 = SSL | 587 = TLS/STARTTLS
    define('SMTP_USERNAME',   'hr@zonixtec.com');    // SMTP login (must match From address)
    define('SMTP_PASSWORD',   'Anjali@4542');         // hr@zonixtec.com password
    define('SMTP_FROM_EMAIL', 'hr@zonixtec.com');    // From address (must match Username)
    define('SMTP_FROM_NAME',  'Zonixtec HR');        // Sender display name

    // IMAP Configuration (for Email Center — multiple monitored accounts)
    // Requires PHP imap extension.
    define('IMAP_FLAGS', '/imap/ssl/novalidate-cert');
    define('IMAP_ACCOUNTS', [
        'somesh' => [
            'label'    => 'Somesh Business',
            'email'    => 'somesh@business.zonixtec.com',
            'host'     => 'imap.hostinger.com',
            'port'     => 993,
            'username' => 'somesh@business.zonixtec.com',
            'password' => 'Zonixtec@052025',
        ],
    ]);

    // Frontend URL (for password reset links etc.)
    define('FRONTEND_URL', 'https://team.zonixtec.com');

    // Company Info
    define('COMPANY_NAME', 'Zonixtec');

    // Punch Rules (IST)
    define('PUNCH_START_TIME',      '09:40:00'); // 9:40 AM  — earliest allowed punch-in
    define('PUNCH_FULL_DAY_CUTOFF', '10:15:00'); // 10:15 AM — punch after this = late mark
    define('PUNCH_HALF_DAY_CUTOFF', '11:30:00'); // 11:30 AM — punch after this = half day
    define('PUNCH_WINDOW_END_TIME', '18:30:00'); // 6:30 PM  — punch-in window closes (same as auto-punch-out)
    define('AUTO_PUNCH_OUT_TIME',   '18:30:00'); // 6:30 PM IST — auto punch-out if employee forgets
    define('CRON_SECRET', 'zonixtec_cron_2026'); // Change this to a strong random secret
    define('MIN_WORKING_HOURS', 8);

    // Late Mark Penalty Rules
    // Any punch-in after PUNCH_FULL_DAY_CUTOFF (10:15) counts as 1 late mark.
    // Every LATE_HALF_DAY_TRIGGER-th late mark in a month → that day's status = half_day.
    // Reaching LATE_HALF_DAY_PENALTY_MARKS late marks in a month → 1 half day leave deducted.
    // Reaching LATE_FULL_DAY_PENALTY_MARKS late marks in a month → 1 full day leave deducted.
    define('LATE_HALF_DAY_TRIGGER',       3); // every 3rd late mark → half_day status
    define('LATE_HALF_DAY_PENALTY_MARKS', 5); // 5 late marks / month → 1 half day leave penalty
    define('LATE_FULL_DAY_PENALTY_MARKS', 6); // 6 late marks / month → 1 full day leave penalty

    // Leave Entitlements (Monthly)
    // Temporary geofence bypass — set to NULL or remove to re-enable geofence.
    // Format: 'YYYY-MM-DD'. Punch-in geofence is skipped on this date only.
    define('BYPASS_GEOFENCE_UNTIL', '2026-05-22');

    // Leave Entitlements
    // Casual Leave: 1 per YEAR, NO carry forward
    // Sick Leave:   1 per month (12/year), carries forward to next year
    define('LEAVE_ENTITLEMENTS', [
        'casual' => 1,  // 1 per year, no carry forward
        'sick' => 1,    // 1 per month, carries forward
    ]);

    // Max Carry Forward (unused leaves carried to next year)
    define('MAX_CARRY_FORWARD', [
        'casual' => 0,    // Casual: NO carry forward
        'sick' => 999,    // Sick: unlimited carry forward
    ]);

    // ── Payroll Configuration ─────────────────────────────────────────────
    // Standard working days used for per-day salary calculation
    define('PAYROLL_WORKING_DAYS', 24);

    // Monthly CTC breakdown (proportions must sum to gross %)
    define('SALARY_COMPONENTS', [
        'basic'      => 0.5000,
        'hra'        => 0.2500,
        'telephonic' => 0.0090,
        'medical'    => 0.0375,
        'conveyance' => 0.0480,
        'special'    => 0.0955,
    ]);

    // PF contribution rate (employee side = employer side)
    define('PF_RATE', 0.12); // 12% of basic salary

    // Professional tax (annual, divided equally across 12 months)
    define('PROFESSIONAL_TAX_ANNUAL', 2500);

    // Payslip statuses
    define('PAYSLIP_STATUS_GENERATED', 'generated');
    define('PAYSLIP_STATUS_PAID',      'paid');
    define('PAYSLIP_STATUS_DRAFT',     'draft');

    // Attendance status strings
    define('ATT_PRESENT',  'present');
    define('ATT_ABSENT',   'absent');
    define('ATT_HALF_DAY', 'half_day');
    define('ATT_WFH',      'wfh');
    define('ATT_ON_LEAVE', 'on_leave');
    define('ATT_LEAVE',    'leave');

    // Leave type strings
    define('LEAVE_CASUAL', 'casual');
    define('LEAVE_SICK',   'sick');
    define('LEAVE_UNPAID', 'unpaid');

    // IST cutoff hour after which the day is considered "closed" for attendance
    define('ATTENDANCE_DAY_CLOSE_TIME', '18:00:00');

    // User Roles
    define('ROLE_EMPLOYEE', 'employee');
    define('ROLE_TEAM_LEAD', 'team_lead');
    define('ROLE_MANAGER', 'manager');
    define('ROLE_HR_ADMIN', 'hr_admin');
    define('ROLE_HR_EXECUTIVE', 'hr_executive');
    define('ROLE_VP', 'vp');
    define('ROLE_SUPER_ADMIN', 'super_admin');

    // Role Hierarchy (higher number = more authority)
    define('ROLE_HIERARCHY', [
        'intern'       => 0,
        'employee'     => 1,
        'team_lead'    => 2,
        'manager'      => 3,
        'hr_executive' => 4,
        'hr_admin'     => 5,
        'vp'           => 6,
        'super_admin'  => 7,
    ]);

    // Device Policy
    define('MULTI_DEVICE_ROLES', ['team_lead', 'manager', 'hr_executive', 'hr_admin', 'vp', 'super_admin']);

    // Document Types
    define('DOCUMENT_TYPES', [
        'offer_letter',
        'appointment_letter',
        'increment_letter',
        'experience_letter',
        'relieving_letter',
        'salary_slip',
        'tax_document',
        'id_proof',
        'address_proof',
        'education_certificate',
        'aadhaar_card',
        'pan_card',
        '10th_marksheet',
        '12th_marksheet',
        'degree_marksheet',
        'semester_marksheet',
        'photograph',
        'signature',
        'uan_card',
        'other'
    ]);

    // Ticket Priority
    define('TICKET_PRIORITIES', ['low', 'medium', 'high', 'urgent']);

    // Ticket Status
    define('TICKET_STATUSES', ['open', 'in_progress', 'resolved', 'closed']);

    // Leave Status
    define('LEAVE_STATUSES', ['pending', 'approved', 'rejected', 'cancelled']);

    // Task Status
    define('TASK_STATUSES', ['pending', 'in_progress', 'completed', 'overdue']);

    // Task Priority
    define('TASK_PRIORITIES', ['low', 'medium', 'high', 'urgent']);

    // Attendance Status
    define('ATTENDANCE_STATUSES', ['present', 'absent', 'half_day', 'on_leave', 'holiday', 'weekend']);

    // Upload Paths
    define('UPLOAD_PATH', __DIR__ . '/../uploads/');
    define('DOCUMENT_UPLOAD_PATH', UPLOAD_PATH . 'documents/');
    define('PROFILE_UPLOAD_PATH', UPLOAD_PATH . 'profiles/');
    define('ANNOUNCEMENT_UPLOAD_PATH', UPLOAD_PATH . 'announcements/');

    // Pagination
    define('DEFAULT_PAGE_SIZE', 20);
    define('MAX_PAGE_SIZE', 100);

    // ── Rate Limiting ──────────────────────────────────────────────────────────
    // General API throttle (all routes, per IP)
    define('RATE_LIMIT_API',         200);  // max requests
    define('RATE_LIMIT_API_WINDOW',   60);  // per 60 seconds

    // Brute-force: login & OTP verification (per IP)
    define('BRUTE_LOGIN_MAX',         10);  // max attempts
    define('BRUTE_LOGIN_WINDOW',     900);  // 15-minute window
    define('BRUTE_LOGIN_LOCKOUT',   1800);  // 30-minute lockout on breach

    // Brute-force: forgot-password (per IP)
    define('BRUTE_FORGOT_MAX',         5);
    define('BRUTE_FORGOT_WINDOW',    900);  // 15-minute window
    define('BRUTE_FORGOT_LOCKOUT',  3600);  // 60-minute lockout on breach

    // Brute-force: OTP resend (per IP)
    define('BRUTE_RESEND_MAX',         3);
    define('BRUTE_RESEND_WINDOW',    300);  // 5-minute window
    define('BRUTE_RESEND_LOCKOUT',  1800);  // 30-minute lockout on breach
