import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { dashboardService } from '../../../services';
import { leaveService, taskService } from '../../../services';
import PunchSection from '../../../components/dashboard/PunchSection';
import { 
  Users,
  Clock,
  Calendar,
  CheckSquare,
  TrendingUp,
  AlertTriangle,
  Building2,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Target,
  BarChart3,
  Bell
} from 'lucide-react';

interface DepartmentStats {
  total_employees: number;
  present_today: number;
  on_leave: number;
  absent: number;
  pending_leaves: number;
  pending_tasks: number;
  teams_count: number;
  attendance_rate: number;
  critical_items: number;
}

interface TeamOverview {
  id: number;
  name: string;
  lead: string;
  members: number;
  present: number;
  pending_leaves: number;
}

interface PendingItem {
  id: number;
  title: string;
  type: 'leave' | 'task' | 'report';
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  count?: number;
}

export const ManagerDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DepartmentStats | null>(null);
  const [teams, setTeams] = useState<TeamOverview[]>([]);
  const [pendingItems, setPendingItems] = useState<PendingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      // Fetch dashboard stats
      const dashboardRes = await dashboardService.getManagerDashboardStats();
      
      if (dashboardRes.success && dashboardRes.data) {
        const { stats: apiStats, teams: apiTeams } = dashboardRes.data;
        
        setStats({
          total_employees: apiStats.total_employees,
          present_today: apiStats.present_today,
          on_leave: apiStats.on_leave,
          absent: apiStats.absent,
          pending_leaves: apiStats.pending_leaves,
          pending_tasks: apiStats.pending_tasks,
          teams_count: apiStats.teams_count,
          attendance_rate: apiStats.attendance_rate,
          critical_items: apiStats.pending_leaves > 5 ? apiStats.pending_leaves : 0
        });
        
        setTeams(apiTeams);
      }
      
      // Fetch pending items
      const [pendingLeavesRes, tasksRes] = await Promise.all([
        leaveService.getPendingApprovals(),
        taskService.getTaskStats()
      ]);
      
      const pendingItemsList: PendingItem[] = [];
      
      // Pending leaves
      const pendingLeavesCount = Array.isArray(pendingLeavesRes.data) 
        ? pendingLeavesRes.data.length 
        : (pendingLeavesRes.data as any)?.total || 0;
      
      if (pendingLeavesCount > 0) {
        pendingItemsList.push({
          id: 1,
          title: 'Leave Requests Pending',
          type: 'leave',
          priority: pendingLeavesCount > 5 ? 'high' : 'medium',
          dueDate: new Date().toISOString().split('T')[0],
          count: pendingLeavesCount
        });
      }
      
      // Pending tasks
      const taskStats = tasksRes.data || {};
      const pendingTasksCount = (taskStats as any).pending || (taskStats as any).in_progress || 0;
      
      if (pendingTasksCount > 0) {
        pendingItemsList.push({
          id: 2,
          title: 'Task Assignments',
          type: 'task',
          priority: 'medium',
          dueDate: new Date().toISOString().split('T')[0],
          count: pendingTasksCount
        });
      }
      
      setPendingItems(pendingItemsList);
      
    } catch (error) {
      // Set empty defaults
      setStats({
        total_employees: 0,
        present_today: 0,
        on_leave: 0,
        absent: 0,
        pending_leaves: 0,
        pending_tasks: 0,
        teams_count: 0,
        attendance_rate: 0,
        critical_items: 0
      });
      setTeams([]);
      setPendingItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !stats) {
    return (
      <DashboardLayout role="manager" title="Manager Dashboard">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-violet-500 animate-spin" />
            <p className="text-gray-500">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch(priority) {
      case 'high': return <AlertTriangle className="w-3 h-3 text-red-600" />;
      case 'medium': return <AlertCircle className="w-3 h-3 text-yellow-600" />;
      case 'low': return <CheckCircle2 className="w-3 h-3 text-green-600" />;
      default: return null;
    }
  };

  return (
    <DashboardLayout role="manager" title="Manager Dashboard">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-700 to-indigo-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Welcome back, {user?.name || (user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : user?.email?.split('@')[0]) || 'Manager'} !</h1>
                <p className="mt-1 text-violet-100">Here's your department overview for today.</p>
              </div>
              <div className="hidden md:flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2">
                {(stats?.pending_leaves || 0) > 0 ? (
                  <>
                    <div className="w-3 h-3 rounded-full bg-amber-400 animate-pulse"></div>
                    <span className="text-sm font-medium">{stats?.pending_leaves} Pending Approvals</span>
                  </>
                ) : (
                  <>
                    <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></div>
                    <span className="text-sm font-medium">All Caught Up!</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Punch Section */}
        <PunchSection />

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Employees</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.total_employees || 0}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                  <Building2 className="w-4 h-4" />
                  <span>{stats?.teams_count || 0} teams</span>
                </div>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Present Today</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.present_today || 0}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-green-600">
                  <TrendingUp className="w-4 h-4" />
                  <span>{stats?.attendance_rate}% attendance</span>
                </div>
              </div>
              <div className="p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                <Clock className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Pending Leaves</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.pending_leaves || 0}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-amber-600">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Awaiting approval</span>
                </div>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                <Calendar className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Active Tasks</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">{stats?.pending_tasks || 0}</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-purple-600">
                  <Target className="w-4 h-4" />
                  <span>Team assignments</span>
                </div>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl group-hover:bg-purple-100 transition-colors">
                <CheckSquare className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions & Pending Items */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Team Overview & Actions */}
          <div className="lg:col-span-2 space-y-5">
            {/* Team Overview */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-5 w-5 text-violet-600" />
                  <h2 className="text-lg font-bold text-gray-900">Team Overview</h2>
                </div>
                <Link to="/manager/department-teams" className="text-sm text-violet-600 hover:text-violet-700 font-medium flex items-center gap-1">
                  View All <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Team</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Lead</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Members</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Present</th>
                      <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Pending Leaves</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {teams.map((team) => (
                      <tr key={team.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">{team.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{team.lead}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-blue-100 text-blue-700 text-sm font-bold">
                            {team.members}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-green-100 text-green-700 text-sm font-bold">
                            {team.present}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          {team.pending_leaves > 0 ? (
                            <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-amber-100 text-amber-700 text-sm font-bold">
                              {team.pending_leaves}
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-gray-100 text-gray-700 text-sm font-bold">
                              0
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Today's Status */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-violet-600" />
                Today's Status
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
                  <p className="text-xs text-green-600 font-semibold uppercase mb-1">Present</p>
                  <p className="text-3xl font-bold text-green-700">{stats?.present_today}</p>
                  <p className="text-xs text-green-600 mt-1">On time arrivals</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg border border-yellow-200">
                  <p className="text-xs text-yellow-600 font-semibold uppercase mb-1">On Leave</p>
                  <p className="text-3xl font-bold text-yellow-700">{stats?.on_leave}</p>
                  <p className="text-xs text-yellow-600 mt-1">Approved leaves</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-red-50 to-red-100 rounded-lg border border-red-200">
                  <p className="text-xs text-red-600 font-semibold uppercase mb-1">Absent</p>
                  <p className="text-3xl font-bold text-red-700">{stats?.absent}</p>
                  <p className="text-xs text-red-600 mt-1">Without notice</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                  <p className="text-xs text-blue-600 font-semibold uppercase mb-1">Critical</p>
                  <p className="text-3xl font-bold text-blue-700">{stats?.critical_items}</p>
                  <p className="text-xs text-blue-600 mt-1">Awaiting action</p>
                </div>
              </div>
            </div>
          </div>

          {/* Pending Items */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-3 bg-gradient-to-r from-violet-50 to-purple-50">
              <Bell className="h-5 w-5 text-violet-600" />
              <h2 className="text-lg font-bold text-gray-900">Pending Items</h2>
            </div>
            <div className="p-4 space-y-3">
              {pendingItems.map((item) => (
                <Link
                  key={item.id}
                  to={
                    item.type === 'leave' ? '/manager/approvals' :
                    item.type === 'task' ? '/manager/department-tasks' :
                    '/manager/reports'
                  }
                  className={`block p-4 rounded-lg border ${getPriorityColor(item.priority)} hover:shadow-md transition-all`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getPriorityBadge(item.priority)}
                      <span className="text-sm font-bold">{item.title}</span>
                    </div>
                    <span className="text-xs font-bold bg-white/60 px-2 py-1 rounded">
                      {item.count}
                    </span>
                  </div>
                  <p className="text-xs opacity-75">Due: {item.dueDate}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ManagerDashboard;
