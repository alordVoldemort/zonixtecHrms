import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { useDashboard } from '../hooks/useDashboard';
import PunchSection from '../components/dashboard/PunchSection';
import { TaskList, AttendanceSummaryCards, LeaveBalanceCard } from '../components/dashboard';
import { CheckSquare, Clock, Zap, CheckCircle2, Monitor } from 'lucide-react';
import type { UserRole } from '../../../types';
import { detectBrowser } from '../../../utils/deviceUtils';

const TASK_STAT_CARDS = [
  {
    key:     'pending'    as const,
    label:   'Pending',
    sub:     'Tasks waiting to be started',
    Icon:    CheckSquare,
    card:    'from-yellow-100 via-yellow-50 to-white border-yellow-200',
    heading: 'text-yellow-700',
    body:    'text-yellow-900',
    icon:    'text-yellow-400',
  },
  {
    key:     'inProgress' as const,
    label:   'In Progress',
    sub:     'Tasks currently being worked on',
    Icon:    Zap,
    card:    'from-blue-100 via-blue-50 to-white border-blue-200',
    heading: 'text-blue-700',
    body:    'text-blue-900',
    icon:    'text-blue-400',
  },
  {
    key:     'completed'  as const,
    label:   'Completed',
    sub:     'Tasks you have finished',
    Icon:    CheckCircle2,
    card:    'from-green-100 via-green-50 to-white border-green-200',
    heading: 'text-green-700',
    body:    'text-green-900',
    icon:    'text-green-400',
  },
  {
    key:     'overdue'    as const,
    label:   'Overdue',
    sub:     'Tasks past their due date',
    Icon:    Clock,
    card:    'from-red-100 via-red-50 to-white border-red-200',
    heading: 'text-red-700',
    body:    'text-red-900',
    icon:    'text-red-400',
  },
] as const;

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const {
    tasks,
    taskStats,
    leaveBalance,
    attendanceSummary,
    lastLogin,
    tasksLoading,
    leaveLoading,
    tasksError,
    attendanceError,
    leaveError,
  } = useDashboard();

  const displayName =
    user?.first_name || user?.last_name
      ? `${user?.first_name ?? ''} ${user?.last_name ?? ''}`.trim()
      : user?.email ?? '';

  const browser = useMemo(() => detectBrowser(), []);

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
      <div className="flex flex-col gap-6">

        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <h1 className="text-2xl font-bold">Welcome back, {displayName}!</h1>
            <p className="mt-1 text-blue-100">
              Track your productivity, attendance, and leave requests
            </p>
          </div>
        </div>

        {/* Punch Section */}
        <PunchSection />

        {/* Task Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {TASK_STAT_CARDS.map(({ key, label, sub, Icon, card, heading, body, icon }) => (
            <div
              key={key}
              className={`relative rounded-2xl bg-gradient-to-br ${card} p-6 shadow group hover:shadow-lg transition-all border flex flex-col items-center justify-center text-center`}
            >
              <div className="absolute top-2 right-2 opacity-20 group-hover:opacity-30 transition">
                <Icon className={`w-16 h-16 ${icon}`} />
              </div>
              <div className="relative z-10 flex flex-col items-center">
                <span className={`text-xs font-semibold uppercase tracking-wider mb-1 ${heading}`}>
                  {label}
                </span>
                <span className={`text-4xl font-extrabold drop-shadow ${heading}`}>
                  {tasksLoading ? '—' : taskStats[key]}
                </span>
                <span className={`mt-2 text-sm ${body}`}>{sub}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left Column */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <TaskList
              tasks={tasks}
              isLoading={tasksLoading}
              error={tasksError}
              onViewAll={() => navigate('/employee/tasks')}
            />
            <AttendanceSummaryCards summary={attendanceSummary} />
            {attendanceError && (
              <p className="text-sm text-red-500 text-center">{attendanceError}</p>
            )}
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-6">
            {leaveLoading ? null : leaveError ? (
              <p className="text-sm text-red-500 text-center">{leaveError}</p>
            ) : leaveBalance ? (
              <LeaveBalanceCard
                leaveBalance={leaveBalance}
                onViewAll={() => navigate('/employee/leave')}
              />
            ) : null}

            {/* Quick Actions */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="space-y-2">
                <button
                  onClick={() => navigate('/employee/attendance')}
                  className="w-full px-4 py-3 text-left bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors text-sm font-medium text-blue-700"
                >
                  ↓ Check Attendance
                </button>
                <button
                  onClick={() => navigate('/employee/leave')}
                  className="w-full px-4 py-3 text-left bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors text-sm font-medium text-purple-700"
                >
                  ↓ Request Leave
                </button>
                <button
                  onClick={() => navigate('/employee/profile')}
                  className="w-full px-4 py-3 text-left bg-green-50 hover:bg-green-100 rounded-lg transition-colors text-sm font-medium text-green-700"
                >
                  ↓ View Profile
                </button>
              </div>
            </div>

            {/* Device Info Footer */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-50 rounded-xl border border-gray-200 shadow-sm p-4 text-xs text-gray-600 space-y-2">
              {lastLogin && (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <span>Last Login: {new Date(lastLogin).toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-purple-500" />
                <span>Browser: {browser}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EmployeeDashboard;
