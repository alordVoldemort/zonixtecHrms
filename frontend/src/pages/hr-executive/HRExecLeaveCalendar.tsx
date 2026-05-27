import { DashboardLayout } from '../../components/layout';
import { LeaveCalendarView } from '../../components/dashboard/LeaveCalendarView';

const HRExecLeaveCalendar = () => {
  return (
    <DashboardLayout role="hr_executive" title="Leave Calendar">
      <div className="flex flex-col gap-6">
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-700 to-indigo-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <h1 className="text-2xl font-bold">Leave Calendar</h1>
            <p className="mt-1 text-purple-100">View all employee leave requests and holidays</p>
          </div>
        </div>

        <LeaveCalendarView role="hr_executive" showTeamLeaves={true} />
      </div>
    </DashboardLayout>
  );
};

export default HRExecLeaveCalendar;
