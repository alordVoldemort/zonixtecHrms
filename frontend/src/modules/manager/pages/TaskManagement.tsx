import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { taskService, projectService, employeeService } from '../../../services';
import { useAuthStore } from '../../../store';
import {
  ListTodo, LayoutGrid, FolderKanban, Plus, Search, RefreshCw,
  AlertTriangle, CheckCircle2, Clock, AlertCircle, Users, Calendar,
  ChevronDown, ChevronUp, X, Edit2, Trash2,
  Flag, User, Loader2, CheckCircle, Circle,
  ArrowUpDown, Eye, Filter
} from 'lucide-react';
import type { Task, Project, TaskPriority, TaskStatus, User as UserType } from '../../../types';

type ViewMode = 'list' | 'board' | 'assignee';
type SortField = 'dueDate' | 'priority' | 'status' | 'title';
type SortDir = 'asc' | 'desc';

interface FilterState {
  status: string;
  priority: string;
  assignee: string;
  search: string;
  project: string;
}

const PRIORITY_META: Record<string, { label: string; bg: string; text: string; dot: string; order: number }> = {
  urgent: { label: 'Urgent', bg: 'bg-red-100',    text: 'text-red-700',    dot: 'bg-red-500',    order: 0 },
  high:   { label: 'High',   bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-500', order: 1 },
  medium: { label: 'Medium', bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500', order: 2 },
  low:    { label: 'Low',    bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500',  order: 3 },
};

const STATUS_META: Record<string, { label: string; bg: string; text: string; border: string }> = {
  pending:     { label: 'Pending',     bg: 'bg-gray-100',   text: 'text-gray-700',  border: 'border-gray-300' },
  in_progress: { label: 'In Progress', bg: 'bg-blue-100',   text: 'text-blue-700',  border: 'border-blue-300' },
  completed:   { label: 'Completed',   bg: 'bg-green-100',  text: 'text-green-700', border: 'border-green-300' },
  on_hold:     { label: 'On Hold',     bg: 'bg-yellow-100', text: 'text-yellow-700',border: 'border-yellow-300' },
  cancelled:   { label: 'Cancelled',   bg: 'bg-red-100',    text: 'text-red-700',   border: 'border-red-300' },
};

const BOARD_COLUMNS = [
  { id: 'pending',     label: 'Pending',     color: 'border-gray-400',   headerBg: 'bg-gray-50' },
  { id: 'in_progress', label: 'In Progress', color: 'border-blue-400',   headerBg: 'bg-blue-50' },
  { id: 'on_hold',     label: 'On Hold',     color: 'border-yellow-400', headerBg: 'bg-yellow-50' },
  { id: 'completed',   label: 'Completed',   color: 'border-green-400',  headerBg: 'bg-green-50' },
] as const;

const getAssigneeName = (task: Task): string => {
  const raw = task as any;
  const first = task.assignedFirstName || raw.assigned_first_name || '';
  const last  = task.assignedLastName  || raw.assigned_last_name  || '';
  return first ? `${first} ${last}`.trim() : '';
};

const getAssigneeInitials = (name: string): string =>
  name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';

const isOverdue = (t: Task) =>
  t.status !== 'completed' && new Date(t.dueDate) < new Date();

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

const daysUntilDue = (d: string) =>
  Math.ceil((new Date(d).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

const priorityOrder = (p: string) => PRIORITY_META[p]?.order ?? 99;

// ---------------------------------------------------------------------------
const TaskManagement = () => {
  const { user } = useAuthStore();

  const [tasks, setTasks]         = useState<Task[]>([]);
  const [projects, setProjects]   = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [viewMode, setViewMode]   = useState<ViewMode>('list');
  const [filters, setFilters]     = useState<FilterState>({ status: '', priority: '', assignee: '', search: '', project: '' });
  const [sortField, setSortField] = useState<SortField>('dueDate');
  const [sortDir, setSortDir]     = useState<SortDir>('asc');
  const [showFilters, setShowFilters] = useState(false);

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showDetail, setShowDetail]     = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask]   = useState<Task | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);

  const fetchData = async (refresh = false) => {
    refresh ? setIsRefreshing(true) : setIsLoading(true);
    try {
      const [tasksRes, projectsRes] = await Promise.all([
        taskService.getTeamTasks(),
        projectService.getProjects(),
      ]);
      if (tasksRes.success) {
        const raw = tasksRes.data as any;
        const list: Task[] = Array.isArray(raw) ? raw : raw?.items || raw?.data || [];
        setTasks(list);
      }
      if (projectsRes.success && projectsRes.data) {
        const raw = projectsRes.data as unknown as { items?: Project[] } | Project[];
        setProjects(Array.isArray(raw) ? raw : (raw as { items?: Project[] })?.items || []);
      }
    } catch (e) { /* fetch error */ }
    finally { setIsLoading(false); setIsRefreshing(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const stats = useMemo(() => ({
    total:      tasks.length,
    pending:    tasks.filter(t => t.status === 'pending').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    completed:  tasks.filter(t => t.status === 'completed').length,
    overdue:    tasks.filter(t => isOverdue(t)).length,
    urgent:     tasks.filter(t => t.priority === 'urgent' && t.status !== 'completed').length,
  }), [tasks]);

  const assignees = useMemo(() => {
    const map = new Map<string, { name: string; count: number; completed: number }>();
    tasks.forEach(t => {
      const name = getAssigneeName(t) || 'Unassigned';
      const cur = map.get(name) || { name, count: 0, completed: 0 };
      cur.count++;
      if (t.status === 'completed') cur.completed++;
      map.set(name, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [tasks]);

  const filteredSortedTasks = useMemo(() => {
    let list = [...tasks];
    const { status, priority, assignee, search, project } = filters;
    if (status === 'overdue') list = list.filter(t => isOverdue(t));
    else if (status)  list = list.filter(t => t.status === status);
    if (priority)     list = list.filter(t => t.priority === priority);
    if (assignee)     list = list.filter(t => getAssigneeName(t) === assignee);
    if (project)      list = list.filter(t => String(t.projectId) === project || t.projectName === project);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        getAssigneeName(t).toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      let va: any, vb: any;
      if (sortField === 'dueDate')  { va = new Date(a.dueDate).getTime(); vb = new Date(b.dueDate).getTime(); }
      if (sortField === 'priority') { va = priorityOrder(a.priority); vb = priorityOrder(b.priority); }
      if (sortField === 'status')   { va = a.status; vb = b.status; }
      if (sortField === 'title')    { va = a.title.toLowerCase(); vb = b.title.toLowerCase(); }
      return sortDir === 'asc' ? (va < vb ? -1 : va > vb ? 1 : 0) : (va > vb ? -1 : va < vb ? 1 : 0);
    });
    return list;
  }, [tasks, filters, sortField, sortDir]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    if (task.status === newStatus) return;
    setUpdatingTaskId(task.id);
    try {
      const res = await taskService.updateTaskStatus(task.id, { status: newStatus });
      if (res.success) {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
        if (selectedTask?.id === task.id) setSelectedTask(prev => prev ? { ...prev, status: newStatus } : prev);
      }
    } catch {}
    finally { setUpdatingTaskId(null); }
  };

  const handleDelete = async (task: Task) => {
    if (!confirm(`Delete task "${task.title}"? This cannot be undone.`)) return;
    try {
      await taskService.deleteTask(task.id);
      setTasks(prev => prev.filter(t => t.id !== task.id));
      if (selectedTask?.id === task.id) { setShowDetail(false); setSelectedTask(null); }
    } catch {}
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Task Management" role={user?.role || 'manager'}>
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-gray-500">Loading tasks...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Task Management" role={user?.role || 'manager'}>
      <div className="flex flex-col gap-5">

        {/* Banner */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-slate-800 to-slate-900 p-5 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Task Management</h1>
              <p className="mt-1 text-slate-300 text-sm">Assign, track and manage all team tasks in one place</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => fetchData(true)}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                onClick={() => { setEditingTask(null); setShowCreateModal(true); }}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-sm font-semibold transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                New Task
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total',       value: stats.total,      icon: <ListTodo className="w-5 h-5" />,     color: 'text-slate-700',  bg: 'bg-slate-100',   fStatus: '',          fPriority: '' },
            { label: 'Pending',     value: stats.pending,    icon: <Circle className="w-5 h-5" />,       color: 'text-gray-700',   bg: 'bg-gray-100',    fStatus: 'pending',   fPriority: '' },
            { label: 'In Progress', value: stats.inProgress, icon: <Clock className="w-5 h-5" />,        color: 'text-blue-700',   bg: 'bg-blue-100',    fStatus: 'in_progress', fPriority: '' },
            { label: 'Completed',   value: stats.completed,  icon: <CheckCircle2 className="w-5 h-5" />, color: 'text-green-700',  bg: 'bg-green-100',   fStatus: 'completed', fPriority: '' },
            { label: 'Overdue',     value: stats.overdue,    icon: <AlertCircle className="w-5 h-5" />,  color: 'text-red-700',    bg: 'bg-red-100',     fStatus: 'overdue',   fPriority: '' },
            { label: 'Urgent',      value: stats.urgent,     icon: <Flag className="w-5 h-5" />,         color: 'text-orange-700', bg: 'bg-orange-100',  fStatus: '',          fPriority: 'urgent' },
          ].map(s => (
            <button
              key={s.label}
              onClick={() => setFilters(f => ({ ...f, status: s.fStatus, priority: s.fPriority }))}
              className={`bg-white border border-gray-100 rounded-xl p-3 sm:p-4 hover:shadow-md transition-all text-left ${
                (s.fStatus && filters.status === s.fStatus) || (s.fPriority && filters.priority === s.fPriority)
                  ? 'ring-2 ring-indigo-400' : ''
              }`}
            >
              <div className={`inline-flex p-1.5 rounded-lg mb-1 ${s.bg} ${s.color}`}>{s.icon}</div>
              <p className={`text-xl sm:text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-3 sm:p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search tasks, descriptions or assignees…"
                value={filters.search}
                onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
              />
            </div>
            <div className="flex bg-gray-100 rounded-lg p-1 shrink-0">
              {([
                { id: 'list'     as ViewMode, icon: <ListTodo className="w-4 h-4" />,   label: 'List' },
                { id: 'board'    as ViewMode, icon: <LayoutGrid className="w-4 h-4" />, label: 'Board' },
                { id: 'assignee' as ViewMode, icon: <Users className="w-4 h-4" />,      label: 'By Assignee' },
              ]).map(v => (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  title={v.label}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    viewMode === v.id ? 'bg-white shadow text-indigo-600' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {v.icon}<span className="hidden sm:inline">{v.label}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowFilters(f => !f)}
              className={`flex items-center gap-1.5 px-3 py-2.5 border rounded-lg text-sm font-medium transition-colors shrink-0 ${
                activeFilterCount > 0 ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-indigo-600 text-white rounded-full text-xs leading-none">{activeFilterCount}</span>
              )}
            </button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-3 pt-3 border-t border-gray-100">
              <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent">
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
              </select>
              <select value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent">
                <option value="">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select value={filters.assignee} onChange={e => setFilters(f => ({ ...f, assignee: e.target.value }))}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent">
                <option value="">All Assignees</option>
                {assignees.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
              </select>
              <select value={filters.project} onChange={e => setFilters(f => ({ ...f, project: e.target.value }))}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent">
                <option value="">All Projects</option>
                {projects.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
              </select>
              {activeFilterCount > 0 && (
                <button onClick={() => setFilters({ status: '', priority: '', assignee: '', search: '', project: '' })}
                  className="flex items-center gap-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <X className="w-3.5 h-3.5" /> Clear All
                </button>
              )}
            </div>
          )}
        </div>

        {/* Views */}
        {viewMode === 'list' && (
          <ListViewComp
            tasks={filteredSortedTasks}
            sortField={sortField}
            sortDir={sortDir}
            toggleSort={toggleSort}
            updatingTaskId={updatingTaskId}
            onStatusChange={handleStatusChange}
            onOpenDetail={t => { setSelectedTask(t); setShowDetail(true); }}
            onDelete={handleDelete}
            onEdit={t => { setEditingTask(t); setShowCreateModal(true); }}
            onCreateTask={() => { setEditingTask(null); setShowCreateModal(true); }}
          />
        )}
        {viewMode === 'board' && (
          <BoardViewComp
            tasks={filteredSortedTasks}
            updatingTaskId={updatingTaskId}
            onStatusChange={handleStatusChange}
            onOpenDetail={t => { setSelectedTask(t); setShowDetail(true); }}
          />
        )}
        {viewMode === 'assignee' && (
          <AssigneeViewComp
            tasks={filteredSortedTasks}
            onOpenDetail={t => { setSelectedTask(t); setShowDetail(true); }}
          />
        )}
      </div>

      {showDetail && selectedTask && (
        <DetailDrawer
          task={selectedTask}
          updatingTaskId={updatingTaskId}
          onStatusChange={handleStatusChange}
          onClose={() => { setShowDetail(false); setSelectedTask(null); }}
          onEdit={t => { setEditingTask(t); setShowCreateModal(true); setShowDetail(false); }}
          onDelete={handleDelete}
        />
      )}

      {showCreateModal && (
        <CreateEditModal
          task={editingTask}
          projects={projects}
          onClose={() => { setShowCreateModal(false); setEditingTask(null); }}
          onSaved={() => { setShowCreateModal(false); setEditingTask(null); fetchData(true); }}
        />
      )}
    </DashboardLayout>
  );
};

// ---------------------------------------------------------------------------
// LIST VIEW
// ---------------------------------------------------------------------------
const ListViewComp = ({
  tasks, sortField, sortDir, toggleSort, updatingTaskId,
  onStatusChange, onOpenDetail, onDelete, onEdit, onCreateTask,
}: {
  tasks: Task[]; sortField: SortField; sortDir: SortDir;
  toggleSort: (f: SortField) => void; updatingTaskId: number | null;
  onStatusChange: (t: Task, s: TaskStatus) => void; onOpenDetail: (t: Task) => void;
  onDelete: (t: Task) => void; onEdit: (t: Task) => void; onCreateTask: () => void;
}) => {
  const SortBtn = ({ field, label }: { field: SortField; label: string }) => (
    <button onClick={() => toggleSort(field)}
      className="flex items-center gap-1 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-gray-800">
      {label}
      {sortField === field
        ? sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
        : <ArrowUpDown className="w-3 h-3 opacity-40" />}
    </button>
  );

  if (tasks.length === 0) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl p-12 text-center">
        <ListTodo className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-600 font-medium">No tasks found</p>
        <p className="text-gray-400 text-sm mt-1">Adjust filters or create a new task</p>
        <button onClick={onCreateTask}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Create Task
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
      {/* Mobile */}
      <div className="divide-y divide-gray-100 md:hidden">
        {tasks.map(task => (
          <MobileCard key={task.id} task={task} updatingTaskId={updatingTaskId}
            onStatusChange={onStatusChange} onOpenDetail={onOpenDetail} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
      {/* Desktop */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-5 py-3.5 text-left w-10" />
              <th className="px-5 py-3.5 text-left"><SortBtn field="title" label="Task" /></th>
              <th className="px-5 py-3.5 text-left"><span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Assignee</span></th>
              <th className="px-5 py-3.5 text-left"><span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Project</span></th>
              <th className="px-5 py-3.5 text-left"><SortBtn field="dueDate" label="Due Date" /></th>
              <th className="px-5 py-3.5 text-left"><SortBtn field="priority" label="Priority" /></th>
              <th className="px-5 py-3.5 text-left"><SortBtn field="status" label="Status" /></th>
              <th className="px-5 py-3.5 text-right"><span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {tasks.map(task => {
              const pm = PRIORITY_META[task.priority] || PRIORITY_META.medium;
              const sm = STATUS_META[task.status]     || STATUS_META.pending;
              const over  = isOverdue(task);
              const days  = daysUntilDue(task.dueDate);
              const aName = getAssigneeName(task);
              return (
                <tr key={task.id} className={`hover:bg-gray-50 transition-colors group ${over ? 'bg-red-50/30' : ''}`}>
                  <td className="px-5 py-4">
                    <button onClick={() => onStatusChange(task, task.status === 'completed' ? 'in_progress' : 'completed')}
                      disabled={updatingTaskId === task.id} className="text-gray-400 hover:text-green-600 transition-colors"
                      title={task.status === 'completed' ? 'Reopen' : 'Mark Complete'}>
                      {updatingTaskId === task.id ? <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                        : task.status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-green-500" />
                        : <Circle className="w-5 h-5" />}
                    </button>
                  </td>
                  <td className="px-5 py-4 max-w-xs">
                    <button onClick={() => onOpenDetail(task)} className="text-left">
                      <p className={`font-semibold text-sm text-gray-900 hover:text-indigo-700 transition-colors ${task.status === 'completed' ? 'line-through text-gray-400' : ''}`}>
                        {task.title}
                      </p>
                      {task.description && <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[220px]">{task.description}</p>}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    {aName ? (
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">
                          {getAssigneeInitials(aName)}
                        </div>
                        <span className="text-sm text-gray-700 whitespace-nowrap">{aName}</span>
                      </div>
                    ) : <span className="text-sm text-gray-400">Unassigned</span>}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">{task.projectName || '—'}</td>
                  <td className="px-5 py-4">
                    <div className={`text-sm ${over ? 'text-red-600 font-semibold' : days <= 2 ? 'text-orange-600 font-medium' : 'text-gray-600'}`}>
                      {formatDate(task.dueDate)}
                      {over  && <span className="block text-xs">{Math.abs(days)}d overdue</span>}
                      {!over && days <= 2 && days >= 0 && <span className="block text-xs text-orange-500">Due soon</span>}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${pm.bg} ${pm.text}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${pm.dot}`} />{pm.label}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <select value={task.status} onChange={e => onStatusChange(task, e.target.value as TaskStatus)}
                      disabled={updatingTaskId === task.id}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-400 ${sm.bg} ${sm.text} ${sm.border}`}>
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="on_hold">On Hold</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => onOpenDetail(task)} className="p-1.5 hover:bg-indigo-50 rounded text-indigo-600" title="View"><Eye className="w-4 h-4" /></button>
                      <button onClick={() => onEdit(task)} className="p-1.5 hover:bg-yellow-50 rounded text-yellow-600" title="Edit"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => onDelete(task)} className="p-1.5 hover:bg-red-50 rounded text-red-500" title="Delete"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-500">
        {tasks.length} task{tasks.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// MOBILE CARD
// ---------------------------------------------------------------------------
const MobileCard = ({
  task, updatingTaskId, onStatusChange, onOpenDetail, onEdit, onDelete,
}: {
  task: Task; updatingTaskId: number | null;
  onStatusChange: (t: Task, s: TaskStatus) => void; onOpenDetail: (t: Task) => void;
  onEdit: (t: Task) => void; onDelete: (t: Task) => void;
}) => {
  const pm   = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const over = isOverdue(task);
  const aName = getAssigneeName(task);
  return (
    <div className={`p-4 ${over ? 'bg-red-50/40' : ''}`}>
      <div className="flex items-start gap-3">
        <button onClick={() => onStatusChange(task, task.status === 'completed' ? 'in_progress' : 'completed')}
          disabled={updatingTaskId === task.id} className="mt-0.5 shrink-0">
          {updatingTaskId === task.id ? <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            : task.status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-green-500" />
            : <Circle className="w-5 h-5 text-gray-400" />}
        </button>
        <div className="flex-1 min-w-0">
          <button onClick={() => onOpenDetail(task)} className="text-left w-full">
            <p className={`font-semibold text-sm text-gray-900 ${task.status === 'completed' ? 'line-through text-gray-400' : ''}`}>{task.title}</p>
            {task.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{task.description}</p>}
          </button>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${pm.bg} ${pm.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${pm.dot}`} />{pm.label}
            </span>
            <span className={`text-xs ${over ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
              <Calendar className="w-3 h-3 inline mr-0.5" />{formatDate(task.dueDate)}{over ? ' (overdue)' : ''}
            </span>
            {aName && <span className="text-xs text-gray-500"><User className="w-3 h-3 inline mr-0.5" />{aName}</span>}
          </div>
          <div className="mt-2">
            <select value={task.status} onChange={e => onStatusChange(task, e.target.value as TaskStatus)}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-400">
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1 shrink-0">
          <button onClick={() => onEdit(task)} className="p-1.5 hover:bg-yellow-50 rounded text-yellow-600"><Edit2 className="w-3.5 h-3.5" /></button>
          <button onClick={() => onDelete(task)} className="p-1.5 hover:bg-red-50 rounded text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// BOARD VIEW
// ---------------------------------------------------------------------------
const BoardViewComp = ({
  tasks, updatingTaskId, onStatusChange, onOpenDetail,
}: {
  tasks: Task[]; updatingTaskId: number | null;
  onStatusChange: (t: Task, s: TaskStatus) => void; onOpenDetail: (t: Task) => void;
}) => (
  <div className="overflow-x-auto -mx-1 px-1 pb-2">
    <div className="flex gap-4 min-w-max lg:min-w-0 lg:grid lg:grid-cols-4">
      {BOARD_COLUMNS.map(col => {
        const colTasks = tasks.filter(t => t.status === col.id);
        return (
          <div key={col.id} className={`w-72 lg:w-auto rounded-xl border-t-4 ${col.color} bg-white border border-gray-100 shadow-sm flex flex-col`}>
            <div className={`${col.headerBg} px-4 py-3 flex items-center justify-between rounded-t-lg`}>
              <h3 className="font-semibold text-sm text-gray-700">{col.label}</h3>
              <span className="px-2 py-0.5 bg-white rounded-full text-xs font-bold text-gray-600 shadow-sm">{colTasks.length}</span>
            </div>
            <div className="flex-1 p-3 space-y-2.5 min-h-[200px] max-h-[600px] overflow-y-auto">
              {colTasks.length === 0 && <p className="text-center text-xs text-gray-400 py-8">No tasks</p>}
              {colTasks.map(task => {
                const pm   = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                const over = isOverdue(task);
                const aName = getAssigneeName(task);
                return (
                  <div key={task.id} onClick={() => onOpenDetail(task)}
                    className={`bg-white border rounded-lg p-3.5 cursor-pointer hover:shadow-md transition-all group ${
                      over ? 'border-red-200 bg-red-50/20' : 'border-gray-200 hover:border-indigo-200'
                    }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${pm.bg} ${pm.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${pm.dot}`} />{pm.label}
                      </span>
                      {over && <AlertTriangle className="w-4 h-4 text-red-500" />}
                    </div>
                    <p className={`text-sm font-semibold text-gray-900 mb-1 ${col.id === 'completed' ? 'line-through text-gray-400' : ''}`}>{task.title}</p>
                    {task.description && <p className="text-xs text-gray-500 line-clamp-2 mb-2">{task.description}</p>}
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                      {aName ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">
                            {getAssigneeInitials(aName)}
                          </div>
                          <span className="text-xs text-gray-500 truncate max-w-[80px]">{aName}</span>
                        </div>
                      ) : <span />}
                      <span className={`text-xs ${over ? 'text-red-600 font-semibold' : 'text-gray-400'}`}>{formatDate(task.dueDate)}</span>
                    </div>
                    <div className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                      <select value={task.status} onChange={e => onStatusChange(task, e.target.value as TaskStatus)}
                        disabled={updatingTaskId === task.id}
                        className="w-full text-xs border border-gray-200 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-400">
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="on_hold">On Hold</option>
                        <option value="completed">Completed</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

// ---------------------------------------------------------------------------
// ASSIGNEE VIEW
// ---------------------------------------------------------------------------
const AssigneeViewComp = ({ tasks, onOpenDetail }: { tasks: Task[]; onOpenDetail: (t: Task) => void }) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const tasksByAssignee = useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach(t => {
      const key = getAssigneeName(t) || 'Unassigned';
      const arr = map.get(key) || [];
      arr.push(t);
      map.set(key, arr);
    });
    return map;
  }, [tasks]);

  if (tasks.length === 0) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl p-12 text-center">
        <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">No tasks to group</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {Array.from(tasksByAssignee.entries()).map(([name, atasks]) => {
        const completed = atasks.filter(t => t.status === 'completed').length;
        const overdue   = atasks.filter(t => isOverdue(t)).length;
        const pct = atasks.length > 0 ? Math.round((completed / atasks.length) * 100) : 0;
        const isOpen = expanded[name] !== false;
        return (
          <div key={name} className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <button onClick={() => setExpanded(p => ({ ...p, [name]: !isOpen }))}
              className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors text-left">
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 text-sm font-bold flex items-center justify-center shrink-0">
                {getAssigneeInitials(name)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <p className="font-semibold text-gray-900 text-sm">{name}</p>
                  <div className="flex items-center gap-3 shrink-0 text-xs">
                    <span className="text-gray-500">{atasks.length} tasks</span>
                    <span className="text-green-600 font-medium">{completed} done</span>
                    {overdue > 0 && <span className="text-red-600 font-medium">{overdue} overdue</span>}
                    <span className="font-bold text-indigo-600">{pct}%</span>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div className="bg-indigo-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="shrink-0 text-gray-400">
                {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>
            {isOpen && (
              <div className="border-t border-gray-100">
                <div className="divide-y divide-gray-50 md:hidden">
                  {atasks.map(task => {
                    const pm = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                    const over = isOverdue(task);
                    return (
                      <button key={task.id} onClick={() => onOpenDetail(task)}
                        className="w-full text-left p-3 pl-16 hover:bg-gray-50 transition-colors flex items-center justify-between gap-2">
                        <span className={`text-sm flex-1 truncate ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-800'}`}>{task.title}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pm.bg} ${pm.text}`}>{pm.label}</span>
                          <span className={`text-xs ${over ? 'text-red-600' : 'text-gray-400'}`}>{formatDate(task.dueDate)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <table className="w-full hidden md:table">
                  <thead className="bg-gray-50/70">
                    <tr>
                      <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Task</th>
                      <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Project</th>
                      <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Due Date</th>
                      <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Priority</th>
                      <th className="px-5 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {atasks.map(task => {
                      const pm   = PRIORITY_META[task.priority] || PRIORITY_META.medium;
                      const sm   = STATUS_META[task.status]     || STATUS_META.pending;
                      const over = isOverdue(task);
                      return (
                        <tr key={task.id} onClick={() => onOpenDetail(task)}
                          className={`cursor-pointer hover:bg-indigo-50/30 transition-colors ${over ? 'bg-red-50/20' : ''}`}>
                          <td className="px-5 py-3">
                            <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>{task.title}</p>
                            {task.description && <p className="text-xs text-gray-400 truncate max-w-xs">{task.description}</p>}
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-500">{task.projectName || '—'}</td>
                          <td className={`px-5 py-3 text-sm ${over ? 'text-red-600 font-semibold' : 'text-gray-600'}`}>
                            {formatDate(task.dueDate)}
                            {over && <span className="block text-xs">{Math.abs(daysUntilDue(task.dueDate))}d overdue</span>}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${pm.bg} ${pm.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${pm.dot}`} />{pm.label}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${sm.bg} ${sm.text}`}>{sm.label}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------
// DETAIL DRAWER
// ---------------------------------------------------------------------------
const DetailDrawer = ({
  task, updatingTaskId, onStatusChange, onClose, onEdit, onDelete,
}: {
  task: Task; updatingTaskId: number | null;
  onStatusChange: (t: Task, s: TaskStatus) => void; onClose: () => void;
  onEdit: (t: Task) => void; onDelete: (t: Task) => void;
}) => {
  const pm   = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const sm   = STATUS_META[task.status]     || STATUS_META.pending;
  const over = isOverdue(task);
  const aName = getAssigneeName(task);
  const days = daysUntilDue(task.dueDate);

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${pm.bg}`}><Flag className={`w-4 h-4 ${pm.text}`} /></div>
            <div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Task Details</p>
              <p className="text-sm text-gray-400">#{task.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => onEdit(task)} className="p-2 hover:bg-yellow-50 rounded-lg text-yellow-600"><Edit2 className="w-4 h-4" /></button>
            <button onClick={() => onDelete(task)} className="p-2 hover:bg-red-50 rounded-lg text-red-500"><Trash2 className="w-4 h-4" /></button>
            <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-lg text-gray-500 ml-1"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <h2 className={`text-lg font-bold text-gray-900 leading-snug ${task.status === 'completed' ? 'line-through text-gray-400' : ''}`}>
            {task.title}
          </h2>

          <div className="flex flex-wrap gap-3">
            <div>
              <p className="text-xs text-gray-400 mb-1 font-medium">Status</p>
              <select value={task.status} onChange={e => onStatusChange(task, e.target.value as TaskStatus)}
                disabled={updatingTaskId === task.id}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full border cursor-pointer focus:outline-none ${sm.bg} ${sm.text} ${sm.border}`}>
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1 font-medium">Priority</p>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${pm.bg} ${pm.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${pm.dot}`} />{pm.label}
              </span>
            </div>
          </div>

          {task.description && (
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-2">Description</p>
              <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-lg p-3">{task.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 font-medium mb-1.5">Assigned To</p>
              {aName ? (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">
                    {getAssigneeInitials(aName)}
                  </div>
                  <span className="text-sm font-medium text-gray-800">{aName}</span>
                </div>
              ) : <span className="text-sm text-gray-400">Unassigned</span>}
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 font-medium mb-1.5">Project</p>
              <div className="flex items-center gap-1.5">
                <FolderKanban className="w-4 h-4 text-indigo-500" />
                <span className="text-sm font-medium text-gray-800">{task.projectName || '—'}</span>
              </div>
            </div>
            <div className={`rounded-lg p-3 ${over ? 'bg-red-50 border border-red-200' : 'bg-gray-50'}`}>
              <p className={`text-xs font-medium mb-1.5 ${over ? 'text-red-500' : 'text-gray-400'}`}>Due Date</p>
              <p className={`text-sm font-semibold ${over ? 'text-red-700' : 'text-gray-800'}`}>{formatDate(task.dueDate)}</p>
              {over && <p className="text-xs text-red-500 mt-0.5">{Math.abs(days)}d overdue</p>}
              {!over && days <= 3 && days >= 0 && <p className="text-xs text-orange-500 mt-0.5">Due in {days}d</p>}
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 font-medium mb-1.5">Created</p>
              <p className="text-sm font-medium text-gray-800">{formatDate(task.createdAt)}</p>
            </div>
            {task.estimatedHours ? (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400 font-medium mb-1.5">Est. Hours</p>
                <p className="text-sm font-medium text-gray-800">{task.estimatedHours}h</p>
              </div>
            ) : null}
            {(task.timeSpentMinutes ?? 0) > 0 ? (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-400 font-medium mb-1.5">Time Spent</p>
                <p className="text-sm font-medium text-gray-800">{((task.timeSpentMinutes ?? 0) / 60).toFixed(1)}h</p>
              </div>
            ) : null}
          </div>

          {task.remarks && (
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-2">Remarks</p>
              <p className="text-sm text-gray-700 bg-yellow-50 border border-yellow-200 rounded-lg p-3">{task.remarks}</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50">
          {task.status !== 'completed' ? (
            <button onClick={() => onStatusChange(task, 'completed')} disabled={updatingTaskId === task.id}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50">
              {updatingTaskId === task.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Mark as Completed
            </button>
          ) : (
            <button onClick={() => onStatusChange(task, 'in_progress')} disabled={updatingTaskId === task.id}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50">
              Reopen Task
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// CREATE / EDIT MODAL
// ---------------------------------------------------------------------------
const CreateEditModal = ({
  task, projects, onClose, onSaved,
}: {
  task: Task | null; projects: Project[]; onClose: () => void; onSaved: () => void;
}) => {
  const isEdit = !!task;
  const [teamMembers, setTeamMembers] = useState<UserType[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title:          task?.title           || '',
    description:    task?.description     || '',
    assignedTo:     task?.assignedTo      ? String(task.assignedTo) : '',
    priority:       task?.priority        || 'medium',
    dueDate:        task?.dueDate         ? task.dueDate.split('T')[0] : '',
    projectId:      task?.projectId       ? String(task.projectId)  : '',
    estimatedHours: task?.estimatedHours  ? String(task.estimatedHours) : '',
  });

  useEffect(() => {
    setLoadingMembers(true);
    employeeService.getTeamMembers()
      .then(res => { if (res.success && res.data) setTeamMembers(Array.isArray(res.data) ? res.data as UserType[] : []); })
      .catch(() => setTeamMembers([]))
      .finally(() => setLoadingMembers(false));
  }, []);

  const inputCls = 'w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 3)       { setError('Title must be at least 3 characters.'); return; }
    if (form.description.trim().length < 5) { setError('Description must be at least 5 characters.'); return; }
    if (!form.assignedTo)                   { setError('Please select an assignee.'); return; }
    if (!form.dueDate)                      { setError('Please set a due date.'); return; }
    setError('');
    setIsSubmitting(true);
    try {
      const payload = {
        title:          form.title,
        description:    form.description,
        assignedTo:     parseInt(form.assignedTo),
        priority:       form.priority as TaskPriority,
        dueDate:        form.dueDate,
        projectId:      form.projectId      ? parseInt(form.projectId)      : undefined,
        estimatedHours: form.estimatedHours ? parseFloat(form.estimatedHours) : undefined,
      };
      const res = isEdit && task
        ? await taskService.updateTask(task.id, payload)
        : await taskService.createTask(payload);
      if (res.success) { onSaved(); }
      else { setError(res.message || `Failed to ${isEdit ? 'update' : 'create'} task.`); }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'An error occurred.');
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              {isEdit ? <Edit2 className="w-4 h-4 text-indigo-700" /> : <Plus className="w-4 h-4 text-indigo-700" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">{isEdit ? 'Edit Task' : 'Create New Task'}</h2>
              <p className="text-xs text-gray-500">{isEdit ? 'Update the task details below' : 'Assign a new task to a team member'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />{error}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Task Title <span className="text-red-500">*</span></label>
            <input type="text" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              className={inputCls} placeholder="e.g. Prepare Q1 financial report" required />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description <span className="text-red-500">*</span></label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              className={inputCls} rows={3} placeholder="Describe what needs to be done in detail…" required />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Assign To <span className="text-red-500">*</span></label>
              <select value={form.assignedTo} onChange={e => setForm(p => ({ ...p, assignedTo: e.target.value }))}
                className={inputCls} disabled={loadingMembers} required>
                {loadingMembers
                  ? <option value="">Loading team…</option>
                  : teamMembers.length === 0
                    ? <option value="">No team members found</option>
                    : <>
                        <option value="">Select assignee</option>
                        {teamMembers.map(m => {
                          const raw = m as any;
                          const fullName = m.name || `${m.first_name || raw.first_name || ''} ${(m as any).last_name || raw.last_name || ''}`.trim() || `Employee #${m.id}`;
                          const role = m.designation || raw.designation || m.role || '';
                          return <option key={m.id} value={m.id}>{fullName}{role ? ` — ${role}` : ''}</option>;
                        })}
                      </>
                }
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Priority <span className="text-red-500">*</span></label>
              <select value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value as TaskPriority }))} className={inputCls}>
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🟠 High</option>
                <option value="urgent">🔴 Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Due Date <span className="text-red-500">*</span></label>
              <input type="date" value={form.dueDate} min={new Date().toISOString().split('T')[0]}
                onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} className={inputCls} required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Estimated Hours</label>
              <input type="number" value={form.estimatedHours} onChange={e => setForm(p => ({ ...p, estimatedHours: e.target.value }))}
                className={inputCls} placeholder="e.g. 4" min="0.5" step="0.5" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Project <span className="text-gray-400 font-normal">(optional)</span></label>
            <select value={form.projectId} onChange={e => setForm(p => ({ ...p, projectId: e.target.value }))} className={inputCls}>
              <option value="">No project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div className="flex gap-3 pt-2 border-t border-gray-100">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {isSubmitting
                ? <><Loader2 className="w-4 h-4 animate-spin" />{isEdit ? 'Saving…' : 'Creating…'}</>
                : isEdit ? 'Save Changes' : 'Create Task'
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskManagement;
