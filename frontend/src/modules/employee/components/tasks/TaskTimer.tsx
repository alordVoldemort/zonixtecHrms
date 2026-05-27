import { useState, useEffect } from 'react';
import { Play, Clock, StopCircle } from 'lucide-react';
import { Button } from '../../../../components/ui';
import { taskService } from '../../../../services';
import type { ActiveTimer } from '../../../../types';

interface TaskTimerProps {
  taskId: number;
  taskTitle: string;
  onTimeLogged?: (minutes: number) => void;
  compact?: boolean;
}

export const TaskTimer = ({ taskId, taskTitle, onTimeLogged, compact = false }: TaskTimerProps) => {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Check for existing active timer on mount
  useEffect(() => {
    checkActiveTimer();
  }, [taskId]);

  // Timer tick effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    
    if (isRunning && startTime) {
      interval = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, startTime]);

  const checkActiveTimer = async () => {
    try {
      const response = await taskService.getActiveTimer();
      if (response.success && response.data && response.data.taskId === taskId) {
        setIsRunning(true);
        setStartTime(new Date(response.data.startTime));
        setElapsedSeconds(response.data.elapsedMinutes * 60);
      }
    } catch { /* check active timer failed */ }
  };

  const handleStartTimer = async () => {
    try {
      setIsLoading(true);
      const response = await taskService.startTimer(taskId);
      if (response.success && response.data) {
        setIsRunning(true);
        setStartTime(new Date(response.data.started_at));
        setElapsedSeconds(0);
      }
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to start timer';
      alert(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopTimer = async () => {
    try {
      setIsLoading(true);
      const response = await taskService.stopTimer(taskId);
      if (response.success && response.data) {
        setIsRunning(false);
        setStartTime(null);
        if (onTimeLogged) {
          onTimeLogged(response.data.duration_minutes);
        }
        setElapsedSeconds(0);
      }
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to stop timer';
      alert(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        {isRunning ? (
          <>
            <span className="text-sm font-mono text-blue-600 animate-pulse">
              {formatTime(elapsedSeconds)}
            </span>
            <button
              onClick={handleStopTimer}
              disabled={isLoading}
              className="p-1 text-red-500 hover:bg-red-50 rounded"
              title="Stop Timer"
            >
              <StopCircle className="w-4 h-4" />
            </button>
          </>
        ) : (
          <button
            onClick={handleStartTimer}
            disabled={isLoading}
            className="p-1 text-green-500 hover:bg-green-50 rounded"
            title="Start Timer"
          >
            <Play className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg ${isRunning ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'}`}>
      <div className="p-2 rounded-full bg-white shadow-sm">
        <Clock className={`w-5 h-5 ${isRunning ? 'text-blue-600' : 'text-gray-500'}`} />
      </div>
      
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-700">{taskTitle}</p>
        <p className={`text-lg font-mono ${isRunning ? 'text-blue-600' : 'text-gray-500'}`}>
          {formatTime(elapsedSeconds)}
        </p>
      </div>
      
      {isRunning ? (
        <Button
          variant="outline"
          size="sm"
          onClick={handleStopTimer}
          disabled={isLoading}
          className="border-red-300 text-red-600 hover:bg-red-50"
        >
          <StopCircle className="w-4 h-4 mr-1" />
          Stop
        </Button>
      ) : (
        <Button
          size="sm"
          onClick={handleStartTimer}
          disabled={isLoading}
          className="bg-green-600 hover:bg-green-700"
        >
          <Play className="w-4 h-4 mr-1" />
          Start
        </Button>
      )}
    </div>
  );
};

// Floating Timer Widget - Shows active timer globally
export const FloatingTimerWidget = () => {
  const [activeTimer, setActiveTimer] = useState<ActiveTimer | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    checkActiveTimer();
    // Poll for active timer every 30 seconds
    const interval = setInterval(checkActiveTimer, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    
    if (activeTimer) {
      interval = setInterval(() => {
        const startTime = new Date(activeTimer.startTime);
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTimer]);

  const checkActiveTimer = async () => {
    try {
      const response = await taskService.getActiveTimer();
      if (response.success) {
        setActiveTimer(response.data ?? null);
        if (response.data) {
          setElapsedSeconds(response.data.elapsedMinutes * 60);
        }
      }
    } catch { /* check active timer failed */ }
  };

  const handleStopTimer = async () => {
    if (!activeTimer) return;
    
    try {
      setIsLoading(true);
      await taskService.stopTimer(activeTimer.taskId);
      setActiveTimer(null);
      setElapsedSeconds(0);
    } catch { /* stop timer failed */ } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!activeTimer) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-white rounded-lg shadow-lg border border-blue-200 p-4 min-w-[280px]">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-100 rounded-full animate-pulse">
          <Clock className="w-5 h-5 text-blue-600" />
        </div>
        <div className="flex-1">
          <p className="text-sm text-gray-500">Currently tracking</p>
          <p className="font-medium text-gray-800 truncate max-w-[180px]">
            {activeTimer.taskTitle}
          </p>
          <p className="text-xl font-mono text-blue-600">
            {formatTime(elapsedSeconds)}
          </p>
        </div>
        <button
          onClick={handleStopTimer}
          disabled={isLoading}
          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
          title="Stop Timer"
        >
          <StopCircle className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

// Manual Time Entry Modal
interface ManualTimeEntryProps {
  taskId: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ManualTimeEntry = ({ taskId, isOpen, onClose, onSuccess }: ManualTimeEntryProps) => {
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const totalMinutes = (parseInt(hours || '0') * 60) + parseInt(minutes || '0');
    
    if (totalMinutes <= 0) {
      setError('Please enter a valid time');
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await taskService.addTimeEntry(taskId, {
        durationMinutes: totalMinutes,
        description: description || undefined,
        date
      });

      if (response.success) {
        onSuccess?.();
        onClose();
        setHours('');
        setMinutes('');
        setDescription('');
      } else {
        setError(response.message || 'Failed to add time entry');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to add time entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-semibold mb-4">Add Time Entry</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hours
              </label>
              <input
                type="number"
                min="0"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Minutes
              </label>
              <input
                type="number"
                min="0"
                max="59"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="What did you work on?"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Adding...' : 'Add Time'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskTimer;
