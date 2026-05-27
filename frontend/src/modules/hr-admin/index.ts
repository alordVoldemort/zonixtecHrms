/**
 * HR-Admin Module
 *
 * Self-contained feature module for the HR-Admin role.
 *
 * Structure:
 *   pages/    – Route-level page components
 *   services/ – API service layer
 *   types/    – HR-Admin scoped type re-exports
 */

// ── Pages ────────────────────────────────────────────────────────────────────
export {
  HRDashboard,
  EmployeeManagement,
  PayrollManagement,
  HolidayManagement,
  SupportTickets,
  HRReports,
  HRAttendance,
  HRMyAttendance,
  HRLeaveManagement,
  HRDocuments,
  HRProfile,
  HRLeaveCalendarPage,
  HRHelp,
  HRAttendanceRequests,
  HRAnnouncementManagement,
  HREmployeeInfoPage,
  InternPayslip,
} from './pages';

// ── Services ─────────────────────────────────────────────────────────────────
export * from './services';

// ── Types ────────────────────────────────────────────────────────────────────
export type * from './types';
