import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, AlertTriangle, Clock, Activity, RefreshCw, Loader2, BarChart3, PieChart, Filter } from 'lucide-react';
import { aiAssistantService } from '../../services/aiAssistantService';

interface EmployeeReport {
  id: number;
  user_id: number;
  employee_name: string;
  department_name: string;
  role: string;
  report_text: string;
  current_status: string;
  progress_percentage: number;
  ai_sentiment: string;
  ai_productivity_score: number;
  reported_at: string;
}

interface Issue {
  id: number;
  user_id: number;
  employee_name: string;
  department_name: string;
  task_title: string;
  project_name: string;
  issue_title: string;
  severity: string;
  status: string;
  time_extension_minutes: number;
  reported_at: string;
}

interface DepartmentStats {
  department: string;
  total_employees: number;
  active_reports: number;
  avg_productivity: number;
  issues_count: number;
}

const VPAIMonitoring: React.FC = () => {
  const [reports, setReports] = useState<EmployeeReport[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'issues' | 'charts'>('overview');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [reportsRes, issuesRes] = await Promise.all([
        aiAssistantService.getReportsOverview({ date: selectedDate }),
        aiAssistantService.getAllIssues(),
      ]);

      if (reportsRes.success && reportsRes.data) {
        setReports(reportsRes.data);
        calculateDepartmentStats(reportsRes.data);
      }

      if (issuesRes.success && issuesRes.data) {
        setIssues(issuesRes.data);
      }
    } catch { /* load data failed */ } finally {
      setIsLoading(false);
    }
  };

  const calculateDepartmentStats = (reportsData: EmployeeReport[]) => {
    const deptMap = new Map<string, DepartmentStats>();

    reportsData.forEach((report) => {
      const dept = report.department_name || 'Unassigned';
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          department: dept,
          total_employees: 0,
          active_reports: 0,
          avg_productivity: 0,
          issues_count: 0,
        });
      }

      const stats = deptMap.get(dept)!;
      stats.active_reports += 1;
      stats.avg_productivity += report.ai_productivity_score;
    });

    // Calculate averages
    const statsArray = Array.from(deptMap.values()).map((stats) => ({
      ...stats,
      avg_productivity: stats.active_reports > 0 ? stats.avg_productivity / stats.active_reports : 0,
    }));

    setDepartmentStats(statsArray);
  };

  // Filter reports by department and role
  const filteredReports = reports.filter((r) => {
    if (selectedDepartment !== 'all' && r.department_name !== selectedDepartment) return false;
    if (selectedRole !== 'all' && r.role !== selectedRole) return false;
    return true;
  });

  const filteredIssues = issues.filter((i) => {
    if (selectedDepartment !== 'all' && i.department_name !== selectedDepartment) return false;
    if (selectedRole === 'manager' || selectedRole === 'team_lead') {
      // Show issues from their reports
      return true;
    }
    return i.status !== 'resolved' && i.status !== 'cancelled';
  });

  // Calculate statistics
  const totalReports = filteredReports.length;
  const avgProductivity = filteredReports.length > 0
    ? (filteredReports.reduce((sum, r) => sum + r.ai_productivity_score, 0) / filteredReports.length).toFixed(1)
    : '0';
  const employeesStuck = filteredReports.filter(r => r.current_status === 'stuck' || r.current_status === 'blocked').length;
  const activeIssues = filteredIssues.filter(i => i.status !== 'resolved' && i.status !== 'cancelled').length;

  const departments = [...new Set(reports.map(r => r.department_name).filter(Boolean))];

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'text-teal-600';
      case 'neutral': return 'text-slate-600';
      case 'negative': return 'text-amber-600';
      case 'frustrated': return 'text-red-600';
      default: return 'text-slate-600';
    }
  };

  const getSentimentBg = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'bg-teal-100';
      case 'neutral': return 'bg-slate-100';
      case 'negative': return 'bg-amber-100';
      case 'frustrated': return 'bg-red-100';
      default: return 'bg-slate-100';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'working': return 'bg-indigo-100 text-indigo-700';
      case 'completed': return 'bg-teal-100 text-teal-700';
      case 'stuck': return 'bg-amber-100 text-amber-700';
      case 'blocked': return 'bg-red-100 text-red-700';
      case 'idle': return 'bg-slate-100 text-slate-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getProductivityColor = (score: number) => {
    if (score >= 80) return 'text-teal-600 bg-teal-100';
    if (score >= 60) return 'text-indigo-600 bg-indigo-100';
    if (score >= 40) return 'text-amber-600 bg-amber-100';
    return 'text-red-600 bg-red-100';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">VP AI Monitoring Dashboard</h1>
              <p className="text-slate-300 mt-2">Enterprise-wide productivity insights and team performance</p>
            </div>
            <button
              onClick={loadData}
              className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg font-medium transition flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <Activity className="h-8 w-8 text-indigo-600" />
              <span className="text-2xl font-bold text-slate-800">{totalReports}</span>
            </div>
            <p className="text-sm text-slate-600">Total Reports Today</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-8 w-8 text-teal-600" />
              <span className="text-2xl font-bold text-slate-800">{avgProductivity}</span>
            </div>
            <p className="text-sm text-slate-600">Avg Productivity Score</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle className="h-8 w-8 text-amber-600" />
              <span className="text-2xl font-bold text-slate-800">{employeesStuck}</span>
            </div>
            <p className="text-sm text-slate-600">Employees Stuck/Blocked</p>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <Clock className="h-8 w-8 text-red-600" />
              <span className="text-2xl font-bold text-slate-800">{activeIssues}</span>
            </div>
            <p className="text-sm text-slate-600">Active Issues</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6 border border-slate-200">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-slate-600" />
              <span className="text-sm font-medium text-slate-700">Filters:</span>
            </div>

            <div>
              <label className="text-xs text-slate-600 mb-1 block">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
              />
            </div>

            <div>
              <label className="text-xs text-slate-600 mb-1 block">Department</label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-600 mb-1 block">Role</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
              >
                <option value="all">All Roles</option>
                <option value="intern">Intern</option>
                <option value="employee">Employee</option>
                <option value="team_lead">Team Lead</option>
                <option value="manager">Manager</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-slate-200">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 font-medium border-b-2 transition flex items-center gap-2 ${
                activeTab === 'overview'
                  ? 'border-slate-700 text-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'reports'
                  ? 'border-slate-700 text-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Employee Reports ({totalReports})
            </button>
            <button
              onClick={() => setActiveTab('issues')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'issues'
                  ? 'border-slate-700 text-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Active Issues ({activeIssues})
            </button>
            <button
              onClick={() => setActiveTab('charts')}
              className={`px-4 py-2 font-medium border-b-2 transition flex items-center gap-2 ${
                activeTab === 'charts'
                  ? 'border-slate-700 text-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <PieChart className="h-4 w-4" />
              Analytics
            </button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="h-8 w-8 text-slate-400 animate-spin" />
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="flex flex-col gap-6">
                <h2 className="text-xl font-semibold text-slate-800 mb-4">Department Performance</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {departmentStats.map((dept) => (
                    <div key={dept.department} className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                      <h3 className="text-lg font-semibold text-slate-800 mb-4">{dept.department}</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-slate-500">Active Reports</p>
                          <p className="text-2xl font-bold text-indigo-600">{dept.active_reports}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Avg Productivity</p>
                          <p className="text-2xl font-bold text-teal-600">{dept.avg_productivity.toFixed(1)}</p>
                        </div>
                      </div>
                      <div className="mt-4">
                        <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-600 to-teal-600 rounded-full"
                            style={{ width: `${dept.avg_productivity}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div className="space-y-4">
                {filteredReports.length === 0 ? (
                  <div className="bg-white rounded-lg shadow-md p-8 text-center border border-slate-200">
                    <Users className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600">No reports for selected filters</p>
                  </div>
                ) : (
                  filteredReports.map((report) => (
                    <div key={report.id} className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-800">{report.employee_name}</h3>
                          <p className="text-sm text-slate-500">
                            {report.department_name} • {report.role} • {new Date(report.reported_at).toLocaleTimeString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(report.current_status)}`}>
                            {report.current_status}
                          </span>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getProductivityColor(report.ai_productivity_score)}`}>
                            Score: {report.ai_productivity_score}
                          </span>
                        </div>
                      </div>

                      <p className="text-slate-700 mb-4">{report.report_text}</p>

                      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200">
                        <div>
                          <p className="text-xs text-slate-500">AI-Generated Progress (Non-Editable)</p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-slate-700 rounded-full"
                                style={{ width: `${report.progress_percentage}%` }}
                              />
                            </div>
                            <span className="text-sm font-semibold text-slate-700">{report.progress_percentage}%</span>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Sentiment</p>
                          <div className={`mt-1 px-3 py-1 rounded-full text-xs font-semibold inline-block ${getSentimentBg(report.ai_sentiment)} ${getSentimentColor(report.ai_sentiment)}`}>
                            {report.ai_sentiment}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">Productivity</p>
                          <div className="mt-1">
                            <div className={`w-16 h-16 rounded-full border-4 ${getProductivityColor(report.ai_productivity_score).replace('text-', 'border-')} flex items-center justify-center`}>
                              <span className={`text-lg font-bold ${getProductivityColor(report.ai_productivity_score).split(' ')[0]}`}>
                                {report.ai_productivity_score}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Issues Tab */}
            {activeTab === 'issues' && (
              <div className="space-y-4">
                {filteredIssues.length === 0 ? (
                  <div className="bg-white rounded-lg shadow-md p-8 text-center border border-slate-200">
                    <AlertTriangle className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600">No active issues</p>
                  </div>
                ) : (
                  filteredIssues.map((issue) => (
                    <div key={issue.id} className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-800">{issue.employee_name}</h3>
                          <p className="text-sm text-slate-600 mt-1">{issue.department_name} • {issue.project_name} • {issue.task_title}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getSeverityColor(issue.severity)}`}>
                          {issue.severity.toUpperCase()}
                        </span>
                      </div>

                      <h4 className="font-semibold text-slate-800 mb-2">{issue.issue_title}</h4>

                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-xs text-slate-500">Status</p>
                          <p className="text-sm font-medium text-slate-700 mt-1">{issue.status}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Time Extension</p>
                          <p className="text-sm font-medium text-slate-700 mt-1 flex items-center gap-1">
                            <Clock className="h-4 w-4 text-amber-600" />
                            {issue.time_extension_minutes} min
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Reported</p>
                          <p className="text-sm font-medium text-slate-700 mt-1">
                            {new Date(issue.reported_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Analytics Tab */}
            {activeTab === 'charts' && (
              <div className="flex flex-col gap-6">
                <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">Productivity Distribution</h3>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-teal-600">
                        {filteredReports.filter(r => r.ai_productivity_score >= 80).length}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">Excellent (80-100)</p>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-indigo-600">
                        {filteredReports.filter(r => r.ai_productivity_score >= 60 && r.ai_productivity_score < 80).length}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">Good (60-79)</p>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-amber-600">
                        {filteredReports.filter(r => r.ai_productivity_score >= 40 && r.ai_productivity_score < 60).length}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">Fair (40-59)</p>
                    </div>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-red-600">
                        {filteredReports.filter(r => r.ai_productivity_score < 40).length}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">Needs Attention (&lt;40)</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4">Status Breakdown</h3>
                  <div className="grid grid-cols-5 gap-4">
                    {['working', 'completed', 'stuck', 'blocked', 'idle'].map((status) => (
                      <div key={status} className="text-center">
                        <div className="text-3xl font-bold text-slate-700">
                          {filteredReports.filter(r => r.current_status === status).length}
                        </div>
                        <p className="text-xs text-slate-600 mt-1 capitalize">{status}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VPAIMonitoring;
