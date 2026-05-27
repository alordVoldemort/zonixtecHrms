import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuthStore } from './store';
import './index.css';
import { Suspense, lazy, useEffect } from 'react';
import AIBotWidget from './components/AIAssistant/ChatWidget';
import { startHeartbeat, stopHeartbeat } from './services/presenceService';
import { warmUpAudio } from './utils/messageSound';

// Auth Pages
import { LoginPage, OTPVerifyPage, DeviceVerifyPage } from './pages/auth';

// Employee Pages
import {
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
} from './modules/employee';

// Team Lead Pages
import {
  TeamDashboard,
  LeaveApprovals as TeamLeaveApprovals,
  TaskManagement as TeamTaskManagement,
  TeamAttendance,
  AttendanceRegularization,
  TeamMembers,
  Attendance as TeamLeadAttendancePage,
  Leave as TeamLeadLeavePage,
  LeaveCalendar as TeamLeadLeaveCalendarPage,
  Tasks as TeamLeadTasksPage,
  Payslip as TeamLeadPayslipPage,
  Documents as TeamLeadDocumentsPage,
  Profile as TeamLeadProfilePage,
  Help as TeamLeadHelpPage,
} from './pages/team-lead';

// Manager Pages
import {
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
} from './modules/manager';

// HR Admin Pages
import {
  HRDashboard,
  EmployeeManagement,
  PayrollManagement,
  InternPayslip,
  HolidayManagement,
  SupportTickets,
  HRReports,
  HRAttendance,
  HRMyAttendance,
  HRLeaveManagement,
  HRDocuments,
  HRProfile,
  HRLeaveCalendarPage,
  HRAttendanceRequests,
  HRAnnouncementManagement,
  HREmployeeInfoPage,
} from './modules/hr-admin';

// Super Admin Pages
import {
  AdminDashboard,
  DepartmentManagement,
  SystemSettings,
  AuditLogs,
  UserRoles,
  SuperAdminLeaveCalendarPage,
  DeviceManagement,
  EmailCenter,
} from './pages/super-admin';

// VP Pages
import {
  VPDashboard,
  VPEmployees,
  VPAttendance,
  VPProgress,
  VPLeaveManagement,
  VPLeaveCalendar,
  VPReports,
  VPDocuments,
  VPMyLeave,
  VPAIMonitoring,
} from './pages/vp';

// HR Executive Pages
import {
  HRExecDashboard,
  Recruitment,
  EmployeeDirectory,
  HRExecAttendance,
  HRExecLeaveCalendar,
  HRExecDocuments,
} from './pages/hr-executive';

// Shared Pages
import ChatPage from './pages/shared/ChatPage';
import { AttendanceRequests } from './pages/shared/AttendanceRequests';
import AnnouncementsPage from './pages/shared/AnnouncementsPage';

