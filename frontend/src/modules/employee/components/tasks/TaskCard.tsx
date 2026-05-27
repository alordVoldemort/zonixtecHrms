import { AlertCircle, CheckCheck, Play, RefreshCw, CalendarDays, User, ChevronDown, ChevronUp } from 'lucide-react';
import { Badge } from '../../../../components/ui';
import { STATUS_META, PRIORITY_META, isOverdue } from '../../../../utils/taskUtils';
import ProgressStepper from './ProgressStepper';
import type { Task, TaskStatus } from '../../../../types';

interface TaskCardProps {
  task: Task;
  isExpanded: boolean;
  updatingId: number | null;
  onExpand: (id: number | null) => void;
  onQuickUpdate: (task: Task, nextStatus: TaskStatus) => void;
  onOpenModal: (task: Task) => void;
}

const TaskCard = ({ task, isExpanded, updatingId, onExpand, onQuickUpdate, onOpenModal }: TaskCardProps) => {
  const meta    = STATUS_META[task.status] ?? STATUS_META.pending;
  const pmeta   = PRIORITY_META[task.priority] ?? PRIORITY_META.medium;
  const overdue = isOverdue(task);
  const busy    = updatingId === task.id;

  return (
    <div
      className={`bg-white rounded-xl border border-gray-100 border-l-4 ${meta.border} shadow-sm hover:shadow-md transition-all duration-200 ${overdue ? 'ring-1 ring-red-200' : ''}`}
    >
      {/* ── Card Header ── */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3">

          {/* Left: title + badges */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-snug">{task.title}</h3>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${pmeta.cls}`}>{pmeta.label}</span>
              {overdue && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                  <AlertCircle className="w-3 h-3" /> Overdue
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-gray-500 line-clamp-2">{task.description}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" />
                Due {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              {(task.creatorFirstName || task.creatorLastName) && (
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  {task.creatorFirstName} {task.creatorLastName}
                </span>
              )}
            </div>
          </div>

          {/* Right: status badge + quick actions */}
          <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 flex-shrink-0">
            <Badge variant={meta.badge}>{meta.label}</Badge>

            <div className="flex items-center gap-1.5">
              {task.status === 'pending' && (
                <button
                  disabled={busy}
                  onClick={() => onQuickUpdate(task, 'in_progress')}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors disabled:opacity-50"
                  title="Mark as In Progress"
                >
                  {busy ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                  <span className="hidden xs:inline">Start</span>
                </button>
              )}
              {(task.status === 'in_progress' || task.status === 'overdue') && (
                <button
                  disabled={busy}
                  onClick={() => onQuickUpdate(task, 'completed')}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition-colors disabled:opacity-50"
                  title="Mark as Completed"
                >
                  {busy ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCheck className="w-3 h-3" />}
                  <span className="hidden xs:inline">Complete</span>
                </button>
              )}
              <button
                onClick={() => onExpand(isExpanded ? null : task.id)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600 text-xs font-semibold transition-colors"
              >
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                <span className="hidden xs:inline">Details</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Expanded Detail Panel ── */}
      {isExpanded && (
        <div className="border-t border-gray-100 px-4 sm:px-5 py-4 bg-gray-50/60 rounded-b-xl">
          {/* Progress stepper */}
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Progress</p>
            <ProgressStepper status={task.status} />
          </div>

          {/* Description full */}
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Description</p>
            <p className="text-sm text-gray-700 leading-relaxed">{task.description}</p>
          </div>

          {/* Action buttons */}
          {task.status !== 'completed' && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
              {task.status === 'pending' && (
                <button
                  disabled={busy}
                  onClick={() => onQuickUpdate(task, 'in_progress')}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 shadow-sm"
                >
                  {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  Start Task
                </button>
              )}
              {(task.status === 'in_progress' || task.status === 'overdue') && (
                <button
                  disabled={busy}
                  onClick={() => onQuickUpdate(task, 'completed')}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 shadow-sm"
                >
                  {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
                  Mark as Completed
                </button>
              )}
              <button
                onClick={() => onOpenModal(task)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-gray-50 border border-gray-300 text-gray-700 text-sm font-semibold transition-colors shadow-sm"
              >
                Add Remarks
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskCard;
