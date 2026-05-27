// User Roles
export type UserRole = 'intern' | 'employee' | 'team_lead' | 'manager' | 'hr_executive' | 'hr_admin' | 'super_admin' | 'vp';

// User Interface
export interface User {
  id: number;
  employeeId: string;
  email: string;
  name: string;
  first_name?: string;
  last_name?: string;
  role: UserRole;
  department: string;
  designation: string;
  profilePhoto?: string;
  /** Backend sends snake_case — keep both for compatibility */
  profile_photo?: string;
  phone?: string;
  reportingManagerId?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Authentication
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface OTPVerification {
  temp_token: string;
  otp: string;
  fingerprint?: string;
}

export interface DeviceInfo {
  deviceId: string;
  deviceType: string;
  browser: string;
  os: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  token: string | null;
  deviceVerified: boolean;
}

// Attendance Types
export type AttendanceStatus = 'present' | 'half_day' | 'absent' | 'wfh' | 'holiday' | 'leave';

export interface Attendance {
  id: number;
  employeeId: number;
  date: string;
  punchIn?: string;
  punchOut?: string;
  workingHours?: number;
  status: AttendanceStatus;
  remarks?: string;
  isLate?: boolean;
  leaveType?: string;   // 'casual' | 'sick' | 'earned' | 'unpaid'
  synthetic?: boolean;  // true = auto-filled absent/leave (no actual punch)
  isLateApproved: boolean;
  isWfhApproved: boolean;
  isHolidayWork: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PunchState {
  canPunch: boolean;
  punchType: 'punch_in' | 'punch_out' | 'disabled' | 'holiday';
  message: string;
  serverTime: string;
  holidayName?: string;
  holidayType?: string;
}

// Leave Types
export type LeaveType = 'casual' | 'sick' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface LeaveBalanceItem {
  total: number;
  used: number;
  available: number | string;
  pending: number;
}

export interface LeaveBalance {
  balance: {
    casual: LeaveBalanceItem;
    sick: LeaveBalanceItem;
    unpaid: LeaveBalanceItem;
  };
  year: number;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeName?: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  days?: number;
  isHalfDay: boolean;
  halfDayType?: 'first_half' | 'second_half';
  reason: string;
  reasonCategory?: string;
  document?: string;
  status: LeaveStatus;
  approvedBy?: number;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
}

// Task Types
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';

export interface Task {
  id: number;
  projectId?: number;
  title: string;
  description: string;
  assignedTo: number;
  assignedBy?: number;
  createdBy?: number;
  priority: TaskPriority;
  status: TaskStatus;
  startDate?: string;
  dueDate: string;
  completedAt?: string;
  startedAt?: string;
  estimatedHours?: number;
  actualHours?: number;
  timeSpentMinutes?: number;
  parentTaskId?: number;
  remarks?: string;
  createdAt: string;
  updatedAt?: string;
  // Additional fields from backend
  creatorFirstName?: string;
  creatorLastName?: string;
  assignedFirstName?: string;
  assignedLastName?: string;
  projectName?: string;
}

export interface TaskTimeLog {
  id: number;
  taskId: number;
  userId: number;
  startTime: string;
  endTime?: string;
  durationMinutes: number;
  description?: string;
  isBillable: boolean;
  userName?: string;
  createdAt: string;
}

export interface TaskActivity {
  id: number;
  taskId: number;
  userId: number;
  action: 'created' | 'updated' | 'status_changed' | 'assigned' | 'commented' | 'time_logged' | 'completed';
  oldValue?: string;
  newValue?: string;
  description?: string;
  userName?: string;
  createdAt: string;
}

// Project Types
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
export type ProjectPriority = 'low' | 'medium' | 'high' | 'critical';
export type ProjectMemberRole = 'owner' | 'manager' | 'lead' | 'member' | 'viewer';

export interface Project {
  id: number;
  name: string;
  description?: string;
  code: string;
  departmentId?: number;
  departmentName?: string;
  createdBy: number;
  createdByName?: string;
  projectManagerId?: number;
  managerName?: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  startDate: string;
  endDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  progressPercentage?: number;
  teamCount?: number;
  totalTasks?: number;
  completedTasks?: number;
  team?: ProjectMember[];
  taskStats?: ProjectTaskStats;
  recentTasks?: Task[];
  milestones?: ProjectMilestone[];
  createdAt: string;
  updatedAt?: string;
}

export interface ProjectMember {
  id: number;
  projectId: number;
  userId: number;
  role: ProjectMemberRole;
  name?: string;
  employeeId?: string;
  designation?: string;
  profilePhoto?: string;
  joinedAt: string;
  isActive: boolean;
}

export interface ProjectMilestone {
  id: number;
  projectId: number;
  name: string;
  description?: string;
  dueDate: string;
  completedAt?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  createdAt: string;
}

export interface ProjectTaskStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  totalTimeSpent?: number;
  totalEstimatedHours?: number;
}

// Employee Progress Types
export interface EmployeeProgress {
  userId: number;
  employeeId: string;
  name: string;
  designation?: string;
  profilePhoto?: string;
  departmentName?: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  totalTimeMinutes: number;
  estimatedMinutes: number;
  completionRate: number;
  onTimeRate?: number;
  avgCompletionHours?: number;
  projectsCount?: number;
  performanceScore?: number;
}

export interface EmployeeProgressDetail extends EmployeeProgress {
  taskStats: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    totalTimeMinutes: number;
    totalEstimatedHours: number;
  };
  projects: Array<{
    id: number;
    name: string;
    code: string;
    status: ProjectStatus;
    memberRole: ProjectMemberRole;
    myTasks: number;
    myCompleted: number;
  }>;
  recentCompleted: Array<{
    id: number;
    title: string;
    priority: TaskPriority;
    completedAt: string;
    timeSpentMinutes: number;
    projectName?: string;
  }>;
  dailyTimeLogs: Array<{
    logDate: string;
    totalMinutes: number;
    logCount: number;
  }>;
}

