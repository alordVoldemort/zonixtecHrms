import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, AlertTriangle, Clock, Activity, RefreshCw, Loader2, Plus, FolderKanban, ArrowRight } from 'lucide-react';
import { aiAssistantService } from '../../../services/aiAssistantService';
import { projectService } from '../../../services';
import { DashboardLayout } from '../../../components/layout';
import { useNavigate } from 'react-router-dom';
import type { Project } from '../../../types';

interface EmployeeReport {
  id: number;
  user_id: number;
  employee_name: string;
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
  task_title: string;
  issue_title: string;
  severity: string;
  status: string;
  time_extension_minutes: number;
  reported_at: string;
}

const AIMonitoringDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [reports, setReports] = useState<EmployeeReport[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeTab, setActiveTab] = useState<'overview' | 'reports' | 'issues'>('overview');

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [reportsRes, issuesRes, projectsRes] = await Promise.all([
        aiAssistantService.getReportsOverview({ date: selectedDate }),
        aiAssistantService.getAllIssues(),
        projectService.getProjects({ status: 'active' }),
      ]);

      if (reportsRes.success && reportsRes.data) {
        setReports(reportsRes.data);
      }

      if (issuesRes.success && issuesRes.data) {
        setIssues(issuesRes.data);
      }

      if (projectsRes.success && projectsRes.data) {
        setProjects(projectsRes.data.items || []);
      }
    } catch (error) {
      // Failed to load data
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate statistics
  const totalReports = reports.length;
  const avgProductivity = reports.length > 0
    ? (reports.reduce((sum, r) => sum + r.ai_productivity_score, 0) / reports.length).toFixed(1)
    : '0';
  const employeesStuck = reports.filter(r => r.current_status === 'stuck' || r.current_status === 'blocked').length;
  const activeIssues = issues.filter(i => i.status !== 'resolved' && i.status !== 'cancelled').length;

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
    <DashboardLayout role="manager" title="AI Monitoring">
      <div className="flex flex-col gap-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">AI Monitoring Dashboard</h1>
            <p className="text-slate-600 mt-1">Real-time team productivity insights & AI-powered project tracking</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/manager/projects')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition flex items-center gap-2"
            >
              <FolderKanban className="h-4 w-4" />
              Manage Projects
            </button>
            <button
              onClick={loadData}
              className="bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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

        {/* Date Selection */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">Select Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-slate-200">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                activeTab === 'overview'
                  ? 'border-slate-700 text-slate-800'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              Projects Overview ({projects.length})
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
                {projects.length === 0 ? (
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg shadow-md p-12 text-center border-2 border-dashed border-indigo-300">
                    <FolderKanban className="h-16 w-16 text-indigo-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-slate-800 mb-2">No Active Projects Found</h3>
                    <p className="text-slate-600 mb-6 max-w-md mx-auto">
                      Get started by creating your first project. Once created, you can use AI to automatically assign teams, 
                      generate tasks, and monitor employee progress in real-time.
                    </p>
                    <div className="flex gap-3 justify-center">
                      <button
                        onClick={() => navigate('/manager/projects')}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition flex items-center gap-2"
                      >
                        <Plus className="h-5 w-5" />
                        Create Your First Project
                      </button>
                    </div>
                    <div className="mt-8 bg-white rounded-lg p-6 max-w-2xl mx-auto text-left">
                      <h4 className="font-semibold text-slate-800 mb-3">🤖 What happens after you create a project?</h4>
                      <ul className="space-y-2 text-sm text-slate-600">
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">1.</span>
                          <span><strong>AI Team Assignment:</strong> AI automatically finds and assigns the best team lead and members based on skills and availability</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">2.</span>
                          <span><strong>AI Task Generation:</strong> AI creates a complete task breakdown and schedule for the project</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">3.</span>
                          <span><strong>Auto-Monitoring:</strong> AI bot prompts employees every 2 hours for progress updates</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-indigo-600 font-bold">4.</span>
                          <span><strong>Real-Time Insights:</strong> View all reports, issues, and productivity scores right here in this dashboard</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg shadow-md p-6 border border-indigo-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-indigo-900 mb-1">🎯 Active AI-Monitored Projects</h3>
                          <p className="text-sm text-indigo-700">
                            These projects are being automatically monitored by AI. Employees receive prompts every 2 hours to report their progress.
                          </p>
                        </div>
                        <button
                          onClick={() => navigate('/manager/projects')}
                          className="bg-white hover:bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 border border-indigo-300"
                        >
                          <Plus className="h-4 w-4" />
                          New Project
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {projects.map((project) => (
                        <div key={project.id} className="bg-white rounded-lg shadow-md p-5 border border-slate-200 hover:shadow-lg transition">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                {project.code}
                              </span>
                              <h3 className="font-semibold text-slate-800 text-lg mt-1">{project.name}</h3>
                            </div>
                          </div>

                          {project.description && (
                            <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                              {project.description}
                            </p>
                          )}

                          {/* Progress Bar */}
                          <div className="mb-4">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-slate-500">Progress</span>
                              <span className="font-medium">
                                {project.completedTasks || 0}/{project.totalTasks || 0} tasks
                              </span>
                            </div>
                            <div className="w-full bg-slate-200 rounded-full h-2">
                              <div 
                                className="bg-indigo-600 rounded-full h-2 transition-all"
                                style={{ 
                                  width: `${project.totalTasks ? ((project.completedTasks || 0) / project.totalTasks) * 100 : 0}%` 
                                }}
                              />
                            </div>
                          </div>

                          {/* Meta Info */}
                          <div className="flex items-center justify-between text-sm text-slate-500 mb-4">
                            <div className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              <span>{project.teamCount || 0} members</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              <span>{project.endDate ? new Date(project.endDate).toLocaleDateString() : 'No deadline'}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => navigate('/manager/projects')}
                            className="w-full bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium transition flex items-center justify-center gap-2"
                          >
                            View Details
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div className="space-y-4">
                {reports.length === 0 ? (
                  <div className="bg-white rounded-lg shadow-md p-8 text-center border border-slate-200">
                    <Users className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600">No reports for selected date</p>
                  </div>
                ) : (
                  reports.map((report) => (
                    <div key={report.id} className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold text-slate-800">{report.employee_name}</h3>
                          <p className="text-sm text-slate-500">
                            {new Date(report.reported_at).toLocaleTimeString()}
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
                          <p className="text-xs text-slate-500">Progress</p>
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
                {issues.filter(i => i.status !== 'resolved' && i.status !== 'cancelled').length === 0 ? (
                  <div className="bg-white rounded-lg shadow-md p-8 text-center border border-slate-200">
                    <AlertTriangle className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600">No active issues</p>
                  </div>
                ) : (
                  issues
                    .filter(i => i.status !== 'resolved' && i.status !== 'cancelled')
                    .map((issue) => (
                      <div key={issue.id} className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-slate-800">{issue.employee_name}</h3>
                            <p className="text-sm text-slate-600 mt-1">{issue.task_title}</p>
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
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AIMonitoringDashboard;
