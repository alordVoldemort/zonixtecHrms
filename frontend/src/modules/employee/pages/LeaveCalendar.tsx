import { DashboardLayout } from '../../../components/layout';
import { LeaveCalendarView } from '../components/dashboard/LeaveCalendarView';
import { useAuthStore } from '../../../store';
import type { UserRole } from '../../../types';

const EmployeeLeaveCalendarPage = () => {
  const { user } = useAuthStore();
  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
      <div className="flex flex-col gap-6">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Leave Calendar</h1>
            <p className="mt-0.5 text-sm text-slate-500">View your approved and pending leave requests</p>
          </div>
        </div>

        <LeaveCalendarView role="employee" showTeamLeaves={false} />
      </div>
    </DashboardLayout>
  );
};

export default EmployeeLeaveCalendarPage;
