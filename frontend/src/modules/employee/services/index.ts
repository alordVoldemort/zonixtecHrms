// Employee module – service barrel
export { attendanceService } from './attendanceService';
export type {
  MonthlyAttendanceApiData,
  AttendanceOverview,
  EmployeeAttendance,
  EmployeeMonthlyAttendance,
} from './attendanceService';

export { dashboardService } from './dashboardService';
export { documentService } from './documentService';
export { helpService } from './helpService';
export { leaveService } from './leaveService';
export { payrollService } from './payrollService';
export {
  profileService,
  getProfilePhotoUrl,
  uploadProfilePhoto,
  getUserPhoto,
  getManagers,
} from './profileService';
export { taskService } from './taskService';
export { employeeService } from './employeeService';
export {
  aiAssistantService,
} from './aiAssistantService';
export type { EmployeeReport, Issue, BotConversation, ProductivityInsight } from './aiAssistantService';
