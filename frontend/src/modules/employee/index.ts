/**
 * Employee Module
 *
 * Self-contained feature module for the Employee role.
 *
 * Structure:
 *   pages/      – Route-level page components
 *   components/ – UI building blocks (attendance, dashboard, documents,
 *                 help, leave, payslip, profile, tasks)
 *   hooks/      – React hooks encapsulating business logic
 *   services/   – API service layer
 *   types/      – Employee-scoped type re-exports
 */

// ── Pages ────────────────────────────────────────────────────────────────────
export {
  EmployeeDashboard,
  AttendancePage,
  LeavePage,
  LeaveCalendarPage,
  TasksPage,
  PayslipPage,
  DocumentsPage,
  ProfilePage,
  HelpPage,
  MyProgressPage,
} from './pages';

// ── Hooks ────────────────────────────────────────────────────────────────────
export * from './hooks';

// ── Services ─────────────────────────────────────────────────────────────────
export * from './services';

// ── Types ────────────────────────────────────────────────────────────────────
export type * from './types';
