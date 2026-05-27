import { useState, useCallback } from 'react';
import { taskService } from '../services';
import { getErrorMessage } from '../../../utils/errorHandler';
import { mapTask } from '../../../utils/taskUtils';
import type { Task, TaskStatus } from '../../../types';
import type { RawTaskRecord } from '../../../utils/taskUtils';

export interface UseTasksReturn {
  tasks: Task[];
  isLoading: boolean;
  updatingId: number | null;
  error: string;
  fetchTasks: () => Promise<void>;
  quickUpdate: (task: Task, nextStatus: TaskStatus, e?: React.MouseEvent) => Promise<void>;
  handleUpdateFromModal: (task: Task, remarks: string, onSuccess: () => void) => Promise<void>;
}

export function useTasks(): UseTasksReturn {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await taskService.getMyTasks({ limit: 100 });
      if (response.success && response.data) {
        const raw = Array.isArray(response.data)
          ? response.data
          : ((response.data as unknown as { items?: RawTaskRecord[] }).items ?? []);
        setTasks(raw.map((t: RawTaskRecord) => mapTask(t)));
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load tasks'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const quickUpdate = useCallback(
    async (task: Task, nextStatus: TaskStatus, e?: React.MouseEvent) => {
      e?.stopPropagation();
      setUpdatingId(task.id);
      try {
        const res = await taskService.updateTaskStatus(task.id, { status: nextStatus });
        if (res.success) {
          setTasks(prev =>
            prev.map(t => (t.id === task.id ? { ...t, status: nextStatus } : t)),
          );
        }
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to update task status'));
      } finally {
        setUpdatingId(null);
      }
    },
    [],
  );

  const handleUpdateFromModal = useCallback(
    async (task: Task, remarks: string, onSuccess: () => void) => {
      setUpdatingId(task.id);
      try {
        const res = await taskService.updateTaskStatus(task.id, {
          status: task.status,
          remarks: remarks || undefined,
        });
        if (res.success) {
          await fetchTasks();
          onSuccess();
        }
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to save remarks'));
      } finally {
        setUpdatingId(null);
      }
    },
    [fetchTasks],
  );

  return {
    tasks,
    isLoading,
    updatingId,
    error,
    fetchTasks,
    quickUpdate,
    handleUpdateFromModal,
  };
}
