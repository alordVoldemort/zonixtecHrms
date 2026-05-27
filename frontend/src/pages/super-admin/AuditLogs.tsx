import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout';
import { getProfilePhotoUrl } from '../../services/profileService';
import api from '../../services/api';
import {
  Search,
  Download,
  Settings,
  LogIn,
  LogOut,
  UserPlus,
  Trash2,
  Edit2,
  Eye,
  FileText,
  Clock,
  Globe,
  Monitor,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Shield,
  Activity,
  Filter,
  Calendar,
  Loader2,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────
interface AuditLog {
  id: number;
  action: string;
  target_type: string | null;
  target_id: number | null;
  old_data: string | null;
  new_data: string | null;
  performed_by: number | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  user_role: string | null;
  profile_photo: string | null;
}

interface Pagination {
  current_page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_more: boolean;
}

interface AuditResponse {
  items: AuditLog[];
  pagination: Pagination;
  filters: { actions: string[]; target_types: string[] };
  today_count: number;
}

// ─── Helpers ──────────────────────────────────────────────────────
const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  hr_admin: 'HR Admin',
  hr_executive: 'HR Executive',
  manager: 'Manager',
  team_lead: 'Team Lead',
  employee: 'Employee',
  intern: 'Intern',
  vp: 'VP',
};

const formatAction = (a: string) => a.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const getActionIcon = (action: string) => {
  const a = action.toLowerCase();
  if (a.includes('login')) return <LogIn className="w-4 h-4" />;
  if (a.includes('logout')) return <LogOut className="w-4 h-4" />;
  if (a.includes('create') || a.includes('hire')) return <UserPlus className="w-4 h-4" />;
  if (a.includes('update') || a.includes('edit') || a.includes('role_change')) return <Edit2 className="w-4 h-4" />;
  if (a.includes('delete') || a.includes('deactivat')) return <Trash2 className="w-4 h-4" />;
  if (a.includes('view') || a.includes('export')) return <Download className="w-4 h-4" />;
  if (a.includes('settings')) return <Settings className="w-4 h-4" />;
  if (a.includes('approv')) return <CheckCircle2 className="w-4 h-4" />;
  if (a.includes('reject')) return <XCircle className="w-4 h-4" />;
  if (a.includes('security') || a.includes('block')) return <Shield className="w-4 h-4" />;
  return <Activity className="w-4 h-4" />;
};

const getActionColor = (action: string) => {
  const a = action.toLowerCase();
  if (a.includes('login')) return 'bg-emerald-100 text-emerald-700';
  if (a.includes('logout')) return 'bg-slate-100 text-slate-600';
  if (a.includes('create') || a.includes('hire')) return 'bg-blue-100 text-blue-700';
  if (a.includes('update') || a.includes('edit') || a.includes('role_change') || a.includes('settings')) return 'bg-amber-100 text-amber-700';
  if (a.includes('delete') || a.includes('deactivat')) return 'bg-red-100 text-red-700';
  if (a.includes('approv')) return 'bg-green-100 text-green-700';
  if (a.includes('reject')) return 'bg-rose-100 text-rose-700';
  if (a.includes('security') || a.includes('block')) return 'bg-orange-100 text-orange-700';
  return 'bg-gray-100 text-gray-700';
};

const getStatusFromAction = (action: string): 'success' | 'warning' | 'error' => {
  const a = action.toLowerCase();
  if (a.includes('fail') || a.includes('error') || a.includes('reject') || a.includes('block')) return 'error';
  if (a.includes('delete') || a.includes('deactivat') || a.includes('security')) return 'warning';
  return 'success';
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'success': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    case 'warning': return <AlertCircle className="w-4 h-4 text-amber-500" />;
    case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
    default: return null;
  }
};

const getInitials = (f: string | null, l: string | null) => {
  const first = f?.[0]?.toUpperCase() || '';
  const last = l?.[0]?.toUpperCase() || '';
  return first + last || 'SY';
};

const parseDevice = (ua: string | null): string => {
  if (!ua) return 'Unknown';
  const browser =
    ua.includes('Edg') ? 'Edge' :
    ua.includes('Chrome') ? 'Chrome' :
    ua.includes('Firefox') ? 'Firefox' :
    ua.includes('Safari') ? 'Safari' : 'Browser';
  const os =
    ua.includes('Windows') ? 'Windows' :
    ua.includes('Mac') ? 'Mac' :
    ua.includes('Linux') ? 'Linux' :
    ua.includes('Android') ? 'Android' :
    ua.includes('iPhone') ? 'iPhone' : '';
  return `${browser}${os ? ` on ${os}` : ''}`;
};

