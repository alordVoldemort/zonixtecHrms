import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Badge, Modal } from '../../components/ui';
import { employeeService } from '../../services';
import { getProfilePhotoUrl } from '../../services/profileService';
import api from '../../services/api';
import { 
  Users,
  Search,
  Eye,
  Mail,
  Phone,
  RefreshCw,
  X,
  Building2,
  Calendar,
  Briefcase,
  ChevronDown,
  CheckCircle2,
  UserCheck
} from 'lucide-react';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department_id: number | null;
  department_name: string;
  designation: string;
  role: string;
  joining_date: string;
  status: string;
  reporting_to: number | null;
  manager_first_name?: string;
  manager_last_name?: string;
  attendance_rate?: number;
  task_completion_rate?: number;
  profile_photo?: string;
}

interface Department {
  id: number;
  name: string;
}

interface EmployeeDetail extends Employee {
  total_tasks?: number;
  completed_tasks?: number;
  in_progress_tasks?: number;
  attendance_this_month?: number;
  leaves_taken?: number;
  performance_score?: number;
}

export const VPEmployees: React.FC<{ role?: string }> = ({ role = 'vp' }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDetail | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [loadingEmployeeId, setLoadingEmployeeId] = useState<number | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [employeesRes, departmentsRes] = await Promise.all([
        employeeService.getEmployees({ limit: 500 }),
        api.get('/departments').then(r => ({ success: true, data: r.data?.data || [] })).catch(() => ({ success: false, data: [] }))
      ]);

      if (employeesRes.success && employeesRes.data) {
        // Filter out VP and Super Admin from the list (they are higher authority)
        // Backend returns paginated response with items array
        const allEmployees = (employeesRes.data.items || []) as unknown as Employee[];
        
        const filteredData = allEmployees.filter(
          (emp: Employee) => emp.role !== 'vp' && emp.role !== 'super_admin'
        );
        
        setEmployees(filteredData);
      } else {
        setEmployees([]);
      }

      if (departmentsRes.success && departmentsRes.data) {
        setDepartments(departmentsRes.data || []);
      } else {
        setDepartments([]);
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load employee data. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewEmployee = async (employee: Employee) => {
    setLoadingEmployeeId(employee.id);
    try {
      // Fetch detailed employee info
      const detailRes = await employeeService.getEmployeeById(employee.id);

      if (detailRes.success && detailRes.data) {
        const detail = detailRes.data as unknown as Record<string, unknown>;
        const taskStats = detail.task_stats as Record<string, number> | undefined;
        const attendanceStats = detail.attendance_stats as Record<string, number> | undefined;
        setSelectedEmployee({
          ...employee,
          ...detailRes.data,
          total_tasks: taskStats?.total || 0,
          completed_tasks: taskStats?.completed || 0,
          in_progress_tasks: taskStats?.in_progress || 0,
          attendance_this_month: attendanceStats?.present_days || 0,
          leaves_taken: attendanceStats?.leave_days || 0,
          performance_score: (detail.performance_score as number) || 0
        });
      } else {
        setSelectedEmployee(employee);
      }
      setShowViewModal(true);
    } catch {
      setSelectedEmployee(employee);
      setShowViewModal(true);
    } finally {
      setLoadingEmployeeId(null);
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      emp.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDepartment = selectedDepartment === 'all' || 
      emp.department_id?.toString() === selectedDepartment ||
      emp.department_name === selectedDepartment;
    
    const matchesRole = selectedRole === 'all' || emp.role === selectedRole;
    const matchesStatus = selectedStatus === 'all' || emp.status === selectedStatus;
    
    return matchesSearch && matchesDepartment && matchesRole && matchesStatus;
  });

  const getRoleBadgeColor = (role: string) => {
    const colors: Record<string, string> = {
      super_admin: 'bg-purple-100 text-purple-800',
      hr_admin: 'bg-blue-100 text-blue-800',
      vp: 'bg-indigo-100 text-indigo-800',
      manager: 'bg-green-100 text-green-800',
      team_lead: 'bg-yellow-100 text-yellow-800',
      employee: 'bg-gray-100 text-gray-800'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const getStatusBadgeColor = (status: string) => {
    return status === 'active' 
      ? 'bg-green-100 text-green-800' 
      : 'bg-red-100 text-red-800';
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { 
        day: 'numeric', 
        month: 'short', 
        year: 'numeric' 
      });
    } catch {
      return dateStr;
    }
  };

  // Calculate stats
  const stats = {
    total: employees.length,
    active: employees.filter(e => e.status === 'active').length,
    departments: departments.length,
    roles: [...new Set(employees.map(e => e.role))].length
  };

  return (
    <DashboardLayout role={role as any} title="Employee Management">
      <div className="flex flex-col gap-4 sm:gap-5 md:gap-6">
        
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Employee Management</h1>
                <p className="text-sm text-indigo-200 mt-0.5">Comprehensive overview of all company employees</p>
              </div>
            </div>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl text-white text-sm font-medium transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Header Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-blue-100 rounded-lg sm:rounded-xl">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Total Employees</p>
                <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-green-100 rounded-lg sm:rounded-xl">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Active</p>
                <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.active}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-purple-100 rounded-lg sm:rounded-xl">
                <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Departments</p>
                <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.departments}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-2 sm:p-2.5 bg-orange-100 rounded-lg sm:rounded-xl">
                <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Roles</p>
                <p className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">{stats.roles}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 sm:p-4 md:p-5">
          <div className="flex flex-col gap-3 sm:gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, email, or employee ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 border border-gray-200 rounded-lg sm:rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            
            {/* Filter Row */}
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <div className="relative flex-1 min-w-[140px] sm:min-w-[160px]">
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full appearance-none pl-3 sm:pl-4 pr-8 sm:pr-10 py-2 sm:py-2.5 border border-gray-200 rounded-lg sm:rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="all">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id.toString()}>{dept.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              
              <div className="relative flex-1 min-w-[120px] sm:min-w-[140px]">
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full appearance-none pl-3 sm:pl-4 pr-8 sm:pr-10 py-2 sm:py-2.5 border border-gray-200 rounded-lg sm:rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="all">All Roles</option>
                  <option value="intern">Intern</option>
                  <option value="employee">Employee</option>
                  <option value="team_lead">Team Lead</option>
                  <option value="manager">Manager</option>
                  <option value="hr_admin">HR Admin</option>
                </select>
                <ChevronDown className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>

              <div className="relative flex-1 min-w-[100px] sm:min-w-[120px]">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full appearance-none pl-3 sm:pl-4 pr-8 sm:pr-10 py-2 sm:py-2.5 border border-gray-200 rounded-lg sm:rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <ChevronDown className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>

              <div className="text-xs text-gray-500 flex items-center gap-1.5 px-2">
                <UserCheck className="w-3.5 h-3.5" />
                {filteredEmployees.length} of {employees.length}
              </div>
            </div>
          </div>
        </div>

        {/* Employee List */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20">
              <RefreshCw className="w-6 h-6 sm:w-8 sm:h-8 text-indigo-600 animate-spin mb-3" />
              <p className="text-sm text-gray-500">Loading employees...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20 text-center px-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-3">
                <X className="w-6 h-6 text-red-600" />
              </div>
              <p className="text-sm sm:text-base text-gray-700 font-medium mb-2">{error}</p>
              <button
                onClick={fetchData}
                className="mt-3 sm:mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm hover:bg-indigo-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20 text-center px-4">
              <Users className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-sm sm:text-base text-gray-700 font-medium">No employees found</p>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">Try adjusting your filters or search criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead className="bg-gradient-to-r from-gray-50 to-slate-50 border-b border-gray-100">
                  <tr>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 sm:py-4 px-4 sm:px-5">Employee</th>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 sm:py-4 px-4 sm:px-5">Department</th>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 sm:py-4 px-4 sm:px-5">Role</th>
                    <th className="text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 sm:py-4 px-4 sm:px-5">Joined</th>
                    <th className="text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 sm:py-4 px-4 sm:px-5">Status</th>
                    <th className="text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider py-3 sm:py-4 px-4 sm:px-5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredEmployees.map((employee) => (
                    <tr key={employee.id} className="hover:bg-indigo-50/30 transition-colors group">
                      <td className="py-3 sm:py-4 px-4 sm:px-5">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xs sm:text-sm flex-shrink-0 shadow-sm overflow-hidden">
                            {employee.profile_photo ? (
                              <img src={getProfilePhotoUrl(employee.profile_photo)!} className="w-full h-full object-cover" />
                            ) : (
                              <>{employee.first_name?.charAt(0)}{employee.last_name?.charAt(0)}</>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                              {employee.first_name} {employee.last_name}
                            </p>
                            <p className="text-[10px] sm:text-xs text-gray-500 truncate">{employee.email}</p>
                            <p className="text-[10px] text-gray-400 font-medium">{employee.employee_id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 sm:py-4 px-4 sm:px-5">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-xs sm:text-sm text-gray-700 truncate max-w-[100px] sm:max-w-[140px]">{employee.department_name || 'N/A'}</span>
                        </div>
                        <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5 truncate max-w-[100px] sm:max-w-[140px]">{employee.designation}</p>
                      </td>
                      <td className="py-3 sm:py-4 px-4 sm:px-5">
                        <Badge className={`text-[10px] sm:text-xs ${getRoleBadgeColor(employee.role)}`}>
                          {employee.role?.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="py-3 sm:py-4 px-4 sm:px-5">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                          <span className="text-xs sm:text-sm text-gray-600">{formatDate(employee.joining_date)}</span>
                        </div>
                      </td>
                      <td className="py-3 sm:py-4 px-4 sm:px-5 text-center">
                        <Badge className={`text-[10px] sm:text-xs ${getStatusBadgeColor(employee.status)}`}>
                          {employee.status}
                        </Badge>
                      </td>
                      <td className="py-3 sm:py-4 px-4 sm:px-5 text-center">
                        <button
                          onClick={() => handleViewEmployee(employee)}
                          disabled={loadingEmployeeId === employee.id}
                          className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 group-hover:bg-indigo-100"
                        >
                          {loadingEmployeeId === employee.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Results Count */}
        {!isLoading && !error && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs sm:text-sm text-gray-500 px-1">
            <span>Showing {filteredEmployees.length} of {employees.length} employees</span>
            <span className="text-xs text-gray-400">Higher authority roles (VP, Super Admin) are excluded from this view</span>
          </div>
        )}
      </div>

      {/* View Employee Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        size="2xl"
      >
        {selectedEmployee && (
          <div className="-mx-6 -mt-6">

            {/* ── Header ── */}
            <div className="bg-slate-900 rounded-t-xl px-6 py-5 flex items-center gap-5">
              {/* Avatar */}
              <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-slate-900 font-bold text-lg flex-shrink-0 ring-2 ring-white/20 overflow-hidden">
                {selectedEmployee.profile_photo ? (
                  <img src={getProfilePhotoUrl(selectedEmployee.profile_photo)!} className="w-full h-full object-cover" />
                ) : (
                  <>{selectedEmployee.first_name?.charAt(0)}{selectedEmployee.last_name?.charAt(0)}</>
                )}
              </div>

              {/* Identity */}
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold text-white truncate">
                  {selectedEmployee.first_name} {selectedEmployee.last_name}
                </h3>
                <p className="text-sm text-slate-400 truncate mt-0.5">
                  {selectedEmployee.designation || '—'} &nbsp;·&nbsp; <span className="font-mono text-slate-500 text-xs">{selectedEmployee.employee_id}</span>
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-[11px] font-medium">
                    {selectedEmployee.role?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                    selectedEmployee.status === 'active'
                      ? 'bg-emerald-600/20 border-emerald-500/30 text-emerald-400'
                      : 'bg-red-600/20 border-red-500/30 text-red-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      selectedEmployee.status === 'active' ? 'bg-emerald-400' : 'bg-red-400'
                    }`} />
                    {selectedEmployee.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Close */}
              <button
                onClick={() => setShowViewModal(false)}
                className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ── Body ── */}
            <div className="px-6 pb-6 pt-5 space-y-5">

              {/* Contact & Work — two-column label/value list */}
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Contact &amp; Work Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0 divide-y sm:divide-y-0">
                  {/* Left column */}
                  <div className="divide-y divide-gray-100">
                    <div className="flex items-start gap-3 py-2.5">
                      <Mail className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">Email</p>
                        <p className="text-sm text-gray-900 font-medium truncate">{selectedEmployee.email}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 py-2.5">
                      <Phone className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">Phone</p>
                        <p className="text-sm text-gray-900 font-medium">{selectedEmployee.phone || '—'}</p>
                      </div>
                    </div>
                  </div>
                  {/* Right column */}
                  <div className="divide-y divide-gray-100">
                    <div className="flex items-start gap-3 py-2.5">
                      <Building2 className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">Department</p>
                        <p className="text-sm text-gray-900 font-medium truncate">{selectedEmployee.department_name || '—'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 py-2.5">
                      <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">Date Joined</p>
                        <p className="text-sm text-gray-900 font-medium">{formatDate(selectedEmployee.joining_date)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {(selectedEmployee.manager_first_name || selectedEmployee.manager_last_name) && (
                  <div className="flex items-start gap-3 py-2.5 border-t border-gray-100 mt-0">
                    <Briefcase className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">Reporting To</p>
                      <p className="text-sm text-gray-900 font-medium">{selectedEmployee.manager_first_name} {selectedEmployee.manager_last_name}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="border-t border-gray-100" />

              {/* Performance Stats */}
              <div>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Performance &amp; Attendance</p>

                {/* 4-cell stat grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  {[
                    { label: 'Total Tasks',   value: selectedEmployee.total_tasks        || 0, color: 'text-gray-900' },
                    { label: 'Completed',     value: selectedEmployee.completed_tasks     || 0, color: 'text-emerald-600' },
                    { label: 'In Progress',   value: selectedEmployee.in_progress_tasks   || 0, color: 'text-amber-600' },
                    { label: 'Present Days',  value: selectedEmployee.attendance_this_month || 0, color: 'text-indigo-600' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center">
                      <p className={`text-2xl font-bold ${color}`}>{value}</p>
                      <p className="text-[10px] text-gray-500 font-medium mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Task completion bar */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs text-gray-500">Task completion rate</span>
                    <span className="text-xs font-semibold text-gray-700">
                      {(selectedEmployee.total_tasks || 0) > 0
                        ? Math.round(((selectedEmployee.completed_tasks || 0) / (selectedEmployee.total_tasks || 1)) * 100)
                        : 0}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all duration-700"
                      style={{ width: `${
                        (selectedEmployee.total_tasks || 0) > 0
                          ? Math.round(((selectedEmployee.completed_tasks || 0) / (selectedEmployee.total_tasks || 1)) * 100)
                          : 0
                      }%` }}
                    />
                  </div>
                </div>

                {/* Performance score */}
                {(selectedEmployee.performance_score || 0) > 0 && (
                  <div className="mt-3">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs text-gray-500">Performance score</span>
                      <span className="text-xs font-semibold text-gray-700">{selectedEmployee.performance_score}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-700"
                        style={{ width: `${selectedEmployee.performance_score}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex justify-end border-t border-gray-100 pt-4">
                <button
                  onClick={() => setShowViewModal(false)}
                  className="px-5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

