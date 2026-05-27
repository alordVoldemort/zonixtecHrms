import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout';
import { getProfilePhotoUrl } from '../../services/profileService';
import { authService } from '../../services';
import {
  Search,
  Smartphone,
  SmartphoneCharging,
  ShieldCheck,
  ShieldOff,
  RefreshCw,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Monitor,
  Clock,
  Users,
  Lock,
  Unlock,
  History,
  Globe,
  AlertTriangle,
} from 'lucide-react';

interface DeviceUser {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  profile_photo: string | null;
  device_fingerprint: string | null;
  device_locked: number;
  last_login_at: string | null;
  status: string;
  active_devices: number;
  last_login_log: string | null;
}

interface LoginLog {
  id: number;
  user_id: number;
  device_fingerprint: string | null;
  ip_address: string | null;
  user_agent: string | null;
  status: 'success' | 'blocked' | 'failed';
  message: string | null;
  login_time: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  employee_id: string | null;
  profile_photo: string | null;
}

interface Pagination {
  current_page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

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

const MULTI_DEVICE_ROLES = ['team_lead', 'manager', 'hr_executive', 'hr_admin', 'vp', 'super_admin'];

const getInitials = (f: string | null, l: string | null) =>
  ((f?.[0] || '') + (l?.[0] || '')).toUpperCase() || '??';

const timeAgo = (d: string | null): string => {
  if (!d) return 'Never';
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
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
  return `${browser}${os ? ` / ${os}` : ''}`;
};

type Tab = 'devices' | 'logs';

export const DeviceManagement: React.FC = () => {
  const [tab, setTab] = useState<Tab>('devices');

  // ── Device list state ──────────────────────────────
  const [users, setUsers] = useState<DeviceUser[]>([]);
  const [userPag, setUserPag] = useState<Pagination | null>(null);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userSearchInput, setUserSearchInput] = useState('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);

  // ── Login logs state ───────────────────────────────
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [logPag, setLogPag] = useState<Pagination | null>(null);
  const [logPage, setLogPage] = useState(1);
  const [logStatus, setLogStatus] = useState('');
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  // ── Shared state ───────────────────────────────────
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resetConfirm, setResetConfirm] = useState<DeviceUser | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // ── Fetch users ────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { page: userPage, per_page: 30 };
      if (userSearch.trim()) params.search = userSearch.trim();
      const res = await authService.adminDevices(params);
      if (res.success && res.data) {
        setUsers(res.data.items);
        setUserPag(res.data.pagination);
      }
    } catch {
      setError('Failed to load device data');
    } finally {
      setIsLoadingUsers(false);
    }
  }, [userPage, userSearch]);

  useEffect(() => { if (tab === 'devices') fetchUsers(); }, [fetchUsers, tab]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => { setUserSearch(userSearchInput); setUserPage(1); }, 400);
    return () => clearTimeout(t);
  }, [userSearchInput]);

  // ── Fetch logs ─────────────────────────────────────
  const fetchLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    try {
      const params: Record<string, string | number> = { page: logPage, per_page: 50 };
      if (logStatus) params.status = logStatus;
      const res = await authService.adminLoginLogs(params);
      if (res.success && res.data) {
        setLogs(res.data.items);
        setLogPag(res.data.pagination);
      }
    } catch {
      setError('Failed to load login logs');
    } finally {
      setIsLoadingLogs(false);
    }
  }, [logPage, logStatus]);

  useEffect(() => { if (tab === 'logs') fetchLogs(); }, [fetchLogs, tab]);

  // ── Reset device ───────────────────────────────────
  const handleReset = async () => {
    if (!resetConfirm) return;
    setIsResetting(true);
    try {
      const res = await authService.adminResetDevice(resetConfirm.id);
      if (res.success) {
        setSuccessMsg(res.message || 'Device reset successfully');
        setResetConfirm(null);
        fetchUsers();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        setError(res.message || 'Failed to reset device');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to reset device');
    } finally {
      setIsResetting(false);
    }
  };

  // ── Stats ──────────────────────────────────────────
  const totalUsers = userPag?.total || 0;
  const lockedCount = users.filter(u => u.device_locked).length;
  const unlockedCount = users.filter(u => !u.device_locked).length;
  const restrictedCount = users.filter(u => !MULTI_DEVICE_ROLES.includes(u.role)).length;

  // ── Pagination helper ──────────────────────────────
  const PaginationControls = ({ pag, page, setPage }: { pag: Pagination | null; page: number; setPage: (p: number) => void }) => {
    const totalPages = pag?.total_pages || 1;
    return (
      <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Page <span className="font-medium">{pag?.current_page}</span> of <span className="font-medium">{totalPages}</span>
          {' · '}<span className="font-medium">{pag?.total}</span> total
        </p>
        <div className="flex items-center gap-1">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}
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
          <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages}
            className="p-2 border border-gray-200 rounded-lg hover:bg-white disabled:opacity-40 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout role="super_admin" title="Device Management">
      <div className="flex flex-col gap-5">

        {/* ─── Success / Error Toasts ─────────────── */}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {successMsg}
            <button onClick={() => setSuccessMsg(null)} className="ml-auto"><X className="w-4 h-4" /></button>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            <button onClick={() => setError(null)} className="ml-auto"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* ─── Header Banner ──────────────────────── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-800 via-slate-900 to-indigo-950 p-5 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                <Smartphone className="w-6 h-6" /> Device Management
              </h1>
              <p className="mt-1 text-slate-300 text-sm">Manage employee device locks and monitor login activity</p>
            </div>
          </div>
        </div>

        {/* ─── Stats ──────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: totalUsers, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { label: 'Device Locked', value: lockedCount, icon: Lock, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Unlocked', value: unlockedCount, icon: Unlock, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Single Device', value: restrictedCount, icon: ShieldCheck, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${s.bg}`}><s.icon className={`w-5 h-5 ${s.color}`} /></div>
                <div>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ─── Tabs ───────────────────────────────── */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          {([
            { key: 'devices' as Tab, label: 'Device Status', icon: Monitor },
            { key: 'logs' as Tab, label: 'Login Logs', icon: History },
          ]).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === t.key ? 'bg-white shadow-sm text-indigo-700' : 'text-gray-500 hover:text-gray-700'
              }`}>
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {/* ─── Devices Tab ────────────────────────── */}
        {tab === 'devices' && (
          <>
            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search by name, email, employee ID..."
                value={userSearchInput} onChange={e => setUserSearchInput(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent" />
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              {isLoadingUsers ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
                </div>
              ) : users.length === 0 ? (
                <div className="py-16 text-center text-gray-500">No users found</div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Employee</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Device Lock</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Restriction</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Last Login</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Devices</th>
                          <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {users.map(u => {
                          const isRestricted = !MULTI_DEVICE_ROLES.includes(u.role);
                          return (
                            <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold overflow-hidden flex-shrink-0">
                                    {u.profile_photo ? (
                                      <img src={getProfilePhotoUrl(u.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                    ) : getInitials(u.first_name, u.last_name)}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-medium text-gray-900 text-sm truncate">{u.first_name} {u.last_name}</p>
                                    <p className="text-xs text-gray-500 truncate">{u.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-4">
                                <span className="text-sm text-gray-700">{ROLE_LABELS[u.role] || u.role}</span>
                              </td>
                              <td className="px-5 py-4">
                                {u.device_locked ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                                    <Lock className="w-3 h-3" /> Locked
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                                    <Unlock className="w-3 h-3" /> Unlocked
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-4">
                                {isRestricted ? (
                                  <span className="inline-flex items-center gap-1 text-xs text-purple-600">
                                    <ShieldCheck className="w-3.5 h-3.5" /> Single device
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                    <ShieldOff className="w-3.5 h-3.5" /> Multi device
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                                  {timeAgo(u.last_login_at)}
                                </div>
                              </td>
                              <td className="px-5 py-4">
                                <span className="inline-flex items-center gap-1 text-sm text-gray-700">
                                  <SmartphoneCharging className="w-3.5 h-3.5 text-gray-400" />
                                  {u.active_devices}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                {u.device_locked && (
                                  <button onClick={() => setResetConfirm(u)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors">
                                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-gray-100">
                    {users.map(u => {
                      const isRestricted = !MULTI_DEVICE_ROLES.includes(u.role);
                      return (
                        <div key={u.id} className="p-4 flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold overflow-hidden flex-shrink-0">
                            {u.profile_photo ? (
                              <img src={getProfilePhotoUrl(u.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                            ) : getInitials(u.first_name, u.last_name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm text-gray-900">{u.first_name} {u.last_name}</p>
                            <p className="text-xs text-gray-500">{ROLE_LABELS[u.role] || u.role} · {u.email}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {u.device_locked ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                                  <Lock className="w-3 h-3" /> Locked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                                  <Unlock className="w-3 h-3" /> Unlocked
                                </span>
                              )}
                              {isRestricted && (
                                <span className="text-xs text-purple-600">Single device</span>
                              )}
                              <span className="text-xs text-gray-400">{timeAgo(u.last_login_at)}</span>
                            </div>
                          </div>
                          {u.device_locked && (
                            <button onClick={() => setResetConfirm(u)}
                              className="px-2.5 py-1.5 text-xs text-orange-700 bg-orange-50 rounded-lg">
                              Reset
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <PaginationControls pag={userPag} page={userPage} setPage={setUserPage} />
                </>
              )}
            </div>
          </>
        )}

        {/* ─── Login Logs Tab ─────────────────────── */}
        {tab === 'logs' && (
          <>
            {/* Filter */}
            <div className="flex gap-3 items-center">
              <select value={logStatus} onChange={e => { setLogStatus(e.target.value); setLogPage(1); }}
                className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 bg-white">
                <option value="">All Statuses</option>
                <option value="success">Success</option>
                <option value="blocked">Blocked</option>
                <option value="failed">Failed</option>
              </select>
              <button onClick={() => fetchLogs()}
                className="flex items-center gap-1.5 px-3 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              {isLoadingLogs ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-7 h-7 text-indigo-500 animate-spin" />
                </div>
              ) : logs.length === 0 ? (
                <div className="py-16 text-center text-gray-500">No login logs found</div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Message</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">IP / Device</th>
                          <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {logs.map(log => (
                          <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold overflow-hidden flex-shrink-0">
                                  {log.profile_photo ? (
                                    <img src={getProfilePhotoUrl(log.profile_photo)!} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                  ) : getInitials(log.first_name, log.last_name)}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-900 text-sm">{[log.first_name, log.last_name].filter(Boolean).join(' ') || 'Unknown'}</p>
                                  <p className="text-xs text-gray-500">{log.employee_id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              {log.status === 'success' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                                  <CheckCircle2 className="w-3 h-3" /> Success
                                </span>
                              )}
                              {log.status === 'blocked' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                  <AlertTriangle className="w-3 h-3" /> Blocked
                                </span>
                              )}
                              {log.status === 'failed' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                                  <AlertCircle className="w-3 h-3" /> Failed
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-4">
                              <p className="text-sm text-gray-700 max-w-xs truncate">{log.message || '-'}</p>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-1.5 text-sm text-gray-600">
                                <Globe className="w-3.5 h-3.5 text-gray-400" /> {log.ip_address || '-'}
                              </div>
                              <p className="text-xs text-gray-500 mt-0.5">{parseDevice(log.user_agent)}</p>
                            </td>
                            <td className="px-5 py-4">
                              <p className="text-sm text-gray-600">{timeAgo(log.login_time)}</p>
                              <p className="text-xs text-gray-500">{new Date(log.login_time).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PaginationControls pag={logPag} page={logPage} setPage={setLogPage} />
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* ─── Reset Confirmation Modal ─────────────── */}
      {resetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !isResetting && setResetConfirm(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-sm mx-4 shadow-2xl">
            <div className="p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7 text-orange-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Reset Device Lock</h3>
              <p className="text-sm text-gray-600 mb-1">
                This will unlock the device for:
              </p>
              <p className="font-semibold text-gray-900 mb-4">
                {resetConfirm.first_name} {resetConfirm.last_name}
              </p>
              <p className="text-xs text-gray-500 mb-6">
                They will be able to login from any device. The device will lock again on their next login.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setResetConfirm(null)} disabled={isResetting}
                  className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
                  Cancel
                </button>
                <button onClick={handleReset} disabled={isResetting}
                  className="flex-1 px-4 py-2.5 bg-orange-600 text-white rounded-xl text-sm font-medium hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5">
                  {isResetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                  {isResetting ? 'Resetting...' : 'Reset Device'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default DeviceManagement;
