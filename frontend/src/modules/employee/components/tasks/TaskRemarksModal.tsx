import { Play, CheckCheck } from 'lucide-react';
import { Modal, Badge, Button } from '../../../../components/ui';
import { STATUS_META } from '../../../../utils/taskUtils';
import ProgressStepper from './ProgressStepper';
import type { Task, TaskStatus } from '../../../../types';

interface TaskRemarksModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  remarks: string;
  setRemarks: (value: string) => void;
  updatingId: number | null;
  onQuickUpdate: (task: Task, nextStatus: TaskStatus) => void;
  onSave: () => void;
}

const TaskRemarksModal = ({
  isOpen,
  onClose,
  task,
  remarks,
  setRemarks,
  updatingId,
  onQuickUpdate,
  onSave,
}: TaskRemarksModalProps) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Add Remarks" size="md">
    {task && (
      <div className="flex flex-col gap-5">
        {/* Task summary */}
        <div className={`p-4 rounded-xl border ${STATUS_META[task.status]?.border ?? 'border-gray-200'} ${STATUS_META[task.status]?.bg ?? 'bg-gray-50'}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900">{task.title}</p>
              <p className="text-sm text-gray-500 mt-0.5">
                Due: {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
            <Badge variant={STATUS_META[task.status]?.badge ?? 'warning'}>
              {STATUS_META[task.status]?.label ?? task.status}
            </Badge>
          </div>
        </div>

        {/* Progress stepper */}
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Task Progress</p>
          <ProgressStepper status={task.status} />
        </div>

        {/* Quick update */}
        {task.status !== 'completed' && (
          <div className="flex flex-wrap gap-2">
            {task.status === 'pending' && (
              <button
                disabled={updatingId === task.id}
                onClick={() => onQuickUpdate(task, 'in_progress')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <Play className="w-4 h-4" /> Start Task
              </button>
            )}
            {(task.status === 'in_progress' || task.status === 'overdue') && (
              <button
                disabled={updatingId === task.id}
                onClick={() => onQuickUpdate(task, 'completed')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <CheckCheck className="w-4 h-4" /> Mark as Completed
              </button>
            )}
          </div>
        )}

        {/* Remarks */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Remarks <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
            rows={3}
            placeholder="Add any notes, blockers, or comments…"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Close
          </Button>
          <Button onClick={onSave} isLoading={updatingId === task.id} className="flex-1">
            Save Remarks
          </Button>
        </div>
      </div>
    )}
  </Modal>
);

export default TaskRemarksModal;
