// API Configuration
// Full API path: https://team.zonixtec.com/backend/api/auth/login
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://team.zonixtec.com/backend/api';

// Time Constants (IST)
export const PUNCH_RULES = {
  FULL_DAY_CUTOFF: '10:15',
  HALF_DAY_CUTOFF: '11:30',
  TIMEZONE: 'Asia/Kolkata',
} as const;

// Leave Entitlements
// Casual Leave: 1 per Month — no carry forward
// Sick Leave:   1 per month = up to 12 per year — carries forward
export const LEAVE_ENTITLEMENTS = {
  CASUAL_LEAVE: 1,   // 1 per Month, no carry forward
  SICK_LEAVE: 12,    // 1 per month, carries forward
} as const;

// File Upload Limits
export const FILE_LIMITS = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'application/pdf'],
} as const;

// Role Hierarchy
export const ROLE_HIERARCHY = {
  super_admin: 7,
  vp: 6,
  hr_admin: 5,
  hr_executive: 4,
  manager: 3,
  team_lead: 2,
  employee: 1,
} as const;

// Role Labels
export const ROLE_LABELS = {
  intern: 'Intern',
  employee: 'Employee',
  team_lead: 'Team Lead',
  manager: 'Manager',
  hr_executive: 'HR Executive',
  hr_admin: 'HR Admin',
  vp: 'Vice President',
  super_admin: 'Super Admin',
} as const;

// Attendance Status Colors
export const ATTENDANCE_COLORS = {
  present:    '#22c55e',
  half_day:   '#eab308',
  wfh:        '#3b82f6',
  holiday:    '#a855f7',
  absent:     '#ef4444',
  leave:      '#f97316',
  paid_leave: '#0d9488', // teal — earned/paid leave approved by HR
} as const;

// Human-readable leave type labels
export const LEAVE_TYPE_LABELS: Record<string, string> = {
  casual:  'Casual Leave',
  sick:    'Sick Leave',
  earned:  'Paid Leave',
  unpaid:  'Unpaid Leave',
};

// Task Priority Colors
export const PRIORITY_COLORS = {
  low: '#22c55e',
  medium: '#eab308',
  high: '#ef4444',
  urgent: '#dc2626',
} as const;

// Ticket Status Colors
export const TICKET_STATUS_COLORS = {
  open: '#3b82f6',
  in_progress: '#eab308',
  waiting: '#f97316',
  resolved: '#22c55e',
  closed: '#6b7280',
} as const;

