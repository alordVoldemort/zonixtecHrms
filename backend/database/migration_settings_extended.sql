-- Migration: Extended settings
-- Adds all settings rows required by the System Settings UI.
-- Uses INSERT IGNORE so it is safe to run multiple times.

INSERT IGNORE INTO settings (category, `key`, value, type, description) VALUES
-- General
('general', 'company_email',   'hr@zonixtec.com',         'string',  'Company contact email'),
('general', 'company_phone',   '+91 98765 43210',          'string',  'Company phone number'),
('general', 'company_website', 'https://zonixtec.com',     'string',  'Company website URL'),
('general', 'company_address', '',                         'string',  'Company physical address'),
('general', 'timezone',        'Asia/Kolkata',             'string',  'Default timezone'),

-- Attendance
('attendance', 'punch_start_time',       '09:40:00', 'string',  'Earliest allowed punch-in time'),
('attendance', 'punch_window_end',       '18:30:00', 'string',  'Punch-in window close / auto punch-out time'),
('attendance', 'late_half_day_trigger',  '3',        'number',  'Every Nth late mark becomes half-day status'),
('attendance', 'late_half_day_penalty',  '5',        'number',  'Late marks per month triggering half-day leave deduction'),
('attendance', 'late_full_day_penalty',  '6',        'number',  'Late marks per month triggering full-day leave deduction'),
('attendance', 'weekend_days',           '["Saturday","Sunday"]', 'json', 'Days considered as non-working weekends'),

-- Leave
('leave', 'allow_half_day',       '1',   'boolean', 'Allow employees to apply for half-day leave'),
('leave', 'carry_forward_casual', '0',   'number',  'Max casual leave days to carry to next year'),
('leave', 'carry_forward_sick',   '999', 'number',  'Max sick leave days to carry forward (999 = unlimited)'),

-- Payroll
('payroll', 'payment_day',            '25',  'number',  'Day of month for salary credit'),
('payroll', 'professional_tax',       '200', 'number',  'Monthly professional tax in INR'),
('payroll', 'enable_tax_calculation', '1',   'boolean', 'Auto-calculate income tax based on salary slabs'),

-- Notifications
('notifications', 'email_enabled',   '1',  'boolean', 'Send transactional notifications via email'),
('notifications', 'push_enabled',    '1',  'boolean', 'Browser push notifications'),
('notifications', 'punch_reminder',  '15', 'number',  'Minutes before office time to send punch reminder'),

-- Security
('security', 'min_password_length',  '8',    'number',  'Minimum password length'),
('security', 'password_expiry_days', '90',   'number',  'Days until password expires (0 = never)'),
('security', 'max_login_attempts',   '5',    'number',  'Max failed login attempts before account lockout'),
('security', 'session_timeout',      '1440', 'number',  'Session timeout in minutes (1440 = 24 h, 0 = never)'),
('security', 'two_factor_auth',      '1',    'boolean', 'Require email OTP for all logins'),
('security', 'device_verification',  '1',    'boolean', 'Verify new/unrecognised devices on first login');
