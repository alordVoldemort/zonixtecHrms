import { useState, useMemo, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { ListTodo, RefreshCw } from 'lucide-react';
import type { Task, UserRole } from '../../../types';
import { useTasks } from '../hooks';
import { computeCounts, buildFilterTabs } from '../../../utils/taskUtils';
import type { FilterStatus } from '../../../utils/taskUtils';
import TaskStats from '../components/tasks/TaskStats';
import TaskFilters from '../components/tasks/TaskFilters';
import TaskList from '../components/tasks/TaskList';
import TaskRemarksModal from '../components/tasks/TaskRemarksModal';

const TasksPage = () => {
  const { user } = useAuthStore();
  const { tasks, isLoading, updatingId, fetchTasks, quickUpdate, handleUpdateFromModal } = useTasks();

  const [activeFilter, setActiveFilter]   = useState<FilterStatus>('all');
  const [selectedTask, setSelectedTask]   = useState<Task | null>(null);
  const [isDetailOpen, setIsDetailOpen]   = useState(false);
  const [remarks, setRemarks]             = useState('');
  const [expandedId, setExpandedId]       = useState<number | null>(null);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const counts        = useMemo(() => computeCounts(tasks), [tasks]);
  const tabs          = useMemo(() => buildFilterTabs(counts), [counts]);
  const filteredTasks = useMemo(
    () => (activeFilter === 'all' ? tasks : tasks.filter(t => t.status === activeFilter)),
    [tasks, activeFilter],
  );

  const handleOpenModal = (task: Task) => {
    setSelectedTask(task);
    setRemarks('');
    setIsDetailOpen(true);
  };

  const handleSave = () => {
    if (!selectedTask) return;
    handleUpdateFromModal(selectedTask, remarks, () => setIsDetailOpen(false));
  };

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
      <div className="flex flex-col gap-5">

        {/* ── Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <ListTodo className="w-6 h-6" /> My Tasks
              </h1>
              <p className="mt-1 text-indigo-100 text-sm">Track and manage your assigned tasks</p>
            </div>
            <button
              onClick={fetchTasks}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-medium transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <TaskStats counts={counts} onFilterChange={setActiveFilter} />
        <TaskFilters tabs={tabs} activeFilter={activeFilter} onFilterChange={setActiveFilter} />
        <TaskList
          tasks={filteredTasks}
          isLoading={isLoading}
          activeFilter={activeFilter}
          expandedId={expandedId}
          updatingId={updatingId}
          onExpand={setExpandedId}
          onQuickUpdate={quickUpdate}
          onOpenModal={handleOpenModal}
        />
      </div>

      <TaskRemarksModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        task={selectedTask}
        remarks={remarks}
        setRemarks={setRemarks}
        updatingId={updatingId}
        onQuickUpdate={quickUpdate}
        onSave={handleSave}
      />
    </DashboardLayout>
  );
};

export default TasksPage;