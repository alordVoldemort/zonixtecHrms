import { CheckSquare, RefreshCw } from 'lucide-react';
import TaskCard from './TaskCard';
import type { Task, TaskStatus } from '../../../../types';
import type { FilterStatus } from '../../../../utils/taskUtils';

interface TaskListProps {
  tasks: Task[];
  isLoading: boolean;
  activeFilter: FilterStatus;
  expandedId: number | null;
  updatingId: number | null;
  onExpand: (id: number | null) => void;
  onQuickUpdate: (task: Task, nextStatus: TaskStatus) => void;
  onOpenModal: (task: Task) => void;
}

const TaskList = ({
  tasks,
  isLoading,
  activeFilter,
  expandedId,
  updatingId,
  onExpand,
  onQuickUpdate,
  onOpenModal,
}: TaskListProps) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-10 text-center">
        <RefreshCw className="w-8 h-8 text-indigo-400 mx-auto animate-spin mb-3" />
        <p className="text-gray-500 text-sm">Loading your tasks…</p>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
        <CheckSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500 font-medium">No tasks found</p>
        <p className="text-gray-400 text-sm mt-1">
          {activeFilter !== 'all'
            ? 'Try switching to a different filter.'
            : 'You have no tasks assigned yet.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map(task => (
        <TaskCard
          key={task.id}
          task={task}
          isExpanded={expandedId === task.id}
          updatingId={updatingId}
          onExpand={onExpand}
          onQuickUpdate={onQuickUpdate}
          onOpenModal={onOpenModal}
        />
      ))}
    </div>
  );
};

export default TaskList;
