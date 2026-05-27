import api from '../../../services/api';
import type { ApiResponse } from '../../../types';

interface RegularizationRequest { status: string }
interface EmployeeRecord {
  id: number;
  first_name?: string;
  last_name?: string;
  role?: string;
  designation?: string;
  reporting_to?: number;
  today_punch_in?: string | null;
}
interface LeaveRecord { user_id: number; status: string }

export interface HRDashboardStats {
  total_employees: number;
  active_employees: number;
  on_leave_today: number;
  present_today: number;
  absent_today: number;
  pending_leaves: number;
  pending_regularizations: number;
  open_tickets: number;
  departments: number;
  new_joiners_month: number;
  exits_month: number;
}

export interface DepartmentStats {
  name: string;
  count: number;
}

export interface RecentActivity {
  id: number;
  type: string;
  message: string;
  user: string;
  time: string;
  created_at: string;
}

export const dashboardService = {
  // Get HR Dashboard Stats - aggregates data from multiple endpoints
  getHRDashboardStats: async (): Promise<ApiResponse<HRDashboardStats>> => {
    try {
      // Fetch employee stats
      const employeeReport = await api.get('/reports/employees');
      const overview = employeeReport.data?.data?.overview || {};
      
      // Fetch attendance stats for today
      const attendanceStats = await api.get('/attendance/stats');
      const todayStats = attendanceStats.data?.data?.today || {};
      
      // Fetch pending leave requests
      const pendingLeaves = await api.get('/leave/pending');
      const pendingLeaveCount = pendingLeaves.data?.data?.length || pendingLeaves.data?.data?.total || 0;
      
      // Fetch regularization requests
      const regularizations = await api.get('/attendance/regularization-requests');
      const pendingRegCount = regularizations.data?.data?.filter?.((r: RegularizationRequest) => r.status === 'pending')?.length || 0;
      
      // Fetch tickets stats
      const ticketStats = await api.get('/tickets/stats');
      const openTickets = ticketStats.data?.data?.open || 0;
      
      // Fetch departments
      const departments = await api.get('/departments');
      const deptCount = departments.data?.data?.length || 0;
      
      const stats: HRDashboardStats = {
        total_employees: overview.total || 0,
        active_employees: overview.active || 0,
        on_leave_today: todayStats.on_leave || overview.on_leave || 0,
        present_today: todayStats.present || 0,
        absent_today: todayStats.absent || 0,
        pending_leaves: typeof pendingLeaveCount === 'number' ? pendingLeaveCount : 0,
        pending_regularizations: pendingRegCount,
        open_tickets: openTickets,
        departments: deptCount,
        new_joiners_month: employeeReport.data?.data?.recent_joins?.length || 0,
        exits_month: 0 // Not tracked in current API
      };
      
      return { success: true, data: stats };
    } catch {
      return { success: false, message: 'Failed to fetch dashboard stats', data: {} as HRDashboardStats };
    }
  },
  
  // Get departments with employee counts
  getDepartmentStats: async (): Promise<ApiResponse<DepartmentStats[]>> => {
    try {
      const response = await api.get('/reports/employees');
      const byDepartment = response.data?.data?.by_department || [];
      return { success: true, data: byDepartment };
    } catch (error) {
      return { success: false, message: 'Failed to fetch department stats', data: [] };
    }
  },
  
  // Get recent joins
  getRecentJoins: async (): Promise<ApiResponse<any[]>> => {
    try {
      const response = await api.get('/reports/employees');
      const recentJoins = response.data?.data?.recent_joins || [];
      return { success: true, data: recentJoins };
    } catch (error) {
      return { success: false, message: 'Failed to fetch recent joins', data: [] };
    }
  },
  
  // Get Manager Dashboard Stats
  getManagerDashboardStats: async (): Promise<ApiResponse<{
    stats: {
      total_employees: number;
      present_today: number;
      on_leave: number;
      absent: number;
      pending_leaves: number;
      pending_tasks: number;
      teams_count: number;
      attendance_rate: number;
    };
    teams: Array<{
      id: number;
      name: string;
      lead: string;
      members: number;
      present: number;
      pending_leaves: number;
    }>;
  }>> => {
    try {
      // Fetch department members
      const deptMembersRes = await api.get('/employees?per_page=100');
      // Handle both paginated and non-paginated responses
      let employees: EmployeeRecord[] = [];
      let totalEmployeesCount = 0;
      const empData = deptMembersRes.data?.data;
      
      if (Array.isArray(empData)) {
        employees = empData;
        totalEmployeesCount = empData.length;
      } else if (empData?.items && Array.isArray(empData.items)) {
        // Paginated response: { items: [...], pagination: { total: X, ... } }
        employees = empData.items;
        totalEmployeesCount = empData.pagination?.total || empData.items.length;
      } else if (empData?.data && Array.isArray(empData.data)) {
        // Alternative paginated response: { data: [...], total: X, ... }
        employees = empData.data;
        totalEmployeesCount = empData.total || empData.data.length;
      } else if (typeof empData === 'object' && empData !== null) {
        totalEmployeesCount = empData.pagination?.total || empData.total || 0;
        employees = [];
      }
      
      // Fetch pending leaves for department
      const pendingLeavesRes = await api.get('/leave/pending');
      const pendingLeavesData = pendingLeavesRes.data?.data;
      const pendingLeaves = Array.isArray(pendingLeavesData) ? pendingLeavesData : [];
      
      // Fetch tasks stats
      const tasksRes = await api.get('/tasks/stats');
      const taskStats = tasksRes.data?.data || {};
      
      // Fetch team members with today's attendance
      const teamRes = await api.get('/employees/team');
      const teamMembersData = teamRes.data?.data;
      const teamMembers = Array.isArray(teamMembersData) ? teamMembersData : [];
      
      // Total employees = exactly the team members the manager oversees (from /employees/team)
      // This excludes other managers, HR admins, VPs - only shows the manager's direct team
      const totalEmployees = teamMembers.length || totalEmployeesCount || employees.length;
      
      // Count present (those with today_punch_in)
      const presentToday = teamMembers.filter((m: EmployeeRecord) => m.today_punch_in).length;
      
      // Count pending leaves
      const pendingLeavesCount = Array.isArray(pendingLeaves) ? pendingLeaves.length : 0;
      
      // Get pending tasks count
      const pendingTasksCount = taskStats.pending || taskStats.in_progress || 0;
      
      // Group employees by team lead (reporting_to)
      const teamLeads = new Map<number, { lead: EmployeeRecord | null; members: EmployeeRecord[] }>();
      
      employees.forEach((emp: EmployeeRecord) => {
        if (emp.reporting_to) {
          if (!teamLeads.has(emp.reporting_to)) {
            teamLeads.set(emp.reporting_to, { 
              lead: null, 
              members: [] 
            });
          }
          teamLeads.get(emp.reporting_to)!.members.push(emp);
        }
        // Check if this employee is a team lead
        if (emp.role === 'team_lead') {
          if (!teamLeads.has(emp.id)) {
            teamLeads.set(emp.id, { lead: emp, members: [] });
          } else {
            teamLeads.get(emp.id)!.lead = emp;
          }
        }
      });
      
      // Build teams array
      const teams: Array<{
        id: number;
        name: string;
        lead: string;
        members: number;
        present: number;
        pending_leaves: number;
      }> = [];
      
      teamLeads.forEach((teamData, leadId) => {
        if (teamData.lead) {
          const leadName = `${teamData.lead.first_name || ''} ${teamData.lead.last_name || ''}`.trim();
          const designation = teamData.lead.designation || 'Team';
          
          // Count present members
          const presentMembers = teamData.members.filter((m: EmployeeRecord) => 
            teamMembers.find((tm: EmployeeRecord) => tm.id === m.id && tm.today_punch_in)
          ).length;
          
          // Count pending leaves for this team
          const teamPendingLeaves = pendingLeaves.filter((l: LeaveRecord) => 
            teamData.members.some((m: EmployeeRecord) => m.id === l.user_id)
          ).length;
          
          teams.push({
            id: leadId,
            name: `${designation} Team`,
            lead: leadName,
            members: teamData.members.length,
            present: presentMembers,
            pending_leaves: teamPendingLeaves
          });
        }
      });
      
      const onLeave = pendingLeaves.filter((l: LeaveRecord) => l.status === 'approved').length;
      const absent = Math.max(0, totalEmployees - presentToday - onLeave);
      const attendanceRate = totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;
      
      return {
        success: true,
        data: {
          stats: {
            total_employees: totalEmployees,
            present_today: presentToday,
            on_leave: onLeave,
            absent: absent,
            pending_leaves: pendingLeavesCount,
            pending_tasks: pendingTasksCount,
            teams_count: teams.length,
            attendance_rate: attendanceRate
          },
          teams
        }
      };
    } catch {
      return { 
        success: false, 
        message: 'Failed to fetch dashboard stats',
        data: {
          stats: {
            total_employees: 0,
            present_today: 0,
            on_leave: 0,
            absent: 0,
            pending_leaves: 0,
            pending_tasks: 0,
            teams_count: 0,
            attendance_rate: 0
          },
          teams: []
        }
      };
    }
  }
};
