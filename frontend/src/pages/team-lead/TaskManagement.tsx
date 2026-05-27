import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Button, Badge, Modal, Input, Select, EmptyState } from '../../components/ui';
import { taskService, employeeService } from '../../services';
import { getProfilePhotoUrl } from '../../services/profileService';
import { 
  Plus,
  CheckSquare,
  User,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw,
  XCircle,
  Trash2,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';

interface Task {
  id: number;
  title: string;
  description: string;
  assigned_to: number;
  assigned_first_name: string;
  assigned_last_name: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  due_date: string;
  created_at: string;
}

interface TeamMember {
  id: number;
  first_name: string;
  last_name: string;
  employee_id: string;
}

export const TaskManagement: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assigned_to: '',
    priority: 'medium',
    due_date: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchData = async (showRefresh = false) => {
    if (showRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // Fetch tasks created by the team lead
      const tasksRes = await taskService.getTeamTasks();
      if (tasksRes.success && Array.isArray(tasksRes.data)) {
        setTasks(tasksRes.data);
      }

      // Fetch team members - API returns snake_case
      const teamRes = await employeeService.getTeamMembers();
      
      if (teamRes.success && teamRes.data) {
        const teamData: unknown[] = Array.isArray(teamRes.data) ? teamRes.data : [];
        const mappedTeam: TeamMember[] = teamData.map((m) => {
          const member = m as Record<string, unknown>;
          return {
            id: member.id as number,
            first_name: member.first_name as string,
            last_name: member.last_name as string,
            employee_id: member.employee_id as string
          };
        });
        setTeamMembers(mappedTeam);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load tasks');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchData(true);
  };

  const handleCreateTask = async () => {
    if (!newTask.title || !newTask.description || !newTask.assigned_to || !newTask.due_date) {
      setError('Please fill in all required fields');
      return;
    }

    // Frontend validation
    if (newTask.title.length < 5) {
      setError('Title must be at least 5 characters');
      return;
    }
    if (newTask.description.length < 10) {
      setError('Description must be at least 10 characters');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await taskService.createTask({
        title: newTask.title,
        description: newTask.description,
        assignedTo: parseInt(newTask.assigned_to),
        priority: newTask.priority,
        dueDate: newTask.due_date
      });

      if (response.success) {
        setSuccessMessage('Task created successfully!');
        setIsModalOpen(false);
        setNewTask({ title: '', description: '', assigned_to: '', priority: 'medium', due_date: '' });
        fetchData(true);
      } else {
        setError(response.message || 'Failed to create task');
      }
    } catch (err: unknown) {
      const e = err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } };
      if (e?.response?.data?.errors) {
        const errorMessages = Object.values(e.response.data.errors).flat().join('. ');
        setError(errorMessages || 'Validation failed');
      } else {
        setError(e?.response?.data?.message || 'Failed to create task. Make sure the employee is assigned to your team.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      const response = await taskService.deleteTask(taskId);
      if (response.success) {
        setSuccessMessage('Task deleted successfully!');
        setTasks(tasks.filter(t => t.id !== taskId));
      } else {
        setError(response.message || 'Failed to delete task');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to delete task');
    }
  };

  const handleViewTask = (task: Task) => {
    setSelectedTask(task);
    setIsDetailModalOpen(true);
  };

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, 'success' | 'warning' | 'info' | 'danger'> = {
      low: 'info',
      medium: 'warning',
      high: 'danger',
      urgent: 'danger'
    };
    return <Badge variant={variants[priority]}>{priority.toUpperCase()}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'info' | 'danger'> = {
      pending: 'warning',
      in_progress: 'info',
      completed: 'success',
      overdue: 'danger'
    };
    const labels: Record<string, string> = {
      pending: 'Pending',
      in_progress: 'In Progress',
      completed: 'Completed',
      overdue: 'Overdue'
    };
    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  const filteredTasks = filter === 'all' 
    ? tasks 
    : tasks.filter(t => t.status === filter);

  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'completed').length
  };

  if (isLoading) {
    return (
      <DashboardLayout role="team_lead" title="Team Tasks">
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
            <p className="text-gray-500">Loading tasks...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="team_lead" title="Team Tasks">
      <div className="flex flex-col gap-6">
        {/* Success Message */}
        {successMessage && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            <p className="text-green-700">{successMessage}</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
            <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-700">
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-orange-600 via-orange-700 to-red-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Team Tasks</h1>
              <p className="mt-1 text-orange-100">Create and manage tasks for your team members</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <Button 
                onClick={() => setIsModalOpen(true)}
                className="bg-white text-orange-600 hover:bg-orange-50 font-medium"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Task
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className={`group relative overflow-hidden rounded-xl bg-white border p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer ${filter === 'all' ? 'border-blue-400 ring-2 ring-blue-100' : 'border-gray-100'}`} onClick={() => setFilter('all')}>
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Tasks</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">{stats.total}</p>
              </div>
              <CheckSquare className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </div>

          <div className={`group relative overflow-hidden rounded-xl bg-white border p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer ${filter === 'pending' ? 'border-yellow-400 ring-2 ring-yellow-100' : 'border-gray-100'}`} onClick={() => setFilter('pending')}>
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-yellow-50 group-hover:bg-yellow-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Pending</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.pending}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </div>

          <div className={`group relative overflow-hidden rounded-xl bg-white border p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer ${filter === 'in_progress' ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-gray-100'}`} onClick={() => setFilter('in_progress')}>
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-indigo-50 group-hover:bg-indigo-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">In Progress</p>
                <p className="text-3xl font-bold text-indigo-600 mt-2">{stats.in_progress}</p>
              </div>
              <Clock className="h-8 w-8 text-indigo-500 opacity-20" />
            </div>
          </div>

          <div className={`group relative overflow-hidden rounded-xl bg-white border p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer ${filter === 'completed' ? 'border-green-400 ring-2 ring-green-100' : 'border-gray-100'}`} onClick={() => setFilter('completed')}>
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Completed</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{stats.completed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </div>
        </div>

        {/* Tasks List */}
        {filteredTasks.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12">
            <EmptyState
              icon={<CheckSquare className="w-12 h-12" />}
              title="No Tasks Found"
              description="Create a new task to get started"
            />
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm divide-y divide-gray-100">
            {filteredTasks.map((task) => (
              <div key={task.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{task.title}</h3>
                      {getPriorityBadge(task.priority)}
                      {getStatusBadge(task.status)}
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-4">{task.description}</p>
                    
                    <div className="flex items-center space-x-6 text-sm">
                      <div className="flex items-center text-gray-600">
                        <User className="w-4 h-4 mr-2 text-gray-400" />
                        <span>{task.assigned_first_name} {task.assigned_last_name}</span>
                      </div>
                      <div className="flex items-center text-gray-600">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        <span>Due: {format(new Date(task.due_date), 'MMM d, yyyy')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => handleViewTask(task)}
                      className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title="View Task"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete Task"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Task Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Create New Task"
        >
          <div className="space-y-4">
            <Input
              label="Task Title"
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              placeholder="Enter task title (min 5 characters)"
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                rows={3}
                placeholder="Enter task description (min 10 characters)"
              />
            </div>

            <Select
              label="Assign To"
              value={newTask.assigned_to}
              onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
              options={
                teamMembers.length > 0 
                  ? [
                      { value: '', label: 'Select team member' },
                      ...teamMembers.map(m => ({
                        value: m.id.toString(),
                        label: `${m.first_name} ${m.last_name} (${m.employee_id})`
                      }))
                    ]
                  : [{ value: '', label: 'No team members found - please assign employees to your team' }]
              }
              required
            />
            {teamMembers.length === 0 && (
              <p className="text-xs text-amber-600 -mt-2">
                Note: No employees are assigned to your team yet. Please contact HR to assign team members.
              </p>
            )}

            <Select
              label="Priority"
              value={newTask.priority}
              onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
              options={[
                { value: 'low', label: 'Low' },
                { value: 'medium', label: 'Medium' },
                { value: 'high', label: 'High' },
                { value: 'urgent', label: 'Urgent' },
              ]}
            />

            <Input
              label="Due Date"
              type="date"
              value={newTask.due_date}
              onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
              min={new Date().toISOString().split('T')[0]}
              required
            />

            <div className="flex justify-end space-x-3 pt-4">
              <Button 
                onClick={() => {
                  setIsModalOpen(false);
                  setNewTask({ title: '', description: '', assigned_to: '', priority: 'medium', due_date: '' });
                }}
                className="border border-gray-300 text-gray-700 hover:bg-gray-50"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleCreateTask}
                disabled={!newTask.title || !newTask.description || !newTask.assigned_to || !newTask.due_date || isSubmitting}
                className="bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Task'
                )}
              </Button>
            </div>
          </div>
        </Modal>

        {/* Task Detail Modal */}
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => {
            setIsDetailModalOpen(false);
            setSelectedTask(null);
          }}
          title="Task Details"
        >
          {selectedTask && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{selectedTask.title}</h3>
                  {getPriorityBadge(selectedTask.priority)}
                  {getStatusBadge(selectedTask.status)}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Description</label>
                <p className="text-gray-900">{selectedTask.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Assigned To</label>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-white text-sm font-medium overflow-hidden">
                      {(selectedTask as any).assigned_profile_photo ? (
                        <img src={getProfilePhotoUrl((selectedTask as any).assigned_profile_photo)!} className="w-full h-full object-cover" />
                      ) : (
                        <>{selectedTask.assigned_first_name?.[0]}{selectedTask.assigned_last_name?.[0]}</>
                      )}
                    </div>
                    <span className="text-gray-900">{selectedTask.assigned_first_name} {selectedTask.assigned_last_name}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Due Date</label>
                  <p className="text-gray-900">{format(new Date(selectedTask.due_date), 'MMMM d, yyyy')}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Created At</label>
                <p className="text-gray-900">{format(new Date(selectedTask.created_at), 'MMMM d, yyyy')}</p>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    setSelectedTask(null);
                  }}
                  className="border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default TaskManagement;