export interface ActiveTimer {
  id: number;
  taskId: number;
  taskTitle: string;
  startTime: string;
  elapsedMinutes: number;
}

// Payslip Types
export interface PayslipEarnings {
  basicSalary: number;
  hra: number;
  allowances: number;
  bonus: number;
  totalEarnings: number;
}

export interface PayslipDeductions {
  lateDeduction: number;
  lwpDeduction: number;
  pfEsi: number;
  otherDeductions: number;
  totalDeductions: number;
}

export interface Payslip {
  id: number;
  employeeId: number;
  month: number;
  year: number;
  earnings: PayslipEarnings;
  deductions: PayslipDeductions;
  grossSalary: number;
  netPay: number;
  workingDays: number;
  presentDays: number;
  halfDays: number;
  leaveDays: number;
  lwpDays: number;
  generatedAt: string;
}

// Document Types
export type DocumentCategory = 'company' | 'personal' | 'policy';

export type DocumentType = 
  | 'offer_letter' 
  | 'appointment_letter' 
  | 'increment_letter'
  | 'experience_letter' 
  | 'relieving_letter' 
  | 'salary_slip'
  | 'tax_document' 
  | 'id_proof' 
  | 'address_proof'
  | 'education_certificate'
  | 'aadhaar_card'
  | 'pan_card'
  | '10th_marksheet'
  | '12th_marksheet'
  | 'degree_marksheet'
  | 'semester_marksheet'
  | 'photograph'
  | 'signature'
  | 'uan_card'
  | 'other';

export interface Document {
  id: number;
  employeeId?: number;
  name: string;
  type: DocumentType;
  filePath: string;
  fileSize?: number;
  mimeType?: string;
  uploadedBy: number;
  uploadedByName?: string;
  uploadedByRole?: string;
  uploadedAt: string;
  isPolicy?: number;
  isRead?: number;
  readAt?: string;
}

// Help Ticket Types
export type TicketCategory = 'attendance' | 'leave' | 'salary' | 'task' | 'profile' | 'it' | 'other';
export type TicketStatus = 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
export type TicketPriority = 'normal' | 'high';

export interface HelpTicket {
  id: number;
  employeeId: number;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  description: string;
  attachment?: string;
  status: TicketStatus;
  assignedTo?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TicketReply {
  id: number;
  ticketId: number;
  userId: number;
  message: string;
  createdAt: string;
}

// Notification Types
export interface Notification {
  id: number;
  userId: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

// Approval Types
export type ApprovalType = 'leave' | 'late' | 'wfh';

export interface ApprovalRequest {
  id: number;
  type: ApprovalType;
  requestId: number;
  employeeId: number;
  employeeName: string;
  details: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

// Holiday Types
export interface Holiday {
  id: number;
  date: string;
  name: string;
  type: 'national' | 'regional' | 'company';
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];  // Backend returns 'items' not 'data'
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_more: boolean;
  };
}
