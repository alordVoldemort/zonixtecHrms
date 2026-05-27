import React, { useState } from 'react';
import { Users, Calendar, Zap, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { aiAssistantService } from '../../services/aiAssistantService';

interface ProjectAutomationProps {
  projectId: number;
  onSuccess?: () => void;
}

const ProjectAutomation: React.FC<ProjectAutomationProps> = ({ projectId, onSuccess }) => {
  const [isAssigning, setIsAssigning] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [assignmentResult, setAssignmentResult] = useState<any>(null);
  const [scheduleResult, setScheduleResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAutoAssignTeam = async () => {
    setIsAssigning(true);
    setError(null);
    try {
      const response = await aiAssistantService.autoAssignTeam(projectId);
      if (response.success) {
        setAssignmentResult(response.data);
        if (onSuccess) onSuccess();
      } else {
        setError(response.message || 'Failed to auto-assign team');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to auto-assign team');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleAutoSchedule = async () => {
    setIsScheduling(true);
    setError(null);
    try {
      const response = await aiAssistantService.autoScheduleTasks(projectId);
      if (response.success) {
        setScheduleResult(response.data);
        if (onSuccess) onSuccess();
      } else {
        setError(response.message || 'Failed to auto-schedule tasks');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to auto-schedule tasks');
    } finally {
      setIsScheduling(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-red-800">Error</h4>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Auto-Assign Team */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 rounded-lg p-3">
              <Users className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Auto-Assign Team</h3>
              <p className="text-sm text-slate-600 mt-1">
                AI will automatically find and assign the best team lead and members based on:
              </p>
              <ul className="text-xs text-slate-500 mt-2 space-y-1 ml-4 list-disc">
                <li>Department expertise</li>
                <li>Current workload</li>
                <li>Past performance</li>
                <li>Availability</li>
              </ul>
            </div>
          </div>
        </div>

        {assignmentResult ? (
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="h-5 w-5 text-teal-600" />
              <h4 className="font-semibold text-teal-900">Team Assigned Successfully!</h4>
            </div>
            <div className="space-y-2 text-sm text-teal-800">
              <p><strong>Team Lead:</strong> {assignmentResult.team_lead?.name || 'Not assigned'}</p>
              {assignmentResult.team_members && assignmentResult.team_members.length > 0 && (
                <div>
                  <strong>Team Members ({assignmentResult.team_members.length}):</strong>
                  <ul className="ml-4 mt-1 space-y-1">
                    {assignmentResult.team_members.map((member: any, idx: number) => (
                      <li key={idx}>• {member.name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <button
            onClick={handleAutoAssignTeam}
            disabled={isAssigning}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isAssigning ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Assigning Team...
              </>
            ) : (
              <>
                <Zap className="h-5 w-5" />
                Auto-Assign Team
              </>
            )}
          </button>
        )}
      </div>

      {/* Auto-Schedule Tasks */}
      <div className="bg-white rounded-lg shadow-md p-6 border border-slate-200">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-teal-100 rounded-lg p-3">
              <Calendar className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Auto-Schedule Tasks</h3>
              <p className="text-sm text-slate-600 mt-1">
                AI will automatically create an optimal daily schedule for all tasks:
              </p>
              <ul className="text-xs text-slate-500 mt-2 space-y-1 ml-4 list-disc">
                <li>Even workload distribution</li>
                <li>Respects task dependencies</li>
                <li>Considers priority levels</li>
                <li>Skips weekends automatically</li>
                <li>Schedules until project completion</li>
              </ul>
            </div>
          </div>
        </div>

        {scheduleResult ? (
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="h-5 w-5 text-teal-600" />
              <h4 className="font-semibold text-teal-900">Tasks Scheduled Successfully!</h4>
            </div>
            <div className="space-y-2 text-sm text-teal-800">
              <p><strong>Total Tasks:</strong> {scheduleResult.total_tasks || 0}</p>
              <p><strong>Total Days:</strong> {scheduleResult.working_days || 0}</p>
              <p><strong>Schedule Created:</strong> {scheduleResult.schedule_entries || 0} entries</p>
            </div>
          </div>
        ) : (
          <button
            onClick={handleAutoSchedule}
            disabled={isScheduling || !assignmentResult}
            className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isScheduling ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Scheduling Tasks...
              </>
            ) : (
              <>
                <Zap className="h-5 w-5" />
                Auto-Schedule Tasks
              </>
            )}
          </button>
        )}

        {!assignmentResult && (
          <p className="text-xs text-slate-500 mt-2">
            * Please assign team first before scheduling tasks
          </p>
        )}
      </div>

      {/* Info Box */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-indigo-800">
            <p className="font-semibold mb-2"> How AI Automation Works:</p>
            <ol className="space-y-2 ml-4 list-decimal">
              <li><strong>Auto-Assign Team:</strong> AI analyzes department skills, workload, and performance to assign the best team lead and members</li>
              <li><strong>Auto-Schedule Tasks:</strong> AI creates an optimized daily schedule distributed across the project timeline</li>
              <li><strong>Auto-Monitor Progress (Every 2 Hours):</strong> AI Bot automatically reminds ALL assigned employees to submit progress updates every 2 hours</li>
              <li><strong>AI Progress Calculation:</strong> Progress is calculated automatically based on task completion (employees cannot edit)</li>
              <li><strong>Issue Tracking:</strong> Employees can report issues and AI provides automatic time extensions</li>
              <li><strong>Real-Time Dashboard:</strong> View all progress reports and issues in AI Monitoring Dashboard</li>
            </ol>
            <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded">
              <p className="text-xs text-amber-800">
                <strong> Note:</strong> Once team is assigned, AI Bot will automatically prompt employees every 2 hours for updates. This ensures continuous real-time monitoring without manual intervention.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectAutomation;
