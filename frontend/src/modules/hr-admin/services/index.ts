// HR-Admin module – services barrel
export { announcementService, getAnnouncementImageUrl } from './announcementService';
export type { Announcement, AnnouncementComment, CreateAnnouncementData, UpdateAnnouncementData, AddCommentData } from './announcementService';

export { attendanceService } from './attendanceService';
export type { MonthlyAttendanceApiData, AttendanceOverview, EmployeeAttendance, EmployeeMonthlyAttendance } from './attendanceService';

export { documentService } from './documentService';
export { employeeService } from './employeeService';
export { helpService } from './helpService';
export { leaveService } from './leaveService';
export { payrollService } from './payrollService';
export { profileService, getProfilePhotoUrl, uploadProfilePhoto, getUserPhoto, getManagers } from './profileService';
export { recruitmentService } from './recruitmentService';
