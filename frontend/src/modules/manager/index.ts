/**
 * Manager Module
 *
 * Self-contained feature module for the Manager role.
 *
 * Structure:
 *   pages/  – Route-level page components
 *   types/  – Manager-scoped type re-exports
 */

// ── Pages ────────────────────────────────────────────────────────────────────
export {
  ManagerDashboard,
  ManagerAttendancePage,
  ManagerLeave,
  ManagerLeaveCalendarPage,
  ManagerTasksPage,
  TaskManagementPage,
  ManagerPayslipPage,
  ManagerDocumentsPage,
  ManagerProfilePage,
  ManagerHelpPage,
  DepartmentAttendance,
  DepartmentLeaves,
  DepartmentTeams,
  DepartmentReports,
  AIMonitoring,
  ProjectManagement,
  EmployeeProgressPage,
} from './pages';
