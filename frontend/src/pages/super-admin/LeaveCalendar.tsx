import { DashboardLayout } from '../../components/layout';
import { LeaveCalendarView } from '../../components/dashboard/LeaveCalendarView';

const SuperAdminLeaveCalendarPage = () => {
  return (
    <DashboardLayout role="super_admin" title="Leave Calendar">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-amber-700 to-orange-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Leave Calendar</h1>
            <p className="mt-1 text-amber-100">View all employee leave requests across organization</p>
          </div>
        </div>

        <LeaveCalendarView role="super_admin" showTeamLeaves={true} />
      </div>
    </DashboardLayout>
  );
};

export default SuperAdminLeaveCalendarPage;
