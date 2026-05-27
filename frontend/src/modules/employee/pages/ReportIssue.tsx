import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, CheckCircle2, Loader2, Lightbulb } from 'lucide-react';
import { aiAssistantService, type Issue } from '../services/aiAssistantService';
import { taskService } from '../services/taskService';

interface Task {
  id: number;
  title: string;
  project_id: number;
  project_name?: string;
}

const ReportIssue: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showReportForm, setShowReportForm] = useState(false);

  // Form state
  const [selectedTask, setSelectedTask] = useState<number | null>(null);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueType, setIssueType] = useState<'technical' | 'resource' | 'clarification' | 'dependency' | 'personal' | 'other'>('technical');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');

  // Resolution form state
  const [resolvingIssueId, setResolvingIssueId] = useState<number | null>(null);
  const [resolutionDescription, setResolutionDescription] = useState('');
  const [resolutionSteps, setResolutionSteps] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [tasksRes, issuesRes] = await Promise.all([
        taskService.getMyTasks(),
        aiAssistantService.getMyIssues({ status: 'reported,acknowledged,investigating' }),
      ]);

      if (tasksRes.success && tasksRes.data) {
        const tasksData = Array.isArray(tasksRes.data) ? tasksRes.data : (tasksRes.data as any).data || [];
        setTasks(tasksData);
      }

      if (issuesRes.success && issuesRes.data) {
        setMyIssues(issuesRes.data);
      }
    } catch (error) {
      // Failed to load data
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitIssue = async () => {
    if (!selectedTask || !issueTitle.trim() || !issueDescription.trim()) {
      alert('Please fill all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const response = await aiAssistantService.reportIssue({
        task_id: selectedTask,
        issue_title: issueTitle,
        issue_description: issueDescription,
        issue_type: issueType,
        severity: severity,
      });

      if (response.success) {
        alert('Issue reported successfully! Your deadline has been extended.');
        setShowReportForm(false);
        resetForm();
        loadData();
      }
    } catch (error) {
      alert('Failed to report issue. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolveIssue = async () => {
    if (!resolvingIssueId || !resolutionDescription.trim() || !resolutionSteps.trim()) {
      alert('Please fill all required fields');
      return;
    }

    setIsLoading(true);
    try {
      const response = await aiAssistantService.resolveIssue({
        issue_id: resolvingIssueId,
        resolution_description: resolutionDescription,
        resolution_steps: resolutionSteps,
        lessons_learned: lessonsLearned,
      });

      if (response.success) {
        alert('Issue marked as resolved successfully!');
        setResolvingIssueId(null);
        resetResolutionForm();
        loadData();
      }
    } catch (error) {
      alert('Failed to resolve issue. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedTask(null);
    setIssueTitle('');
    setIssueDescription('');
    setIssueType('technical');
    setSeverity('medium');
  };

  const resetResolutionForm = () => {
    setResolutionDescription('');
    setResolutionSteps('');
    setLessonsLearned('');
  };

  const getSeverityColor = (sev: string) => {
    switch (sev) {
      case 'low': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'high': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'reported': return 'bg-slate-100 text-slate-700';
      case 'acknowledged': return 'bg-indigo-100 text-indigo-700';
      case 'investigating': return 'bg-amber-100 text-amber-700';
      case 'resolved': return 'bg-teal-100 text-teal-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getTimeExtensionText = (minutes: number) => {
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    return hours === 1 ? '1 hour' : `${hours} hours`;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white py-8">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl font-bold">Issue Tracker</h1>
          <p className="text-slate-300 mt-2">Report and manage your project blockers</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Action Button */}
        <div className="mb-6">
          <button
            onClick={() => setShowReportForm(!showReportForm)}
            className="bg-slate-700 hover:bg-slate-800 text-white px-6 py-3 rounded-lg font-medium transition flex items-center gap-2"
          >
            <AlertTriangle className="h-5 w-5" />
            Report New Issue
          </button>
        </div>

        {/* Report Form */}
        {showReportForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6 border border-slate-200">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Report Issue</h2>

            <div className="space-y-4">
              {/* Task Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Task <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedTask || ''}
                  onChange={(e) => setSelectedTask(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                >
                  <option value="">Select a task</option>
                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title} {task.project_name && `(${task.project_name})`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Issue Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Issue Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={issueTitle}
                  onChange={(e) => setIssueTitle(e.target.value)}
                  placeholder="Brief title describing the issue"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
              </div>

              {/* Issue Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Detailed description of the issue..."
                  rows={4}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
              </div>

              {/* Issue Type and Severity */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Type</label>
                  <select
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value as any)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="technical">Technical</option>
                    <option value="resource">Resource</option>
                    <option value="clarification">Clarification</option>
                    <option value="dependency">Dependency</option>
                    <option value="personal">Personal</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as any)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                  >
                    <option value="low">Low (30 min extension)</option>
                    <option value="medium">Medium (2 hours extension)</option>
                    <option value="high">High (4 hours extension)</option>
                    <option value="critical">Critical (8 hours extension)</option>
                  </select>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4">
                <button
                  onClick={handleSubmitIssue}
                  disabled={isLoading}
                  className="bg-slate-700 hover:bg-slate-800 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50 transition flex items-center gap-2"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <AlertTriangle className="h-4 w-4" />}
                  Submit Issue
                </button>
                <button
                  onClick={() => {
                    setShowReportForm(false);
                    resetForm();
                  }}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-6 py-2 rounded-lg font-medium transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* My Issues List */}
        <div>
          <h2 className="text-xl font-semibold text-slate-800 mb-4">My Active Issues</h2>

          {isLoading && myIssues.length === 0 ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="h-8 w-8 text-slate-400 animate-spin" />
            </div>
          ) : myIssues.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center border border-slate-200">
              <CheckCircle2 className="h-12 w-12 text-teal-500 mx-auto mb-3" />
              <p className="text-slate-600">No active issues! Keep up the great work.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myIssues.map((issue) => (
                <div key={issue.id} className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800">{issue.issue_title}</h3>
                      <p className="text-sm text-slate-600 mt-1">{issue.issue_description}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getSeverityColor(issue.severity)}`}>
                      {issue.severity.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-slate-500">Status</p>
                      <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-1 ${getStatusColor(issue.status)}`}>
                        {issue.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Type</p>
                      <p className="text-sm font-medium text-slate-700 mt-1">{issue.issue_type}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Time Extension</p>
                      <p className="text-sm font-medium text-slate-700 mt-1 flex items-center gap-1">
                        <Clock className="h-4 w-4 text-amber-600" />
                        {getTimeExtensionText(issue.time_extension_minutes)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Reported</p>
                      <p className="text-sm font-medium text-slate-700 mt-1">
                        {new Date(issue.reported_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {issue.ai_suggested_solution && (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Lightbulb className="h-4 w-4 text-indigo-600" />
                        <p className="text-sm font-semibold text-indigo-900">AI Suggestion</p>
                      </div>
                      <p className="text-sm text-indigo-700">{issue.ai_suggested_solution}</p>
                    </div>
                  )}

                  {resolvingIssueId === issue.id ? (
                    <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                      <h4 className="font-semibold text-slate-800">Resolve Issue</h4>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Resolution Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={resolutionDescription}
                          onChange={(e) => setResolutionDescription(e.target.value)}
                          placeholder="How did you solve this issue?"
                          rows={2}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Resolution Steps <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          value={resolutionSteps}
                          onChange={(e) => setResolutionSteps(e.target.value)}
                          placeholder="Step-by-step solution..."
                          rows={3}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Lessons Learned</label>
                        <textarea
                          value={lessonsLearned}
                          onChange={(e) => setLessonsLearned(e.target.value)}
                          placeholder="What did you learn from this?"
                          rows={2}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={handleResolveIssue}
                          disabled={isLoading}
                          className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition flex items-center gap-2"
                        >
                          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                          Mark as Resolved
                        </button>
                        <button
                          onClick={() => {
                            setResolvingIssueId(null);
                            resetResolutionForm();
                          }}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setResolvingIssueId(issue.id)}
                      className="mt-2 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Resolve Issue
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportIssue;
