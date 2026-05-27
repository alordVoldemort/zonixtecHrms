/**
 * Employee module – types re-export
 * Pulls the employee-relevant types from the global types barrel.
 * Add employee-specific type extensions here.
 */
export type {
  UserRole,
  User,
  Attendance,
  AttendanceStatus,
  PunchState,
  LeaveBalance,
  LeaveRequest,
  LeaveType,
  Task,
  TaskStatus,
  Document,
  Payslip,
  HelpTicket,
  TicketReply,
  TicketCategory,
  Notification,
  ApiResponse,
  PaginatedResponse,
} from '../../../types';