// Lazy-loaded pages
const EmployeeProgressTaskPage = lazy(() => import('./modules/manager/pages/EmployeeProgress'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const getDefaultRoute = (isAuthenticated: boolean, user: any) => {
  if (!isAuthenticated || !user) return '/login';
  const role = user.role?.toLowerCase() || 'employee';
  const routes: Record<string, string> = {
    intern: '/employee/dashboard',
    employee: '/employee/dashboard',
    team_lead: '/team-lead/dashboard',
    manager: '/manager/dashboard',
    hr_executive: '/hr-exec/dashboard',
    hr_admin: '/hr/dashboard',
    vp: '/vp/dashboard',
    super_admin: '/admin/dashboard',
  };
  return routes[role] || '/employee/dashboard';
};

function App() {
  const { isAuthenticated, user } = useAuthStore();

  // Pre-warm the Web Audio context on first render so it is ready
  // (running, not suspended) when the first notification arrives.
  useEffect(() => {
    warmUpAudio();
  }, []);

  // Start / stop presence heartbeat based on auth state
  useEffect(() => {
    if (isAuthenticated) {
      startHeartbeat();
    } else {
      stopHeartbeat();
    }
    return () => stopHeartbeat();
  }, [isAuthenticated]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/verify-otp" element={<OTPVerifyPage />} />
            <Route path="/verify-device" element={<DeviceVerifyPage />} />

            {/* Employee Routes */}
            <Route element={<ProtectedRoute allowedRoles={['intern', 'employee', 'team_lead', 'manager', 'hr_admin']} />}>
              <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
              <Route path="/employee/attendance" element={<AttendancePage />} />
              <Route path="/employee/leave" element={<LeavePage />} />
              <Route path="/employee/leave-calendar" element={<LeaveCalendarPage />} />
              <Route path="/employee/tasks" element={<TasksPage />} />
              <Route path="/employee/tasks/my-progress" element={<MyProgressPage />} />
              <Route path="/employee/payslip" element={<PayslipPage />} />
              <Route path="/employee/documents" element={<DocumentsPage />} />
              <Route path="/employee/profile" element={<ProfilePage />} />
              <Route path="/employee/help" element={<HelpPage />} />
              <Route path="/employee/chat" element={<ChatPage role="employee" />} />
              <Route path="/employee/attendance-requests" element={<AttendanceRequests />} />
              <Route path="/employee/announcements" element={<AnnouncementsPage />} />
            </Route>

          {/* Team Lead Routes */}
          <Route element={<ProtectedRoute allowedRoles={['team_lead', 'manager', 'hr_admin', 'super_admin']} />}>
            <Route path="/team-lead/dashboard" element={<TeamDashboard />} />
            <Route path="/team-lead/attendance" element={<TeamLeadAttendancePage />} />
            <Route path="/team-lead/team-attendance" element={<TeamAttendance />} />
            <Route path="/team-lead/regularization" element={<AttendanceRegularization />} />
            <Route path="/team-lead/leave" element={<TeamLeadLeavePage />} />
            <Route path="/team-lead/leave-calendar" element={<TeamLeadLeaveCalendarPage />} />
            <Route path="/team-lead/leave-approvals" element={<TeamLeaveApprovals />} />
            <Route path="/team-lead/tasks" element={<TeamLeadTasksPage />} />
            <Route path="/team-lead/team-tasks" element={<TeamTaskManagement />} />
            <Route path="/team-lead/team-members" element={<TeamMembers />} />
            <Route path="/team-lead/payslip" element={<TeamLeadPayslipPage />} />
            <Route path="/team-lead/documents" element={<TeamLeadDocumentsPage />} />
            <Route path="/team-lead/profile" element={<TeamLeadProfilePage />} />
            <Route path="/team-lead/help" element={<TeamLeadHelpPage />} />
            <Route path="/team-lead/chat" element={<ChatPage role="team_lead" />} />
            <Route path="/team-lead/attendance-requests" element={<AttendanceRequests role="team_lead" />} />
            <Route path="/team-lead/announcements" element={<AnnouncementsPage />} />
          </Route>

          {/* Manager Routes */}
          <Route element={<ProtectedRoute allowedRoles={['manager', 'hr_admin', 'super_admin']} />}>
            <Route path="/manager/dashboard" element={<ManagerDashboard />} />
            <Route path="/manager/ManagerAttendancePage" element={<ManagerAttendancePage />} />
            <Route path="/manager/department-attendance" element={<DepartmentAttendance />} />
            <Route path="/manager/ManagerLeave" element={<ManagerLeave />} />
            <Route path="/manager/leave-calendar" element={<ManagerLeaveCalendarPage />} />
            <Route path="/manager/department-leaves" element={<DepartmentLeaves />} />
            <Route path="/manager/approvals" element={<DepartmentLeaves />} />
            <Route path="/manager/tasks" element={<ManagerTasksPage />} />
            <Route path="/manager/task-management" element={<TaskManagementPage />} />
            <Route path="/manager/employee-progress" element={<Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>}><EmployeeProgressTaskPage /></Suspense>} />
            <Route path="/manager/department-teams" element={<DepartmentTeams />} />
            <Route path="/manager/reports" element={<DepartmentReports />} />
            <Route path="/manager/ai-monitoring" element={<AIMonitoring />} />
            <Route path="/manager/projects" element={<ProjectManagement />} />
            <Route path="/manager/payslip" element={<ManagerPayslipPage />} />
            <Route path="/manager/documents" element={<ManagerDocumentsPage />} />
            <Route path="/manager/profile" element={<ManagerProfilePage />} />
            <Route path="/manager/help" element={<ManagerHelpPage />} />
            <Route path="/manager/chat" element={<ChatPage role="manager" />} />
            <Route path="/manager/attendance-requests" element={<AttendanceRequests role="manager" />} />
            <Route path="/manager/announcements" element={<AnnouncementsPage />} />
          </Route>

          {/* HR Executive Routes */}
          <Route element={<ProtectedRoute allowedRoles={['hr_executive', 'hr_admin', 'super_admin']} />}>
            <Route path="/hr-exec/dashboard" element={<HRExecDashboard />} />
            <Route path="/hr-exec/recruitment" element={<Recruitment />} />
            <Route path="/hr-exec/employees" element={<EmployeeDirectory />} />
            <Route path="/hr-exec/attendance" element={<HRExecAttendance />} />
            <Route path="/hr-exec/my-attendance" element={<AttendancePage />} />
            <Route path="/hr-exec/my-leave" element={<LeavePage />} />
            <Route path="/hr-exec/leave-calendar" element={<HRExecLeaveCalendar />} />
            <Route path="/hr-exec/profile" element={<ProfilePage />} />
            <Route path="/hr-exec/documents" element={<HRExecDocuments />} />
            <Route path="/hr-exec/employee-info" element={<HREmployeeInfoPage />} />
            <Route path="/hr-exec/chat" element={<ChatPage role="hr_executive" />} />
            <Route path="/hr-exec/announcements" element={<AnnouncementsPage />} />
          </Route>

          {/* HR Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['hr_admin', 'super_admin']} />}>
            <Route path="/hr/dashboard" element={<HRDashboard />} />
            <Route path="/hr/attendance" element={<HRAttendance />} />
            <Route path="/hr/my-attendance" element={<HRMyAttendance />} />
            <Route path="/hr/employees" element={<EmployeeManagement />} />
            <Route path="/hr/payroll" element={<PayrollManagement />} />
            <Route path="/hr/intern-payslip" element={<InternPayslip />} />
            <Route path="/hr/holidays" element={<HolidayManagement />} />
            <Route path="/hr/support" element={<SupportTickets />} />
            <Route path="/hr/reports" element={<HRReports />} />
            <Route path="/hr/leave" element={<HRLeaveManagement />} />
            <Route path="/hr/leave-calendar" element={<HRLeaveCalendarPage />} />
            <Route path="/hr/documents" element={<HRDocuments />} />
            <Route path="/hr/profile" element={<HRProfile />} />
            <Route path="/hr/help" element={<SupportTickets />} />
            <Route path="/hr/chat" element={<ChatPage role="hr_admin" />} />
            <Route path="/hr/attendance-requests" element={<HRAttendanceRequests />} />
            <Route path="/hr/announcements" element={<AnnouncementsPage />} />
            <Route path="/hr/announcement-management" element={<HRAnnouncementManagement />} />
            <Route path="/hr/employee-info" element={<HREmployeeInfoPage />} />
          </Route>

          {/* VP Routes */}
          <Route element={<ProtectedRoute allowedRoles={['vp', 'super_admin']} />}>
            <Route path="/vp/dashboard" element={<VPDashboard />} />
            <Route path="/vp/employees" element={<VPEmployees />} />
            <Route path="/vp/attendance" element={<VPAttendance />} />
            <Route path="/vp/progress" element={<VPProgress />} />
            <Route path="/vp/leaves" element={<VPLeaveManagement />} />
            <Route path="/vp/leave-calendar" element={<VPLeaveCalendar />} />
            <Route path="/vp/reports" element={<VPReports />} />
            <Route path="/vp/documents" element={<VPDocuments />} />
            <Route path="/vp/my-leave" element={<VPMyLeave />} />
            <Route path="/vp/ai-monitoring" element={<VPAIMonitoring />} />
            <Route path="/vp/profile" element={<ProfilePage />} />
            <Route path="/vp/chat" element={<ChatPage role="vp" />} />
            <Route path="/vp/attendance-requests" element={<AttendanceRequests role="vp" />} />
            <Route path="/vp/announcements" element={<AnnouncementsPage />} />
          </Route>

          {/* Super Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<UserRoles />} />
            <Route path="/admin/admins" element={<DepartmentManagement />} />
            <Route path="/admin/employees" element={<VPEmployees role="super_admin" />} />
            <Route path="/admin/attendance" element={<VPAttendance role="super_admin" />} />
            <Route path="/admin/employee-progress" element={<VPProgress role="super_admin" />} />
            <Route path="/admin/leave-management" element={<VPLeaveManagement role="super_admin" />} />
            <Route path="/admin/leave-calendar" element={<SuperAdminLeaveCalendarPage />} />
            <Route path="/admin/reports" element={<VPReports role="super_admin" />} />
            <Route path="/admin/documents" element={<VPDocuments role="super_admin" />} />
            <Route path="/admin/help" element={<SupportTickets role="super_admin" />} />
            <Route path="/admin/settings" element={<SystemSettings />} />
            <Route path="/admin/audit" element={<AuditLogs />} />
            <Route path="/admin/devices" element={<DeviceManagement />} />
            <Route path="/admin/email" element={<EmailCenter />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
            <Route path="/admin/chat" element={<ChatPage role="super_admin" />} />
            <Route path="/admin/announcements" element={<AnnouncementsPage />} />
            <Route path="/admin/announcement-management" element={<HRAnnouncementManagement />} />
          </Route>

          {/* Default Route */}
          <Route path="/" element={<Navigate to={getDefaultRoute(isAuthenticated, user)} replace />} />
          <Route path="*" element={<Navigate to={getDefaultRoute(isAuthenticated, user)} replace />} />
        </Routes>
        
        {/* AI Bot Widget - Shows on all pages when authenticated */}
        {isAuthenticated && <AIBotWidget />}
      </BrowserRouter>
    </QueryClientProvider>
  );
}
export default App;
