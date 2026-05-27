import { CheckSquare, AlertCircle } from 'lucide-react';
import type { Task } from '../../../../types';

interface TaskListProps {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  onViewAll: () => void;
}

export function TaskList({ tasks, isLoading, error, onViewAll }: TaskListProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Recent Tasks</h2>
          <p className="text-sm text-gray-500 mt-1">Your recent assigned tasks</p>
        </div>
        <button
          onClick={onViewAll}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          View All →
        </button>
      </div>

      {isLoading ? (
        <TaskSkeleton />
      ) : error ? (
        <ErrorMessage message={error} />
      ) : tasks.length > 0 ? (
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <CheckSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No pending tasks</p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Internal sub-components
// ---------------------------------------------------------------------------

function TaskRow({ task }: { task: Task }) {
  const statusClass =
    task.status === 'completed'  ? 'bg-green-100 text-green-700'  :
    task.status === 'in_progress' ? 'bg-blue-100  text-blue-700'  :
                                    'bg-yellow-100 text-yellow-700';

  return (
    <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
      <div className="mt-1">
        <CheckSquare
          className={`w-5 h-5 ${task.status === 'completed' ? 'text-green-600' : 'text-gray-400'}`}
        />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-gray-900 truncate">{task.title}</h3>
        <p className="text-sm text-gray-500 mt-0.5">{task.description}</p>
        <div className="flex items-center gap-2 mt-2">
          <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${statusClass}`}>
            {task.status?.replace('_', ' ').toUpperCase()}
          </span>
          {task.dueDate && (
            <span className="text-xs text-gray-500">
              Due: {new Date(task.dueDate).toLocaleDateString('en-IN')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-20 bg-gray-100 rounded-lg" />
      ))}
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="py-8 text-center">
      <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
      <p className="text-sm text-red-600">{message}</p>
    </div>
  );
}