// Navigation Items per Role
export const NAVIGATION_CONFIG = {
  intern: [
    { name: 'Dashboard', path: '/employee/dashboard', icon: 'LayoutDashboard' },
    { name: 'Attendance', path: '/employee/attendance', icon: 'Clock' },
    { name: 'Leave', path: '/employee/leave', icon: 'Calendar' },
    { name: 'Leave Calendar', path: '/employee/leave-calendar', icon: 'CalendarDays' },
    { name: 'Tasks', path: '/employee/tasks', icon: 'CheckSquare' },
    { name: 'My Progress', path: '/employee/tasks/my-progress', icon: 'TrendingUp' },
    { name: 'Documents', path: '/employee/documents', icon: 'FileText' },
    { name: 'Attendance Requests', path: '/employee/attendance-requests', icon: 'ClipboardEdit' },
    { name: 'Announcements', path: '/employee/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/employee/chat', icon: 'MessageSquare' },
    { name: 'My Profile', path: '/employee/profile', icon: 'User' },
    { name: 'Help / Support', path: '/employee/help', icon: 'HelpCircle' },
  ],
  employee: [
    { name: 'Dashboard', path: '/employee/dashboard', icon: 'LayoutDashboard' },
    { name: 'Attendance', path: '/employee/attendance', icon: 'Clock' },
    { name: 'Leave', path: '/employee/leave', icon: 'Calendar' },
    { name: 'Leave Calendar', path: '/employee/leave-calendar', icon: 'CalendarDays' },
    { name: 'Tasks', path: '/employee/tasks', icon: 'CheckSquare' },
    { name: 'My Progress', path: '/employee/tasks/my-progress', icon: 'TrendingUp' },
    { name: 'Pay Slip', path: '/employee/payslip', icon: 'RupeeIcon' },
    { name: 'Documents', path: '/employee/documents', icon: 'FileText' },
    { name: 'Attendance Requests', path: '/employee/attendance-requests', icon: 'ClipboardEdit' },
    { name: 'Announcements', path: '/employee/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/employee/chat', icon: 'MessageSquare' },
    { name: 'My Profile', path: '/employee/profile', icon: 'User' },
    { name: 'Help / Support', path: '/employee/help', icon: 'HelpCircle' },
  ],
  team_lead: [
    { name: 'Dashboard', path: '/team-lead/dashboard', icon: 'LayoutDashboard' },
    { name: 'My Attendance', path: '/team-lead/attendance', icon: 'Clock' },
    { name: 'My Leave', path: '/team-lead/leave', icon: 'Calendar' },
    { name: 'Leave Calendar', path: '/team-lead/leave-calendar', icon: 'CalendarDays' },
    { name: 'My Tasks', path: '/team-lead/tasks', icon: 'CheckSquare' },
    { name: 'Team Tasks', path: '/team-lead/team-tasks', icon: 'Users' },
    { name: 'Team Attendance', path: '/team-lead/team-attendance', icon: 'ClipboardList' },
    { name: 'Approvals', path: '/team-lead/approvals', icon: 'CheckCircle' },
    { name: 'Pay Slip', path: '/team-lead/payslip', icon: 'RupeeIcon' },
    { name: 'Documents', path: '/team-lead/documents', icon: 'FileText' },
    { name: 'Attendance Requests', path: '/team-lead/attendance-requests', icon: 'ClipboardEdit' },
    { name: 'Announcements', path: '/team-lead/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/team-lead/chat', icon: 'MessageSquare' },
    { name: 'My Profile', path: '/team-lead/profile', icon: 'User' },
    { name: 'Help / Support', path: '/team-lead/help', icon: 'HelpCircle' },
  ],
  manager: [
    { name: 'Dashboard', path: '/manager/dashboard', icon: 'LayoutDashboard' },
    { name: 'My Attendance', path: '/manager/ManagerAttendancePage', icon: 'Clock' },
    { name: 'My Leave', path: '/manager/ManagerLeave', icon: 'Calendar' },
    { name: 'Leave Calendar', path: '/manager/leave-calendar', icon: 'CalendarDays' },
    { name: 'Task Management', path: '/manager/task-management', icon: 'CheckSquare' },
    { name: 'Employee Progress', path: '/manager/employee-progress', icon: 'TrendingUp' },
    { name: 'Department Attendance', path: '/manager/department-attendance', icon: 'ClipboardList' },
    { name: 'Approvals', path: '/manager/approvals', icon: 'CheckCircle' },
    { name: 'Reports', path: '/manager/reports', icon: 'BarChart' },
    { name: 'Project Management', path: '/manager/projects', icon: 'FolderKanban' },
    { name: 'AI Monitoring', path: '/manager/ai-monitoring', icon: 'Bot' },
    { name: 'Pay Slip', path: '/manager/payslip', icon: 'RupeeIcon' },
    { name: 'Documents', path: '/manager/documents', icon: 'FileText' },
    { name: 'Attendance Requests', path: '/manager/attendance-requests', icon: 'ClipboardEdit' },
    { name: 'Announcements', path: '/manager/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/manager/chat', icon: 'MessageSquare' },
    { name: 'My Profile', path: '/manager/profile', icon: 'User' },
    { name: 'Help / Support', path: '/manager/help', icon: 'HelpCircle' },
  ],
  hr_admin: [
    { name: 'Dashboard', path: '/hr/dashboard', icon: 'LayoutDashboard' },
    { name: 'Employee Management', path: '/hr/employees', icon: 'Users' },
    { name: 'Attendance Management', path: '/hr/attendance', icon: 'ClipboardList' },
    { name: 'My Attendance', path: '/hr/my-attendance', icon: 'Clock' },
    { name: 'Attendance Requests', path: '/hr/attendance-requests', icon: 'ClipboardCheck' },
    { name: 'Leave Management', path: '/hr/leave', icon: 'Calendar' },
    { name: 'Payroll & Payslips', path: '/hr/payroll', icon: 'RupeeIcon' },
    { name: 'Intern Payslips', path: '/hr/intern-payslip', icon: 'GraduationCap' },
    { name: 'Holidays', path: '/hr/holidays', icon: 'Gift' },
    { name: 'Documents & Policies', path: '/hr/documents', icon: 'FileText' },
    { name: 'Employee Information', path: '/hr/employee-info', icon: 'ClipboardList' },
    { name: 'Announcements', path: '/hr/announcements', icon: 'Megaphone' },
    { name: 'Announcement Management', path: '/hr/announcement-management', icon: 'Settings' },
    { name: 'Messages', path: '/hr/chat', icon: 'MessageSquare' },
    { name: 'Support & Help', path: '/hr/help', icon: 'HelpCircle' },
    { name: 'Reports', path: '/hr/reports', icon: 'BarChart' },
    { name: 'My Profile', path: '/hr/profile', icon: 'User' },
  ],
  hr_executive: [
    { name: 'Dashboard', path: '/hr-exec/dashboard', icon: 'LayoutDashboard' },
    { name: 'Recruitment', path: '/hr-exec/recruitment', icon: 'UserPlus' },
    { name: 'Employee Directory', path: '/hr-exec/employees', icon: 'Users' },
    { name: 'Attendance History', path: '/hr-exec/attendance', icon: 'ClipboardList' },
    { name: 'My Attendance', path: '/hr-exec/my-attendance', icon: 'ClipboardCheck' },
    { name: 'My Leave', path: '/hr-exec/my-leave', icon: 'Calendar' },
    { name: 'Leave Calendar', path: '/hr-exec/leave-calendar', icon: 'CalendarDays' },
    { name: 'Documents & Policies', path: '/hr-exec/documents', icon: 'FileText' },
    { name: 'Employee Information', path: '/hr-exec/employee-info', icon: 'ClipboardList' },
    { name: 'Announcements', path: '/hr-exec/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/hr-exec/chat', icon: 'MessageSquare' },
    { name: 'My Profile', path: '/hr-exec/profile', icon: 'User' },
  ],
  super_admin: [
    { name: 'Dashboard', path: '/admin/dashboard', icon: 'LayoutDashboard' },
    { name: 'User & Role Management', path: '/admin/users', icon: 'Users' },
    { name: 'Admin Management', path: '/admin/admins', icon: 'Shield' },
    { name: 'Employee Directory', path: '/admin/employees', icon: 'Contact' },
    { name: 'Attendance Overview', path: '/admin/attendance', icon: 'ClipboardList' },
    { name: 'Employee Progress', path: '/admin/employee-progress', icon: 'TrendingUp' },
    { name: 'Leave Management', path: '/admin/leave-management', icon: 'CalendarCheck' },
    { name: 'Leave Calendar', path: '/admin/leave-calendar', icon: 'CalendarDays' },
    { name: 'Reports & Analytics', path: '/admin/reports', icon: 'BarChart' },
    { name: 'Documents', path: '/admin/documents', icon: 'FileText' },
    { name: 'Announcements', path: '/admin/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/admin/chat', icon: 'MessageSquare' },
    { name: 'Support & Tickets', path: '/admin/help', icon: 'HelpCircle' },
    { name: 'Email Center', path: '/admin/email', icon: 'Mail' },
    { name: 'System Settings', path: '/admin/settings', icon: 'Settings' },
    { name: 'Audit Logs', path: '/admin/audit', icon: 'FileSearch' },
    { name: 'Device Management', path: '/admin/devices', icon: 'Smartphone' },
    { name: 'My Profile', path: '/admin/profile', icon: 'User' },
  ],
  vp: [
    { name: 'Dashboard', path: '/vp/dashboard', icon: 'LayoutDashboard' },
    { name: 'Employees', path: '/vp/employees', icon: 'Users' },
    { name: 'Attendance Overview', path: '/vp/attendance', icon: 'ClipboardList' },
    { name: 'Employee Progress', path: '/vp/progress', icon: 'TrendingUp' },
    { name: 'Leave Management', path: '/vp/leaves', icon: 'Calendar' },
    { name: 'Leave Calendar', path: '/vp/leave-calendar', icon: 'CalendarDays' },
    { name: 'My Leave', path: '/vp/my-leave', icon: 'Calendar' },
    { name: 'Reports', path: '/vp/reports', icon: 'BarChart' },
    { name: 'Documents', path: '/vp/documents', icon: 'FileText' },
    { name: 'Attendance Requests', path: '/vp/attendance-requests', icon: 'ClipboardEdit' },
    { name: 'Announcements', path: '/vp/announcements', icon: 'Megaphone' },
    { name: 'Messages', path: '/vp/chat', icon: 'MessageSquare' },
    { name: 'My Profile', path: '/vp/profile', icon: 'User' },
  ],
} as const;