const buildDescription = (log: AuditLog): string => {
  const a = log.action.toLowerCase();
  const name = [log.first_name, log.last_name].filter(Boolean).join(' ') || 'System';

  if (a.includes('login')) return `${name} logged in successfully`;
  if (a.includes('logout')) return `${name} logged out`;
  if (a === 'settings_updated') return `${name} updated system settings`;
  if (a === 'leave_approved') {
    const d = safeParseJson(log.new_data);
    if (d?.name) return `${name} approved leave for ${d.name} (${d.days || '?'} days)`;
    return `${name} approved a leave request`;
  }
  if (a === 'leave_rejected') {
    const d = safeParseJson(log.new_data);
    return d?.reason ? `${name} rejected leave — ${d.reason}` : `${name} rejected a leave request`;
  }
  if (a.includes('role_change')) {
    const d = safeParseJson(log.new_data);
    return d?.new_role ? `${name} changed role to ${formatAction(d.new_role)}` : `${name} changed a user role`;
  }
  if (a.includes('status_change') || a.includes('deactivat')) {
    const d = safeParseJson(log.new_data);
    return d?.new_status ? `${name} set status to ${d.new_status}` : `${name} changed user status`;
  }
  if (a.includes('create') || a.includes('hire')) {
    const d = safeParseJson(log.new_data);
    if (d?.first_name) return `${name} created employee ${d.first_name} ${d.last_name || ''}`.trim();
    return `${name} created a new record`;
  }
  if (a.includes('delete')) return `${name} deleted a record`;
  if (a.includes('update')) return `${name} updated a record`;
  return `${name} performed ${formatAction(log.action)}`;
};

const safeParseJson = (s: string | null): any => {
  if (!s) return null;
  try { return JSON.parse(s); } catch { return null; }
};

const timeAgo = (dateStr: string): string => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const formatDateTime = (d: string) =>
  new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });

