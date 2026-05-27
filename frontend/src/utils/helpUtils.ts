import { formatDistanceToNow, format } from 'date-fns';
import type { HelpTicket, TicketStatus, TicketCategory } from '../types';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface FaqItem {
  question: string;
  answer: string;
  category: string;
}

/** Backend attaches snake_case fields not in the TypeScript HelpTicket type */
export type HelpTicketRaw = HelpTicket & {
  ticket_number?: string;
  created_at?: string;
  description?: string;
  message?: string;
};

export interface ReplyRaw {
  id: number;
  ticketId: number;
  userId: number;
  message: string;
  createdAt: string;
  created_at?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
}

export interface TicketStatsData {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  attendance: 'Attendance',
  leave: 'Leave',
  payroll: 'Payroll',
  salary: 'Salary / Payslip',
  hr_query: 'HR Query',
  it_support: 'IT Support',
  it: 'IT Support',
  documents: 'Documents',
  general: 'General',
  task: 'Task',
  profile: 'Profile',
  other: 'Other',
};

const CATEGORY_COLORS: Record<string, string> = {
  attendance: 'bg-purple-100 text-purple-700',
  leave: 'bg-blue-100 text-blue-700',
  payroll: 'bg-green-100 text-green-700',
  salary: 'bg-green-100 text-green-700',
  hr_query: 'bg-pink-100 text-pink-700',
  it_support: 'bg-cyan-100 text-cyan-700',
  it: 'bg-cyan-100 text-cyan-700',
  documents: 'bg-amber-100 text-amber-700',
  general: 'bg-gray-100 text-gray-700',
  task: 'bg-indigo-100 text-indigo-700',
  profile: 'bg-rose-100 text-rose-700',
  other: 'bg-gray-100 text-gray-700',
};

export const STATUS_CONFIGS: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  open: { bg: 'bg-red-100', text: 'text-red-700', label: 'Open' },
  in_progress: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'In Progress' },
  waiting: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Waiting' },
  resolved: { bg: 'bg-green-100', text: 'text-green-700', label: 'Resolved' },
  closed: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Closed' },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? 'bg-gray-100 text-gray-700';
}

export function getStatusConfig(
  status: TicketStatus | string,
): { bg: string; text: string; label: string } {
  return STATUS_CONFIGS[status] ?? STATUS_CONFIGS.open;
}

export function formatTimeAgo(date: string): string {
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return date;
  }
}

export function formatDate(date: string): string {
  try {
    return format(new Date(date), 'MMM d, yyyy h:mm a');
  } catch {
    return date;
  }
}

export function computeStats(tickets: HelpTicket[]): TicketStatsData {
  return {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    resolved: tickets.filter((t) => t.status === 'resolved').length,
    closed: tickets.filter((t) => t.status === 'closed').length,
  };
}

export function getTicketNumber(ticket: HelpTicket): string {
  return (
    (ticket as unknown as HelpTicketRaw).ticket_number ?? `#${ticket.id}`
  );
}

export function getTicketCreatedAt(ticket: HelpTicket): string {
  return (
    (ticket as unknown as HelpTicketRaw).created_at ??
    ticket.createdAt ??
    ''
  );
}

export function getTicketDescription(ticket: HelpTicket): string {
  const raw = ticket as unknown as HelpTicketRaw;
  return raw.description ?? raw.message ?? ticket.description ?? '';
}

export function isHRRole(role?: string): boolean {
  return role === 'hr_admin' || role === 'super_admin';
}

export const TICKET_CATEGORY_OPTIONS: Array<{ value: TicketCategory; label: string }> = [
  { value: 'attendance', label: 'Attendance Issue' },
  { value: 'leave', label: 'Leave Issue' },
  { value: 'salary', label: 'Salary / Payslip' },
  { value: 'it', label: 'IT / System Issue' },
  { value: 'task', label: 'Task Issue' },
  { value: 'profile', label: 'Profile / Documents' },
  { value: 'other', label: 'Other' },
];
