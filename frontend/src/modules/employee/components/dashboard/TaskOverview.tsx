import { Card, Badge } from '../../../../components/ui';
import { CheckSquare, Clock, AlertCircle } from 'lucide-react';
import type { Task } from '../../../../types';

interface TaskOverviewProps {
  tasks: Task[];
  onViewAll?: () => void;
}

const TaskOverview = ({ tasks, onViewAll }: TaskOverviewProps) => {
  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'warning' | 'info' | 'success' | 'danger'> = {
      pending: 'warning',
      in_progress: 'info',
      completed: 'success',
      overdue: 'danger',
    };
    return variants[status] || 'default';
  };

  const getPriorityIcon = (priority: string) => {
    if (priority === 'high') return <AlertCircle className="h-4 w-4 text-red-500" />;
    if (priority === 'medium') return <Clock className="h-4 w-4 text-yellow-500" />;
    return <CheckSquare className="h-4 w-4 text-green-500" />;
  };

  return (
    <Card
      title="Task Overview"
      action={
        onViewAll && (
          <button onClick={onViewAll} className="text-sm text-blue-600 hover:underline">
            View All
          </button>
        )
      }
    >
      <div className="space-y-4">
        {tasks.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No tasks assigned</p>
        ) : (
          tasks.slice(0, 5).map((task) => (
            <div
              key={task.id}
              className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {getPriorityIcon(task.priority)}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Due: {new Date(task.dueDate).toLocaleDateString('en-IN')}
                </p>
              </div>
              <Badge variant={getStatusBadge(task.status)}>
                {task.status.replace('_', ' ')}
              </Badge>
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

export default TaskOverview;