// ─── Component ────────────────────────────────────────────────────
export const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [availableActions, setAvailableActions] = useState<string[]>([]);
  const [availableTargets, setAvailableTargets] = useState<string[]>([]);
  const [todayCount, setTodayCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [targetFilter, setTargetFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const perPage = 30;

  const fetchLogs = useCallback(async (refreshing = false) => {
    refreshing ? setIsRefreshing(true) : setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { page, per_page: perPage };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (actionFilter) params.action = actionFilter;
      if (targetFilter) params.target_type = targetFilter;
      if (dateFrom) params.start_date = dateFrom;
      if (dateTo) params.end_date = dateTo;

      const res = await api.get('/settings/audit-logs', { params });
      if (res.data?.success && res.data?.data) {
        const d = res.data.data as AuditResponse;
        setLogs(d.items);
        setPagination(d.pagination);
        setAvailableActions(d.filters.actions);
        setAvailableTargets(d.filters.target_types);
        setTodayCount(d.today_count);
      } else {
        setError('Failed to load audit logs');
      }
    } catch {
      setError('Could not connect to the server.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [page, searchQuery, actionFilter, targetFilter, dateFrom, dateTo]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Debounced search
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const t = setTimeout(() => { setSearchQuery(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const totalPages = pagination?.total_pages || 1;
  const activeFilterCount = [actionFilter, targetFilter, dateFrom, dateTo].filter(Boolean).length;

  const clearFilters = () => {
    setActionFilter('');
    setTargetFilter('');
    setDateFrom('');
    setDateTo('');
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  };

  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const header = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'Target', 'IP Address', 'Device'];
    const rows = logs.map(l => [
      l.id,
      l.created_at,
      [l.first_name, l.last_name].filter(Boolean).join(' ') || 'System',
      l.user_role || '-',
      l.action,
      l.target_type || '-',
      l.ip_address || '-',
      parseDevice(l.user_agent),
    ]);
    const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Loading / error states ──────────────────────────────────────
  if (isLoading && logs.length === 0) {
    return (
      <DashboardLayout role="super_admin" title="Audit Logs">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <p className="text-gray-500">Loading audit logs...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error && logs.length === 0) {
    return (
      <DashboardLayout role="super_admin" title="Audit Logs">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <AlertCircle className="w-10 h-10 text-red-400" />
            <p className="text-gray-600">{error}</p>
            <button onClick={() => fetchLogs()} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors">Retry</button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="super_admin" title="Audit Logs">
      <div className="flex flex-col gap-5">

        {/* ─── Header Banner ───────────────────────────── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-800 via-slate-900 to-indigo-950 p-5 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                <Shield className="w-6 h-6" /> Audit Logs
              </h1>
              <p className="mt-1 text-slate-300 text-sm">Track all system activities, logins, and data changes</p>
            </div>
            <div className="flex gap-2">
              <button onClick={handleExportCSV} disabled={logs.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors disabled:opacity-50">
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
              <button onClick={() => fetchLogs(true)} disabled={isRefreshing}
                className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* ─── Stats Row ───────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Logs', value: pagination?.total || 0, icon: FileText, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { label: 'Today\'s Activity', value: todayCount, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Unique Actions', value: availableActions.length, icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Modules Tracked', value: availableTargets.length, icon: Shield, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${s.bg}`}>
                  <s.icon className={`w-5 h-5 ${s.color}`} />
                </div>
                <div>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ─── Filters / Search ────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by user name, action, or module..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
              />
            </div>
            <button onClick={() => setShowFilters(f => !f)}
              className={`flex items-center gap-1.5 px-3 py-2.5 border rounded-lg text-sm font-medium transition-colors shrink-0 ${
                activeFilterCount > 0 ? 'border-indigo-400 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}>
              <Filter className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-indigo-600 text-white rounded-full text-xs leading-none">{activeFilterCount}</span>
              )}
            </button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-3 pt-3 border-t border-gray-100">
              <select value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1); }}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 bg-white">
                <option value="">All Actions</option>
                {availableActions.map(a => <option key={a} value={a}>{formatAction(a)}</option>)}
              </select>
              <select value={targetFilter} onChange={e => { setTargetFilter(e.target.value); setPage(1); }}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 bg-white">
                <option value="">All Modules</option>
                {availableTargets.map(t => <option key={t} value={t}>{formatAction(t)}</option>)}
              </select>
              <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400" />
              <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400" />
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="flex items-center gap-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <X className="w-3.5 h-3.5" /> Clear All
                </button>
              )}
            </div>
          )}
        </div>

        {/* ─── Logs Table ──────────────────────────────── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {isRefreshing && (
            <div className="h-1 bg-indigo-100 overflow-hidden">
              <div className="h-full bg-indigo-500 animate-pulse w-full" />
            </div>
          )}

          {logs.length === 0 ? (
            <div className="p-12 text-center">
              <Shield className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">No audit logs found</p>
              <p className="text-gray-400 text-sm mt-1">
                {activeFilterCount > 0 || searchQuery ? 'Try adjusting your filters.' : 'No activity recorded yet.'}
              </p>
              {(activeFilterCount > 0 || searchQuery) && (
                <button onClick={clearFilters} className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                  <X className="w-3.5 h-3.5" /> Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                      <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                      <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</th>
                      <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">IP / Device</th>
                      <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Time</th>
                      <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {logs.map(log => {
                      const userName = [log.first_name, log.last_name].filter(Boolean).join(' ') || 'System';
                      const status = getStatusFromAction(log.action);
                      return (
                        <tr key={log.id} className="hover:bg-gray-50 transition-colors group">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold overflow-hidden flex-shrink-0">
                                {log.profile_photo ? (
                                  <img src={getProfilePhotoUrl(log.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                ) : (
                                  getInitials(log.first_name, log.last_name)
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 text-sm truncate">{userName}</p>
                                <p className="text-xs text-gray-500">{ROLE_LABELS[log.user_role || ''] || log.user_role || 'System'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                              {getActionIcon(log.action)}
                              {formatAction(log.action)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-sm text-gray-900 max-w-xs truncate">{buildDescription(log)}</p>
                            {log.target_type && (
                              <p className="text-xs text-gray-500 mt-0.5">{formatAction(log.target_type)}{log.target_id ? ` #${log.target_id}` : ''}</p>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              <Globe className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                              <span className="truncate max-w-[120px]">{log.ip_address || '-'}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5">
                              <Monitor className="w-3 h-3 text-gray-400 flex-shrink-0" />
                              {parseDevice(log.user_agent)}
                            </div>
                          </td>
                          <td className="px-5 py-4">{getStatusIcon(status)}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              {timeAgo(log.created_at)}
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">{new Date(log.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</p>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button onClick={() => setSelectedLog(log)}
                              className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-gray-100">
                {logs.map(log => {
                  const userName = [log.first_name, log.last_name].filter(Boolean).join(' ') || 'System';
                  const status = getStatusFromAction(log.action);
                  return (
                    <div key={log.id} className="p-4" onClick={() => setSelectedLog(log)}>
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold overflow-hidden flex-shrink-0">
                          {log.profile_photo ? (
                            <img src={getProfilePhotoUrl(log.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                          ) : getInitials(log.first_name, log.last_name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-sm text-gray-900 truncate">{userName}</p>
                            {getStatusIcon(status)}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{buildDescription(log)}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                              {getActionIcon(log.action)} {formatAction(log.action)}
                            </span>
                            <span className="text-xs text-gray-400">{timeAgo(log.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-gray-500">
                  Page <span className="font-medium">{pagination?.current_page}</span> of <span className="font-medium">{totalPages}</span>
                  {' · '}<span className="font-medium">{pagination?.total}</span> total logs
                </p>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                    className="p-2 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-40 transition-colors">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pn: number;
                    if (totalPages <= 5) pn = i + 1;
                    else if (page <= 3) pn = i + 1;
                    else if (page >= totalPages - 2) pn = totalPages - 4 + i;
                    else pn = page - 2 + i;
                    return (
                      <button key={pn} onClick={() => setPage(pn)}
                        className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                          pn === page ? 'bg-indigo-600 text-white font-medium' : 'border border-gray-200 hover:bg-white text-gray-600'
                        }`}>
                        {pn}
                      </button>
                    );
                  })}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                    className="p-2 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-40 transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── Detail Modal ────────────────────────────── */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedLog(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg mx-4 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-gray-900">Log Details</h2>
              <button onClick={() => setSelectedLog(null)} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* User info */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold overflow-hidden flex-shrink-0">
                  {selectedLog.profile_photo ? (
                    <img src={getProfilePhotoUrl(selectedLog.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  ) : getInitials(selectedLog.first_name, selectedLog.last_name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900">{[selectedLog.first_name, selectedLog.last_name].filter(Boolean).join(' ') || 'System'}</p>
                  <p className="text-sm text-gray-500">{ROLE_LABELS[selectedLog.user_role || ''] || selectedLog.user_role || 'System'}{selectedLog.email ? ` · ${selectedLog.email}` : ''}</p>
                </div>
                {getStatusIcon(getStatusFromAction(selectedLog.action))}
              </div>

              {/* Grid details */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Action</p>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${getActionColor(selectedLog.action)}`}>
                    {getActionIcon(selectedLog.action)} {formatAction(selectedLog.action)}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Module</p>
                  <p className="font-medium text-gray-900 text-sm">{selectedLog.target_type ? formatAction(selectedLog.target_type) : '-'}{selectedLog.target_id ? ` #${selectedLog.target_id}` : ''}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">IP Address</p>
                  <p className="font-medium text-gray-900 text-sm">{selectedLog.ip_address || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Device</p>
                  <p className="font-medium text-gray-900 text-sm">{parseDevice(selectedLog.user_agent)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-gray-500 mb-1">Timestamp</p>
                  <p className="font-medium text-gray-900 text-sm">{formatDateTime(selectedLog.created_at)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-gray-500 mb-1">Description</p>
                  <p className="font-medium text-gray-900 text-sm">{buildDescription(selectedLog)}</p>
                </div>
              </div>

              {/* Old / New data */}
              {(selectedLog.old_data || selectedLog.new_data) && (
                <div className="pt-4 border-t border-gray-100 space-y-3">
                  {selectedLog.old_data && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Previous Data</p>
                      <pre className="text-xs text-gray-700 bg-red-50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-words border border-red-100">
                        {JSON.stringify(safeParseJson(selectedLog.old_data), null, 2) || selectedLog.old_data}
                      </pre>
                    </div>
                  )}
                  {selectedLog.new_data && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">New Data</p>
                      <pre className="text-xs text-gray-700 bg-green-50 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-words border border-green-100">
                        {JSON.stringify(safeParseJson(selectedLog.new_data), null, 2) || selectedLog.new_data}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* User Agent raw */}
              {selectedLog.user_agent && (
                <div className="pt-4 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Raw User Agent</p>
                  <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3 break-all">{selectedLog.user_agent}</p>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex-shrink-0">
              <button onClick={() => setSelectedLog(null)} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default AuditLogs;
