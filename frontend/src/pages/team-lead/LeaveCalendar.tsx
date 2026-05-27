import { DashboardLayout } from '../../components/layout';
import { LeaveCalendarView } from '../../components/dashboard/LeaveCalendarView';

const TeamLeadLeaveCalendarPage = () => {
  return (
    <DashboardLayout role="team_lead" title="Leave Calendar">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Leave Calendar</h1>
            <p className="mt-1 text-indigo-100">View your approved and pending leave requests</p>
          </div>
        </div>

        <LeaveCalendarView role="team_lead" showTeamLeaves={false} />
      </div>
    </DashboardLayout>
  );
};

export default TeamLeadLeaveCalendarPage;
