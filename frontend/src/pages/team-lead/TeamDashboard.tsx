import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { DashboardLayout } from '../../components/layout';
import PunchSection from '../../components/dashboard/PunchSection';
import { leaveService, taskService } from '../../services';
import api from '../../services/api';
import { getProfilePhotoUrl } from '../../services/profileService';
import { 
  Users, 
  CheckCircle2, 
  AlertCircle,
  TrendingUp,
  RefreshCw,
  UserCheck,
  Clock,
  Calendar,
  FileText,
  XCircle
} from 'lucide-react';

interface TeamMember {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  punch_in: string | null;
  punch_out: string | null;
  status: 'present' | 'absent' | 'half_day' | 'wfh' | 'on_leave' | null;
  working_hours: number | null;
}

interface TeamStats {
  total: number;
  present: number;
  absent: number;
  on_leave: number;
  half_day: number;
  wfh: number;
  not_punched: number;
}

interface QuickStats {
  pendingLeaves: number;
  tasksDueToday: number;
  completedTasks: number;
  attendanceRate: number;
}

export const TeamDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [stats, setStats] = useState<TeamStats>({
    total: 0,
    present: 0,
    absent: 0,
    on_leave: 0,
    half_day: 0,
    wfh: 0,
    not_punched: 0
  });
  const [quickStats, setQuickStats] = useState<QuickStats>({
    pendingLeaves: 0,
    tasksDueToday: 0,
    completedTasks: 0,
    attendanceRate: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch team attendance
      const attendanceRes = await api.get('/attendance/team', { params: { date: today } });
      
      if (attendanceRes.data?.success) {
        const teamData = attendanceRes.data.data?.team || [];
        const summary = attendanceRes.data.data?.summary || {};
        
        setTeamMembers(teamData);
        setStats({
          total: summary.total || teamData.length,
          present: summary.present || 0,
          absent: summary.absent || 0,
          on_leave: summary.on_leave || 0,
          half_day: summary.half_day || 0,
          wfh: summary.wfh || 0,
          not_punched: summary.not_punched || 0
        });

        // Calculate attendance rate
        const rate = summary.total > 0 
          ? Math.round(((summary.present + summary.half_day) / summary.total) * 100) 
          : 0;

        // Fetch pending leave requests
        let pendingLeaves = 0;
        try {
          const leavesRes = await leaveService.getPendingApprovals();
          pendingLeaves = Array.isArray(leavesRes.data) ? leavesRes.data.length : 0;
        } catch (e) {
          // Could not fetch pending leaves
        }

        // Fetch tasks stats
        let tasksDue = 0;
        let completedTasks = 0;
        try {
          const tasksRes = await taskService.getTaskStats();
          if (tasksRes.success && tasksRes.data) {
            tasksDue = (tasksRes.data.pending || 0) + (tasksRes.data.overdue || 0);
            completedTasks = tasksRes.data.completed || 0;
          }
        } catch (e) {
          // Could not fetch task stats
        }

        setQuickStats({
          pendingLeaves,
          tasksDueToday: tasksDue,
          completedTasks,
          attendanceRate: rate
        });
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load team data');
    } finally {
      setIsLoading(false);
    }
  };



  const getStatusBadge = (member: TeamMember) => {
    switch (member.status) {
      case 'present':
        return <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">Present</span>;
      case 'half_day':
        return <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-medium rounded-full">Half Day</span>;
      case 'on_leave':
        return <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">On Leave</span>;
      case 'wfh':
        return <span className="px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-full">WFH</span>;
      case 'absent':
        return <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">Absent</span>;
      default:
        return <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">Not Punched</span>;
    }
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
  };

  if (isLoading) {
    return (
      <DashboardLayout role="team_lead" title="Team Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-gray-500">Loading team data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="team_lead" title="Team Dashboard">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner with Refresh Button */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-800 p-4 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex flex-col items-start justify-center gap-2 sm:gap-0">
            <h1 className="text-xl sm:text-2xl font-bold break-words">
              Welcome back, {user?.first_name || ''} {user?.last_name || ''}{!user?.first_name && !user?.last_name ? user?.email || '' : ''}!
            </h1>
            <p className="mt-1 text-indigo-100 text-sm sm:text-base break-words">Here’s your team overview and quick actions</p>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Punch Section */}
        <PunchSection />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Total Team */}
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Team</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          {/* Present */}
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Present</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{stats.present}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                <UserCheck className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          {/* Half Day */}
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Half Day</p>
                <p className="text-3xl font-bold text-amber-600 mt-2">{stats.half_day}</p>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          {/* On Leave */}
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">On Leave</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">{stats.on_leave}</p>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl group-hover:bg-purple-100 transition-colors">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>

          {/* Not Punched */}
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors"></div>
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Not Punched</p>
                <p className="text-3xl font-bold text-red-600 mt-2">{stats.not_punched}</p>
              </div>
              <div className="p-3 bg-red-50 rounded-xl group-hover:bg-red-100 transition-colors">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

      {/* Team Attendance */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Today's Team Attendance</h2>
              <p className="text-sm text-gray-500 mt-1">Real-time attendance status of your team members</p>
            </div>
          </div>
        </div>

        {teamMembers.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No team members</h3>
            <p className="text-gray-500 mt-1">Your team data will appear here</p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Employee</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Punch In</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Punch Out</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Working Hours</th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {teamMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                          {(member as any).profile_photo ? (
                            <img src={getProfilePhotoUrl((member as any).profile_photo)!} className="w-full h-full object-cover" />
                          ) : (
                            <>{member.first_name[0]}{member.last_name[0]}</>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{member.first_name} {member.last_name}</p>
                          <p className="text-xs text-gray-500">{member.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                      <p className="text-sm text-gray-900 font-medium">{formatTime(member.punch_in)}</p>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                      <p className="text-sm text-gray-900">{formatTime(member.punch_out)}</p>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                      <p className="text-sm text-gray-700">
                        {member.working_hours ? `${member.working_hours.toFixed(1)} hrs` : '-'}
                      </p>
                    </td>
                    <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                      {getStatusBadge(member)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm p-6 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-yellow-50 group-hover:bg-yellow-100 transition-colors"></div>
          <div className="relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-yellow-100 rounded-lg">
                    <FileText className="w-6 h-6 text-yellow-600" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600">Pending Leave Approvals</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{quickStats.pendingLeaves}</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/team-lead/approvals')}
              className="w-full mt-4 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
            >
              Review Requests
            </button>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm p-6 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
          <div className="relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <CheckCircle2 className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600">Tasks Due Today</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{quickStats.tasksDueToday}</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/team-lead/team-tasks')}
              className="w-full mt-4 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
            >
              View Tasks
            </button>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm p-6 hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
          <div className="relative">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-3 bg-green-100 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600">Attendance Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{quickStats.attendanceRate}%</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/team-lead/team-attendance')}
              className="w-full mt-4 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm"
            >
              View Report
            </button>
          </div>
        </div>
      </div>
      </div>
    </DashboardLayout>
  );
};

export default TeamDashboard;
