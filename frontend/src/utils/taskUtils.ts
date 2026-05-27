import type { Task, TaskStatus, TaskPriority } from '../types';

// ─── Raw API Shape ────────────────────────────────────────────────────────────

export interface RawTaskRecord {
  id: number;
  title: string;
  description: string;
  assigned_to: number;
  created_by?: number;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  created_at: string;
  updated_at?: string;
  creator_first_name?: string;
  creator_last_name?: string;
}

// ─── Mapping ──────────────────────────────────────────────────────────────────

export function mapTask(t: RawTaskRecord): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    assignedTo: t.assigned_to,
    createdBy: t.created_by,
    priority: t.priority,
    status: t.status,
    dueDate: t.due_date,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    creatorFirstName: t.creator_first_name,
    creatorLastName: t.creator_last_name,
  };
}

// ─── Derived State ────────────────────────────────────────────────────────────

export function isOverdue(task: Task): boolean {
  return task.status !== 'completed' && new Date(task.dueDate) < new Date();
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export function formatDueDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ─── Status Metadata ──────────────────────────────────────────────────────────

export interface StatusMeta {
  label: string;
  color: string;
  border: string;
  bg: string;
  badge: 'warning' | 'info' | 'success' | 'danger';
}

export const STATUS_META: Record<TaskStatus, StatusMeta> = {
  pending:     { label: 'Pending',     color: 'text-yellow-700', border: 'border-l-yellow-400', bg: 'bg-yellow-50',  badge: 'warning' },
  in_progress: { label: 'In Progress', color: 'text-blue-700',   border: 'border-l-blue-400',   bg: 'bg-blue-50',    badge: 'info'    },
  completed:   { label: 'Completed',   color: 'text-green-700',  border: 'border-l-green-400',  bg: 'bg-green-50',   badge: 'success' },
  overdue:     { label: 'Overdue',     color: 'text-red-700',    border: 'border-l-red-400',    bg: 'bg-red-50',     badge: 'danger'  },
};

// ─── Priority Metadata ────────────────────────────────────────────────────────

export interface PriorityMeta {
  label: string;
  cls: string;
}

export const PRIORITY_META: Record<TaskPriority, PriorityMeta> = {
  low:    { label: 'Low',    cls: 'bg-green-100 text-green-800'   },
  medium: { label: 'Medium', cls: 'bg-yellow-100 text-yellow-800' },
  high:   { label: 'High',   cls: 'bg-orange-100 text-orange-800' },
  urgent: { label: 'Urgent', cls: 'bg-red-100 text-red-800'       },
};

// ─── Filter Tab Definition ────────────────────────────────────────────────────

export type FilterStatus = 'all' | TaskStatus;

export interface FilterTab {
  key: FilterStatus;
  label: string;
  count: number;
}

export interface TaskCounts {
  all: number;
  pending: number;
  in_progress: number;
  completed: number;
  overdue: number;
}

export function computeCounts(tasks: Task[]): TaskCounts {
  return {
    all:         tasks.length,
    pending:     tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    completed:   tasks.filter(t => t.status === 'completed').length,
    overdue:     tasks.filter(t => t.status === 'overdue').length,
  };
}

export function buildFilterTabs(counts: TaskCounts): FilterTab[] {
  return [
    { key: 'all',         label: 'All',         count: counts.all },
    { key: 'pending',     label: 'Pending',     count: counts.pending },
    { key: 'in_progress', label: 'In Progress', count: counts.in_progress },
    { key: 'completed',   label: 'Completed',   count: counts.completed },
    { key: 'overdue',     label: 'Overdue',     count: counts.overdue },
  ];
}
