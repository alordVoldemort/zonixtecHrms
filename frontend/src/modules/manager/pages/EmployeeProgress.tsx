import { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  Search,
  Loader2 as _Loader2,
  Target,
  TrendingUp,
  TrendingDown,
  Eye,
  Award,
  BarChart2,
  Calendar,
  ArrowUpDown,
  Briefcase,
  CheckSquare,
  AlertTriangle,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout';
import { Card, Button, Badge, Modal } from '../../../components/ui';
import { projectService } from '../../../services';
import { getProfilePhotoUrl } from '../../../services/profileService';
import { useAuthStore } from '../../../store';
import type { EmployeeProgress, EmployeeProgressDetail } from '../../../types';

const EmployeeProgressPage = () => {
  const { user } = useAuthStore();
  const [employees, setEmployees] = useState<EmployeeProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [_departmentFilter, _setDepartmentFilter] = useState('');
  const [dateRange, setDateRange] = useState({
    from: '',
    to: ''
  });
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeProgressDetail | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [sortBy, setSortBy] = useState<'completion' | 'tasks' | 'time'>('completion');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    fetchEmployeeProgress();
  }, [_departmentFilter, dateRange]);

  const fetchEmployeeProgress = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (_departmentFilter) params.departmentId = _departmentFilter;
      if (dateRange.from) params.dateFrom = dateRange.from;
      if (dateRange.to) params.dateTo = dateRange.to;

      const response = await projectService.getEmployeeProgress(params);
      if (response.success) {
        setEmployees(response.data || []);
      }
    } catch (error) {
      // Failed to fetch employee progress
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = async (userId: number) => {
    try {
      const response = await projectService.getEmployeeProgressDetail(userId);
      if (response.success && response.data) {
        setSelectedEmployee(response.data);
        setShowDetailModal(true);
      }
    } catch (error) {
      // Failed to fetch employee details
    }
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-blue-600 bg-blue-100';
    if (score >= 40) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getPerformanceLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Average';
    return 'Needs Improvement';
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  // Sort and filter employees
  const filteredEmployees = employees
    .filter(emp => 
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'completion':
          comparison = a.completionRate - b.completionRate;
          break;
        case 'tasks':
          comparison = a.completedTasks - b.completedTasks;
          break;
        case 'time':
          comparison = a.totalTimeMinutes - b.totalTimeMinutes;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  // Calculate summary stats
  const summaryStats = {
    totalEmployees: employees.length,
    avgCompletion: employees.length > 0 
      ? Math.round(employees.reduce((sum, e) => sum + e.completionRate, 0) / employees.length) 
      : 0,
    totalTasksCompleted: employees.reduce((sum, e) => sum + e.completedTasks, 0),
    totalTimeLogged: employees.reduce((sum, e) => sum + e.totalTimeMinutes, 0)
  };

  const toggleSort = (field: 'completion' | 'tasks' | 'time') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <DashboardLayout title="Employee Progress" role={user?.role || 'manager'}>
      <div className="flex flex-col gap-6">

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Employee Progress</h1>
            <p className="text-sm text-gray-500 mt-0.5">Track team performance, task completion and time logs</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchEmployeeProgress} className="flex items-center gap-2 self-start sm:self-auto">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 border-l-4 border-l-blue-500">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Employees</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{summaryStats.totalEmployees}</p>
              </div>
              <div className="p-2.5 bg-blue-50 rounded-xl">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">Being tracked this period</p>
          </Card>

          <Card className="p-5 border-l-4 border-l-emerald-500">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Avg Completion</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{summaryStats.avgCompletion}<span className="text-lg font-medium text-gray-500">%</span></p>
              </div>
              <div className="p-2.5 bg-emerald-50 rounded-xl">
                <Target className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
            <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5">
              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${summaryStats.avgCompletion}%` }} />
            </div>
          </Card>

          <Card className="p-5 border-l-4 border-l-violet-500">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tasks Completed</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{summaryStats.totalTasksCompleted}</p>
              </div>
              <div className="p-2.5 bg-violet-50 rounded-xl">
                <CheckCircle2 className="w-5 h-5 text-violet-600" />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">Across all employees</p>
          </Card>

          <Card className="p-5 border-l-4 border-l-amber-500">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Time Logged</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{formatTime(summaryStats.totalTimeLogged)}</p>
              </div>
              <div className="p-2.5 bg-amber-50 rounded-xl">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-2">Total hours this period</p>
          </Card>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Search Employee</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or employee ID…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-gray-50"
                />
              </div>
            </div>
            <div className="flex gap-3 flex-wrap">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">
                  <Calendar className="w-3 h-3 inline mr-1" />From Date
                </label>
                <input
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                  className="px-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-gray-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">
                  <Calendar className="w-3 h-3 inline mr-1" />To Date
                </label>
                <input
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                  className="px-3 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm bg-gray-50"
                />
              </div>
            </div>
            {/* Sort Controls */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">
                <ArrowUpDown className="w-3 h-3 inline mr-1" />Sort By
              </label>
              <div className="flex gap-1">
                {(['completion', 'tasks', 'time'] as const).map((field) => (
                  <button
                    key={field}
                    onClick={() => toggleSort(field)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg capitalize transition-colors ${
                      sortBy === field
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {field === 'completion' ? 'Rate' : field === 'tasks' ? 'Tasks' : 'Time'}
                    {sortBy === field && (
                      <span className="ml-1">{sortOrder === 'desc' ? '↓' : '↑'}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Employee Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="p-5 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-full" />
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
                <div className="h-2 bg-gray-200 rounded mb-3" />
                <div className="grid grid-cols-3 gap-2">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="h-10 bg-gray-200 rounded" />
                  ))}
                </div>
              </Card>
            ))}
          </div>
        ) : filteredEmployees.length === 0 ? (
          <Card className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="p-4 bg-gray-100 rounded-full">
              <Users className="w-10 h-10 text-gray-400" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-gray-700">No employee data found</p>
              <p className="text-sm text-gray-400 mt-1">Try adjusting your search or date filters</p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredEmployees.map((employee) => (
              <EmployeeCard
                key={employee.userId}
                employee={employee}
                onViewDetails={handleViewDetails}
                getPerformanceColor={getPerformanceColor}
                getPerformanceLabel={getPerformanceLabel}
                formatTime={formatTime}
              />
            ))}
          </div>
        )}

        {/* Employee Detail Modal */}
        {selectedEmployee && (
          <EmployeeDetailModal
            isOpen={showDetailModal}
            employee={selectedEmployee}
            onClose={() => {
              setShowDetailModal(false);
              setSelectedEmployee(null);
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Employee Card ───────────────────────────────────────────────────────────

const EmployeeCard = ({
  employee,
  onViewDetails,
  getPerformanceColor,
  getPerformanceLabel,
  formatTime,
}: {
  employee: EmployeeProgress;
  onViewDetails: (id: number) => void;
  getPerformanceColor: (score: number) => string;
  getPerformanceLabel: (score: number) => string;
  formatTime: (minutes: number) => string;
}) => {
  const rate = employee.completionRate;
  const barColor =
    rate >= 80 ? 'bg-emerald-500' :
    rate >= 60 ? 'bg-blue-500' :
    rate >= 40 ? 'bg-amber-500' : 'bg-red-500';

  const avatarBg =
    rate >= 80 ? 'bg-emerald-500' :
    rate >= 60 ? 'bg-blue-500' :
    rate >= 40 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <Card className="p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 ${avatarBg} rounded-full flex items-center justify-center text-white font-semibold text-base overflow-hidden flex-shrink-0`}>
            {employee.profilePhoto ? (
              <img src={getProfilePhotoUrl(employee.profilePhoto)!} alt={employee.name} className="w-full h-full object-cover" />
            ) : (
              employee.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 truncate">{employee.name}</p>
            <p className="text-xs text-gray-500 truncate">{employee.designation || employee.employeeId}</p>
          </div>
        </div>
        <Badge className={`${getPerformanceColor(rate)} text-xs font-medium whitespace-nowrap flex-shrink-0`}>
          {getPerformanceLabel(rate)}
        </Badge>
      </div>

      {/* Department */}
      {employee.departmentName && (
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Briefcase className="w-3.5 h-3.5" />
          <span>{employee.departmentName}</span>
        </div>
      )}

      {/* Completion Bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-gray-500">Completion Rate</span>
          <span className={`text-sm font-bold ${
            rate >= 80 ? 'text-emerald-600' :
            rate >= 60 ? 'text-blue-600' :
            rate >= 40 ? 'text-amber-600' : 'text-red-600'
          }`}>{rate}%</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5">
          <div className={`${barColor} h-2.5 rounded-full transition-all`} style={{ width: `${rate}%` }} />
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-gray-50 rounded-lg p-2.5">
          <div className="flex items-center justify-center gap-0.5 mb-0.5">
            <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <p className="text-sm font-bold text-gray-800">
            <span className="text-emerald-600">{employee.completedTasks}</span>
            <span className="text-gray-400 font-normal">/{employee.totalTasks}</span>
          </p>
          <p className="text-xs text-gray-400 mt-0.5">Tasks</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2.5">
          <div className="flex items-center justify-center gap-0.5 mb-0.5">
            <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <p className="text-sm font-bold text-blue-600">{employee.inProgressTasks}</p>
          <p className="text-xs text-gray-400 mt-0.5">Active</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-2.5">
          <div className="flex items-center justify-center gap-0.5 mb-0.5">
            {employee.overdueTasks > 0
              ? <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
              : <TrendingDown className="w-3.5 h-3.5 text-gray-400" />}
          </div>
          <p className={`text-sm font-bold ${employee.overdueTasks > 0 ? 'text-red-600' : 'text-gray-400'}`}>
            {employee.overdueTasks}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">Overdue</p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Clock className="w-3.5 h-3.5" />
          <span>{formatTime(employee.totalTimeMinutes)} logged</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(employee.userId)}
          className="flex items-center gap-1.5 text-xs"
        >
          <Eye className="w-3.5 h-3.5" />
          View Details
        </Button>
      </div>
    </Card>
  );
};

// ─── Employee Detail Modal ───────────────────────────────────────────────────

const EmployeeDetailModal = ({
  isOpen,
  employee,
  onClose,
}: {
  isOpen: boolean;
  employee: EmployeeProgressDetail;
  onClose: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'projects' | 'tasks' | 'timeline'>('overview');

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const score = employee.performanceScore || 0;
  const scoreColor =
    score >= 80 ? 'text-emerald-600' :
    score >= 60 ? 'text-blue-600' :
    score >= 40 ? 'text-amber-600' : 'text-red-600';
  const scoreBg =
    score >= 80 ? 'bg-emerald-50 border-emerald-200' :
    score >= 60 ? 'bg-blue-50 border-blue-200' :
    score >= 40 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200';

  const TABS = [
    { key: 'overview', label: 'Overview', icon: BarChart2 },
    { key: 'projects', label: 'Projects', icon: Briefcase },
    { key: 'tasks', label: 'Tasks', icon: CheckSquare },
    { key: 'timeline', label: 'Timeline', icon: Clock },
  ] as const;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" size="xl">
      <div className="flex flex-col gap-5">

        {/* Employee Header */}
        <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold overflow-hidden flex-shrink-0 shadow-sm">
            {employee.profilePhoto ? (
              <img src={getProfilePhotoUrl(employee.profilePhoto)!} alt={employee.name} className="w-full h-full object-cover" />
            ) : (
              employee.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-900">{employee.name}</h3>
            <p className="text-sm text-gray-600">{employee.designation}</p>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {employee.departmentName && (
                <span className="text-xs bg-white border border-blue-200 text-blue-700 px-2 py-0.5 rounded-full">
                  {employee.departmentName}
                </span>
              )}
              <span className="text-xs text-gray-400">ID: {employee.employeeId}</span>
            </div>
          </div>
          <div className={`flex-shrink-0 text-center px-4 py-3 rounded-xl border ${scoreBg}`}>
            <Award className={`w-5 h-5 mx-auto mb-1 ${scoreColor}`} />
            <p className={`text-2xl font-bold ${scoreColor}`}>{score}</p>
            <p className="text-xs text-gray-500 mt-0.5 whitespace-nowrap">Score</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === key
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Total Tasks', value: employee.taskStats.totalTasks, color: 'bg-gray-50 border-gray-200', textColor: 'text-gray-700', icon: CheckSquare },
                { label: 'Completed', value: employee.taskStats.completedTasks, color: 'bg-emerald-50 border-emerald-200', textColor: 'text-emerald-700', icon: CheckCircle2 },
                { label: 'In Progress', value: employee.taskStats.inProgressTasks, color: 'bg-blue-50 border-blue-200', textColor: 'text-blue-700', icon: TrendingUp },
                { label: 'Overdue', value: employee.taskStats.overdueTasks, color: 'bg-red-50 border-red-200', textColor: 'text-red-700', icon: AlertTriangle },
              ].map(({ label, value, color, textColor, icon: Icon }) => (
                <div key={label} className={`p-4 rounded-xl border ${color} text-center`}>
                  <Icon className={`w-5 h-5 mx-auto mb-1 ${textColor} opacity-70`} />
                  <p className={`text-2xl font-bold ${textColor}`}>{value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Time Tracking */}
              <div className="p-4 bg-violet-50 border border-violet-200 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-violet-100 rounded-lg">
                    <Clock className="w-4 h-4 text-violet-600" />
                  </div>
                  <p className="font-semibold text-violet-800 text-sm">Time Tracking</p>
                </div>
                <div className="flex justify-around">
                  <div className="text-center">
                    <p className="text-xl font-bold text-violet-700">{formatTime(employee.taskStats.totalTimeMinutes)}</p>
                    <p className="text-xs text-gray-500">Total Logged</p>
                  </div>
                  <div className="w-px bg-violet-200" />
                  <div className="text-center">
                    <p className="text-xl font-bold text-violet-700">{employee.taskStats.totalEstimatedHours}h</p>
                    <p className="text-xs text-gray-500">Estimated</p>
                  </div>
                </div>
              </div>

              {/* Completion */}
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-amber-100 rounded-lg">
                    <Target className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="font-semibold text-amber-800 text-sm">Completion Rate</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="w-full bg-amber-200 rounded-full h-3">
                      <div
                        className="bg-amber-500 h-3 rounded-full transition-all"
                        style={{ width: `${employee.completionRate}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xl font-bold text-amber-700">{employee.completionRate}%</span>
                </div>
                {employee.onTimeRate !== undefined && (
                  <p className="text-xs text-gray-500 mt-2">On-time rate: <span className="font-medium text-amber-700">{employee.onTimeRate}%</span></p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          <div className="flex flex-col gap-3">
            {employee.projects.length > 0 ? employee.projects.map((project) => {
              const pct = project.myTasks > 0 ? Math.round((project.myCompleted / project.myTasks) * 100) : 0;
              return (
                <div key={project.id} className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">{project.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Code: <span className="font-mono">{project.code}</span> •
                        Role: <span className="capitalize">{project.memberRole}</span>
                      </p>
                    </div>
                    <Badge className={
                      project.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                      project.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-600'
                    }>
                      {project.status}
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span>{project.myCompleted}/{project.myTasks} tasks</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-10">
                <Briefcase className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No projects assigned</p>
              </div>
            )}
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="flex flex-col gap-3">
            {employee.recentCompleted.length > 0 ? (
              <>
                <p className="text-sm font-semibold text-gray-600">Recently Completed Tasks</p>
                {employee.recentCompleted.map((task) => (
                  <div key={task.id} className="flex items-start gap-3 p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="p-1.5 bg-emerald-100 rounded-lg mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">{task.title}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-gray-400 flex-wrap">
                        {task.projectName && <span className="bg-gray-100 px-2 py-0.5 rounded">{task.projectName}</span>}
                        <span>Completed {new Date(task.completedAt).toLocaleDateString()}</span>
                        <span>• {formatTime(task.timeSpentMinutes)}</span>
                      </div>
                    </div>
                    <Badge className={
                      task.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                      task.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-600'
                    }>
                      {task.priority}
                    </Badge>
                  </div>
                ))}
              </>
            ) : (
              <div className="text-center py-10">
                <XCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No completed tasks yet</p>
              </div>
            )}
          </div>
        )}

        {/* Timeline Tab */}
        {activeTab === 'timeline' && (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-semibold text-gray-600">Daily Time Logs — Last 7 Days</p>
            {employee.dailyTimeLogs.length > 0 ? employee.dailyTimeLogs.map((log) => {
              const pct = Math.min((log.totalMinutes / 480) * 100, 100);
              const barC = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-blue-500' : 'bg-amber-400';
              return (
                <div key={log.logDate} className="flex items-center gap-3">
                  <div className="w-28 text-xs text-gray-500 text-right flex-shrink-0">
                    {new Date(log.logDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-5 relative overflow-hidden">
                        <div className={`${barC} h-5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                        <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-gray-700 mix-blend-multiply">
                          {formatTime(log.totalMinutes)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0 w-16 text-right">{log.logCount} logs</span>
                </div>
              );
            }) : (
              <div className="text-center py-10">
                <Clock className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No time logs available</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default EmployeeProgressPage;
