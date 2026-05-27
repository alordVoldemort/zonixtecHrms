import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout';
import { getProfilePhotoUrl } from '../../services/profileService';
import api from '../../services/api';
import {
  Mail, Send, Inbox, Search, RefreshCw, ChevronLeft, ChevronRight,
  X, Loader2, AlertCircle, CheckCircle2, XCircle, User, Filter,
  Calendar, Tag, ArrowLeft, SlidersHorizontal, Clock, ChevronDown, Database,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────────

interface SentEmail {
  id: number;
  from_email: string;
  from_name: string;
  to_email: string;
  to_name: string | null;
  subject: string;
  body_html: string | null;
  body_text: string | null;
  email_type: string;
  status: 'sent' | 'failed';
  error_message: string | null;
  sent_at: string;
  first_name: string | null;
  last_name: string | null;
  employee_id: string | null;
  profile_photo: string | null;
}

interface InboxEmail {
  uid: number;
  msgno: number;
  subject: string;
  from: string;
  to: string;
  date: string;
  seen: boolean;
  answered: boolean;
  flagged: boolean;
  size: number;
}

interface InboxEmailDetail {
  uid: number;
  subject: string;
  from: string;
  to: string;
  date: string;
  body_html: string;
  body_text: string;
}

interface MailAccount {
  key: string;
  label: string;
  email: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  employee_id: string;
  profile_photo: string | null;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const EMAIL_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'otp', label: 'OTP' },
  { value: 'welcome', label: 'Welcome' },
  { value: 'password_reset', label: 'Password Reset' },
  { value: 'task_assigned', label: 'Task Assigned' },
  { value: 'salary_slip', label: 'Salary Slip' },
  { value: 'general', label: 'General' },
];

const TYPE_CONFIG: Record<string, { bg: string; text: string; dot: string }> = {
  otp:            { bg: 'bg-violet-50', text: 'text-violet-700', dot: 'bg-violet-400' },
  welcome:        { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-400' },
  password_reset: { bg: 'bg-rose-50', text: 'text-rose-700', dot: 'bg-rose-400' },
  task_assigned:  { bg: 'bg-sky-50', text: 'text-sky-700', dot: 'bg-sky-400' },
  salary_slip:    { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-400' },
  general:        { bg: 'bg-slate-50', text: 'text-slate-600', dot: 'bg-slate-400' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatFullDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'long',
    year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function initials(name: string | null, fallback: string): string {
  if (!name) return fallback.charAt(0).toUpperCase();
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
}

const AVATAR_COLORS = [
  'from-blue-500 to-indigo-600', 'from-violet-500 to-purple-600',
  'from-rose-500 to-pink-600',   'from-amber-500 to-orange-600',
  'from-teal-500 to-emerald-600','from-sky-500 to-cyan-600',
];
function avatarColor(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

// ── Sub-components ────────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.general;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {type.replace('_', ' ')}
    </span>
  );
}

function Avatar({ name, photo, size = 'md' }: { name: string; photo?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  const color = avatarColor(name);
  if (photo) {
    return (
      <div className={`${sz} rounded-full overflow-hidden flex-shrink-0`}>
        <img
          src={photo}
          alt={name}
          className="w-full h-full object-cover"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
      </div>
    );
  }
  return (
    <div className={`${sz} rounded-full flex-shrink-0 bg-gradient-to-br ${color} flex items-center justify-center text-white font-semibold`}>
      {initials(name, name)}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

type FolderKey = 'inbox' | 'imap-sent' | 'sent-logs';

export function EmailCenter() {
  const [activeFolder, setActiveFolder] = useState<FolderKey>('inbox');
  const [showFilters, setShowFilters]   = useState(false);

  // Sent Logs
  const [sentEmails, setSentEmails]     = useState<SentEmail[]>([]);
  const [sentMeta, setSentMeta]         = useState<PaginationMeta>({ total: 0, page: 1, per_page: 20, pages: 0 });
  const [sentLoading, setSentLoading]   = useState(false);
  const [sentSearch, setSentSearch]     = useState('');
  const [sentType, setSentType]         = useState('');
  const [sentStatus, setSentStatus]     = useState('');
  const [sentUser, setSentUser]         = useState('');
  const [sentDateFrom, setSentDateFrom] = useState('');
  const [sentDateTo, setSentDateTo]     = useState('');
  const [sentPage, setSentPage]         = useState(1);
  const [selectedSent, setSelectedSent]   = useState<SentEmail | null>(null);
  const [selectedSentFull, setSelectedSentFull] = useState<SentEmail | null>(null);
  const [sentLoading2, setSentLoading2]   = useState(false);

  // IMAP
  const [inboxEmails, setInboxEmails]       = useState<InboxEmail[]>([]);
  const [inboxMeta, setInboxMeta]           = useState<PaginationMeta>({ total: 0, page: 1, per_page: 20, pages: 0 });
  const [inboxLoading, setInboxLoading]     = useState(false);
  const [inboxPage, setInboxPage]           = useState(1);
  const [inboxAvailable, setInboxAvailable] = useState<boolean | null>(null);
  const [inboxMessage, setInboxMessage]     = useState('');
  const [selectedInbox, setSelectedInbox]   = useState<InboxEmailDetail | null>(null);
  const [inboxLoading2, setInboxLoading2]   = useState(false);

  // Shared
  const [accounts, setAccounts]       = useState<MailAccount[]>([]);
  const [activeAccount]               = useState('somesh');
  const [employees, setEmployees]     = useState<Employee[]>([]);
  const [mailFolders, setMailFolders] = useState<Record<string, string[]>>({});

  const hasFilters = !!(sentSearch || sentType || sentStatus || sentUser || sentDateFrom || sentDateTo);
  const imapFolder  = activeFolder === 'imap-sent' ? 'Sent' : 'INBOX';
  const unreadCount = activeFolder === 'inbox' ? inboxEmails.filter(e => !e.seen).length : 0;
  const activeAccInfo = accounts.find(a => a.key === activeAccount)
    ?? { key: 'somesh', label: 'Somesh Business', email: 'somesh@business.zonixtec.com' };
  const hasSelection = !!(selectedSent || selectedInbox || inboxLoading2);

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const fetchFolders = useCallback((account: string) => {
    if (mailFolders[account]) return;
    api.get('/admin/email/folders', { params: { account } })
      .then(res => {
        const list: string[] = res.data?.data ?? [];
        setMailFolders(prev => ({ ...prev, [account]: list }));
      })
      .catch(() => {});
  }, [mailFolders]);

  // ── Data fetchers ────────────────────────────────────────────────────────────

  useEffect(() => {
    api.get('/employees?per_page=500').then((res) => {
      const d = res.data?.data?.items ?? res.data?.items ?? res.data?.data ?? res.data?.employees ?? [];
      setEmployees(Array.isArray(d) ? d : []);
    }).catch(() => {});

    api.get('/admin/email/accounts').then((res) => {
      const list: MailAccount[] = res.data?.data ?? [];
      setAccounts(list);
    }).catch(() => {
      setAccounts([{ key: 'somesh', label: 'Somesh Business', email: 'somesh@business.zonixtec.com' }]);
    });
  }, []);

  const fetchSent = useCallback(async (page: number) => {
    setSentLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), per_page: '20' };
      if (sentSearch)   params.search    = sentSearch;
      if (sentType)     params.type      = sentType;
      if (sentStatus)   params.status    = sentStatus;
      if (sentUser)     params.user_id   = sentUser;
      if (sentDateFrom) params.date_from = sentDateFrom;
      if (sentDateTo)   params.date_to   = sentDateTo;
      const res = await api.get('/admin/email/sent', { params });
      setSentEmails(res.data?.data ?? []);
      setSentMeta(res.data?.meta ?? { total: 0, page, per_page: 20, pages: 0 });
    } catch { setSentEmails([]); } finally { setSentLoading(false); }
  }, [sentSearch, sentType, sentStatus, sentUser, sentDateFrom, sentDateTo]);

  useEffect(() => {
    if (activeFolder === 'sent-logs') fetchSent(sentPage);
  }, [activeFolder, sentPage, fetchSent]);

  const fetchInbox = useCallback(async (page: number, account: string, folder: string) => {
    setInboxLoading(true);
    setInboxAvailable(null);
    setInboxEmails([]);
    setInboxMessage('');
    try {
      const resolvedFolder = folder === 'INBOX'
        ? 'INBOX'
        : (mailFolders[account]?.find(f =>
            ['sent', 'inbox.sent', 'sent messages', 'inbox.sent messages',
             'sent items', 'sent mail', 'sentmail'].includes(f.toLowerCase().trim())
          ) ?? folder);
      const res = await api.get('/admin/email/inbox', { params: { page, per_page: 20, account, folder: resolvedFolder } });
      setInboxEmails(res.data?.data ?? []);
      setInboxMeta(res.data?.meta ?? { total: 0, page, per_page: 20, pages: 0 });
      setInboxAvailable(res.data?.imap_available ?? null);
      setInboxMessage(res.data?.message ?? '');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Could not reach the mail server.';
      setInboxEmails([]);
      setInboxAvailable(false);
      setInboxMessage(msg);
    } finally { setInboxLoading(false); }
  }, [mailFolders]);

  useEffect(() => {
    if (activeFolder === 'inbox' || activeFolder === 'imap-sent') {
      fetchFolders(activeAccount);
      fetchInbox(inboxPage, activeAccount, imapFolder);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFolder, inboxPage, activeAccount, imapFolder]);

  const openSentEmail = async (email: SentEmail) => {
    setSelectedSent(email);
    setSelectedSentFull(null);
    setSentLoading2(true);
    try {
      const res = await api.get(`/admin/email/sent/${email.id}`);
      setSelectedSentFull(res.data?.data ?? null);
    } catch { setSelectedSentFull(null); } finally { setSentLoading2(false); }
  };

  const openInboxEmail = async (email: InboxEmail) => {
    setInboxLoading2(true);
    setSelectedInbox(null);
    try {
      const res = await api.get(`/admin/email/inbox/${email.uid}`, {
        params: { account: activeAccount, folder: imapFolder },
      });
      setSelectedInbox(res.data?.data ?? null);
    } catch { setSelectedInbox(null); } finally { setInboxLoading2(false); }
  };

  const clearFilters = () => {
    setSentSearch(''); setSentType(''); setSentStatus('');
    setSentUser(''); setSentDateFrom(''); setSentDateTo('');
    setSentPage(1);
  };

  const switchFolder = (folder: FolderKey) => {
    setActiveFolder(folder);
    setSelectedSent(null);
    setSelectedSentFull(null);
    setSelectedInbox(null);
    setInboxPage(1);
    setSentPage(1);
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <DashboardLayout role="super_admin" title="Email Center" noPadding>
      <div className="flex h-full overflow-hidden bg-gray-50">

        {/* ══════ LEFT SIDEBAR — Email List ══════ */}
        <div className={`w-full md:w-[340px] lg:w-[380px] flex-shrink-0 border-r border-gray-200 flex flex-col bg-white overflow-hidden ${hasSelection ? 'hidden md:flex' : 'flex'}`}>

          {/* Sidebar Header */}
          <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-xl font-bold text-gray-900">Email Center</h1>
              <button
                onClick={() => {
                  if (activeFolder === 'sent-logs') fetchSent(sentPage);
                  else fetchInbox(inboxPage, activeAccount, imapFolder);
                }}
                className="w-9 h-9 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-full flex items-center justify-center transition-all"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* Account badge */}
            <div className="flex items-center gap-2 mb-3 px-2 py-1.5 bg-blue-50 rounded-xl">
              <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                <Mail className="w-3 h-3 text-white" />
              </div>
              <p className="text-xs text-blue-700 font-medium truncate">{activeAccInfo.email}</p>
            </div>

            {/* Folder tabs */}
            <div className="flex gap-1">
              {([
                { key: 'inbox'     as FolderKey, icon: Inbox,    label: 'Inbox',   badge: unreadCount     },
                { key: 'imap-sent' as FolderKey, icon: Send,     label: 'Sent',    badge: 0               },
                { key: 'sent-logs' as FolderKey, icon: Database, label: 'Logs',    badge: 0               },
              ]).map(({ key, icon: Icon, label, badge }) => (
                <button
                  key={key}
                  onClick={() => switchFolder(key)}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    activeFolder === key
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                  {badge > 0 && (
                    <span className={`min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full flex items-center justify-center ${
                      activeFolder === key ? 'bg-white/25 text-white' : 'bg-blue-600 text-white'
                    }`}>
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Search + filter bar (Sent Logs only) */}
            {activeFolder === 'sent-logs' && (
              <div className="mt-3 space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search emails…"
                    value={sentSearch}
                    onChange={(e) => { setSentSearch(e.target.value); setSentPage(1); }}
                    className="w-full pl-10 pr-8 py-2.5 bg-gray-100 border-0 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
                  />
                  {sentSearch && (
                    <button onClick={() => { setSentSearch(''); setSentPage(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setShowFilters(f => !f)}
                    className={`flex-1 flex items-center justify-center gap-1 py-1.5 text-xs rounded-lg border transition-colors ${
                      showFilters || hasFilters
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Filters
                    {hasFilters && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 ml-0.5" />}
                    <ChevronDown className={`w-3 h-3 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                  </button>
                  {hasFilters && (
                    <button onClick={clearFilters} className="px-2.5 py-1.5 text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors">
                      Clear
                    </button>
                  )}
                </div>
                {showFilters && (
                  <div className="space-y-2 pt-1 border-t border-gray-100">
                    <div>
                      <label className="flex items-center gap-1 text-[11px] font-medium text-gray-400 mb-0.5"><User className="w-3 h-3" /> Employee</label>
                      <select value={sentUser} onChange={(e) => { setSentUser(e.target.value); setSentPage(1); }}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                        <option value="">All Employees</option>
                        {employees.map(emp => (
                          <option key={emp.id} value={String(emp.id)}>{emp.first_name} {emp.last_name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-1.5">
                      <div className="flex-1">
                        <label className="flex items-center gap-1 text-[11px] font-medium text-gray-400 mb-0.5"><Tag className="w-3 h-3" /> Type</label>
                        <select value={sentType} onChange={(e) => { setSentType(e.target.value); setSentPage(1); }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                          {EMAIL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                      </div>
                      <div className="flex-1">
                        <label className="flex items-center gap-1 text-[11px] font-medium text-gray-400 mb-0.5"><Filter className="w-3 h-3" /> Status</label>
                        <select value={sentStatus} onChange={(e) => { setSentStatus(e.target.value); setSentPage(1); }}
                          className="w-full px-2 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                          <option value="">All</option>
                          <option value="sent">Sent ✓</option>
                          <option value="failed">Failed ✗</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="flex items-center gap-1 text-[11px] font-medium text-gray-400 mb-0.5"><Calendar className="w-3 h-3" /> Date Range</label>
                      <div className="flex gap-1 items-center">
                        <input type="date" value={sentDateFrom} onChange={(e) => { setSentDateFrom(e.target.value); setSentPage(1); }}
                          className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                        <span className="text-gray-300 text-xs">–</span>
                        <input type="date" value={sentDateTo} onChange={(e) => { setSentDateTo(e.target.value); setSentPage(1); }}
                          className="flex-1 min-w-0 px-2 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Email list body ── */}
          <div className="flex-1 overflow-y-auto min-h-0">

            {/* SENT LOGS list */}
            {activeFolder === 'sent-logs' && (
              sentLoading ? (
                <div className="flex items-center justify-center h-40">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                </div>
              ) : sentEmails.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-500 p-6">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                    <Database className="w-8 h-8 text-gray-300" />
                  </div>
                  <p className="font-medium text-gray-600 text-sm">No emails found</p>
                  <p className="text-xs text-gray-400 mt-1">Try adjusting your filters</p>
                </div>
              ) : (
                <div className="py-1">
                  {sentEmails.map(email => {
                    const recipientName = email.first_name
                      ? `${email.first_name} ${email.last_name}`
                      : email.to_name || email.to_email;
                    const isSelected = selectedSent?.id === email.id;
                    return (
                      <div
                        key={email.id}
                        onClick={() => isSelected ? (setSelectedSent(null), setSelectedSentFull(null)) : openSentEmail(email)}
                        className={`flex items-center gap-3 px-3 py-2.5 mx-1 rounded-xl cursor-pointer transition-all ${
                          isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="relative flex-shrink-0">
                          <Avatar
                            name={recipientName}
                            photo={email.profile_photo ? getProfilePhotoUrl(email.profile_photo)! : null}
                            size="md"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="font-medium text-sm truncate text-gray-800">{recipientName}</h3>
                            <span className="text-[11px] text-gray-400 flex-shrink-0 ml-2">{formatDate(email.sent_at)}</span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <p className="text-xs truncate text-gray-500">{email.subject}</p>
                            {email.status === 'failed' ? (
                              <span className="ml-2 flex-shrink-0 text-[10px] text-rose-600">✗</span>
                            ) : (
                              <span className="ml-2 flex-shrink-0 text-[10px] text-emerald-600">✓</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {/* INBOX / IMAP SENT list */}
            {(activeFolder === 'inbox' || activeFolder === 'imap-sent') && (
              inboxLoading ? (
                <div className="flex items-center justify-center h-40">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                </div>
              ) : inboxAvailable === false ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-500 p-6 text-center">
                  <AlertCircle className="w-10 h-10 text-amber-400 mb-3" />
                  <p className="font-medium text-gray-700 text-sm">Mailbox unavailable</p>
                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">{inboxMessage || 'IMAP not configured.'}</p>
                  <button
                    onClick={() => fetchInbox(inboxPage, activeAccount, imapFolder)}
                    className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-full transition-colors flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry
                  </button>
                </div>
              ) : inboxEmails.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 p-6 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                    {activeFolder === 'imap-sent' ? <Send className="w-8 h-8 text-gray-300" /> : <Inbox className="w-8 h-8 text-gray-300" />}
                  </div>
                  <p className="font-medium text-gray-600 text-sm">
                    {inboxMessage || (activeFolder === 'imap-sent' ? 'Sent folder is empty' : 'Inbox is empty')}
                  </p>
                </div>
              ) : (
                <div className="py-1">
                  {inboxEmails.map(email => {
                    const isUnread    = !email.seen && activeFolder === 'inbox';
                    const displayName = activeFolder === 'imap-sent' ? email.to : email.from;
                    const isSelected  = selectedInbox?.uid === email.uid;
                    return (
                      <div
                        key={email.uid}
                        onClick={() => openInboxEmail(email)}
                        className={`flex items-center gap-3 px-3 py-2.5 mx-1 rounded-xl cursor-pointer transition-all ${
                          isSelected ? 'bg-blue-50' : isUnread ? 'hover:bg-blue-50/50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="relative flex-shrink-0">
                          <Avatar name={displayName || '?'} size="md" />
                          {isUnread && (
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-blue-600 border-2 border-white rounded-full" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className={`text-sm truncate ${
                              isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-700'
                            }`}>
                              {activeFolder === 'imap-sent'
                                ? <span className="flex items-center gap-1"><span className="text-[11px] text-gray-400 font-normal">To:</span>{displayName}</span>
                                : displayName
                              }
                            </h3>
                            <span className="text-[11px] text-gray-400 flex-shrink-0 ml-2">{formatDate(email.date)}</span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <p className={`text-xs truncate ${
                              isUnread ? 'font-medium text-gray-700' : 'text-gray-500'
                            }`}>
                              {email.subject || '(no subject)'}
                            </p>
                            {isUnread && (
                              <span className="ml-2 flex-shrink-0 min-w-[18px] h-[18px] bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                                1
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>

          {/* Pagination bar */}
          {(() => {
            const isLogs   = activeFolder === 'sent-logs';
            const meta     = isLogs ? sentMeta   : inboxMeta;
            const page     = isLogs ? sentPage   : inboxPage;
            const setPage  = isLogs ? setSentPage : setInboxPage;
            if (meta.pages <= 1) return null;
            return (
              <div className="flex-shrink-0 flex items-center justify-between px-4 py-2.5 border-t border-gray-200 bg-gray-50">
                <span className="text-xs text-gray-400">
                  {(page - 1) * meta.per_page + 1}–{Math.min(page * meta.per_page, meta.total)} of {meta.total}
                </span>
                <div className="flex items-center gap-0.5">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                    className="p-1 rounded-lg border border-gray-200 bg-white text-gray-500 disabled:opacity-30 hover:bg-gray-100 transition-colors">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs text-gray-500 px-2">{page} / {meta.pages}</span>
                  <button onClick={() => setPage(p => Math.min(meta.pages, p + 1))} disabled={page >= meta.pages}
                    className="p-1 rounded-lg border border-gray-200 bg-white text-gray-500 disabled:opacity-30 hover:bg-gray-100 transition-colors">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}
        </div>

        {/* ══════ RIGHT — Reading Pane ══════ */}
        <div className={`flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden ${
          !hasSelection ? 'hidden md:flex' : 'flex'
        }`}>

          {/* Empty state */}
          {!hasSelection && (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                <Mail className="w-9 h-9 text-gray-300" />
              </div>
              <div>
                <p className="text-base font-semibold text-gray-500">Select a message to read</p>
                <p className="text-sm text-gray-400 mt-1">Choose an email from the left pane</p>
              </div>
            </div>
          )}

          {/* Loading inbox email */}
          {inboxLoading2 && !selectedInbox && (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          )}

          {/* SENT LOG detail */}
          {selectedSent && (
            <>
              {/* Header */}
              <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => { setSelectedSent(null); setSelectedSentFull(null); }}
                    className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <div className="relative">
                    <Avatar name={selectedSent.from_name || selectedSent.from_email} size="md" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-sm text-gray-900">{selectedSent.from_name || selectedSent.from_email}</h2>
                    <p className="text-xs text-gray-500">to {selectedSent.first_name ? `${selectedSent.first_name} ${selectedSent.last_name}` : selectedSent.to_email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <TypeBadge type={selectedSent.email_type} />
                  {selectedSent.status === 'failed' ? (
                    <span className="inline-flex items-center gap-1 text-xs text-rose-600 bg-rose-50 px-2 py-1 rounded-lg border border-rose-100 font-medium">
                      <XCircle className="w-3.5 h-3.5" /> Failed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
                    </span>
                  )}
                  <button onClick={() => { setSelectedSent(null); setSelectedSentFull(null); }}
                    className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-700 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Subject + meta */}
              <div className="flex-shrink-0 px-6 py-4 bg-white border-b border-gray-100">
                <h1 className="text-lg font-bold text-gray-900 mb-3">{selectedSent.subject}</h1>
                <div className="grid grid-cols-[48px_1fr] gap-y-1.5 text-sm">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-0.5">From</span>
                  <span className="text-gray-800">{selectedSent.from_name} <span className="text-gray-400 text-xs">&lt;{selectedSent.from_email}&gt;</span></span>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-0.5">To</span>
                  <span className="text-gray-800">
                    {selectedSent.first_name ? `${selectedSent.first_name} ${selectedSent.last_name}` : selectedSent.to_name || selectedSent.to_email}
                    <span className="text-gray-400 text-xs ml-1">&lt;{selectedSent.to_email}&gt;</span>
                    {selectedSent.employee_id && <span className="ml-2 text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">{selectedSent.employee_id}</span>}
                  </span>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-0.5">Date</span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />{formatFullDate(selectedSent.sent_at)}
                  </span>
                </div>
                {selectedSent.error_message && (
                  <div className="mt-3 flex items-start gap-2 p-2.5 bg-rose-50 rounded-lg border border-rose-100">
                    <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-rose-700">{selectedSent.error_message}</p>
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6 min-h-0 bg-white">
                {sentLoading2 ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-7 h-7 text-blue-500 animate-spin" />
                  </div>
                ) : selectedSentFull?.body_html ? (
                  <iframe srcDoc={selectedSentFull.body_html} className="w-full min-h-[500px] border-0" sandbox="allow-same-origin" title="Email body" />
                ) : selectedSentFull?.body_text ? (
                  <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans leading-relaxed">{selectedSentFull.body_text}</pre>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-300">
                    <Mail className="w-10 h-10 mb-2" />
                    <p className="text-sm">No body content</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* INBOX / IMAP SENT detail */}
          {selectedInbox && (
            <>
              {/* Header */}
              <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedInbox(null)}
                    className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <Avatar name={activeFolder === 'imap-sent' ? selectedInbox.to : selectedInbox.from} size="md" />
                  <div>
                    <h2 className="font-semibold text-sm text-gray-900">
                      {activeFolder === 'imap-sent' ? selectedInbox.from : selectedInbox.from}
                    </h2>
                    <p className="text-xs text-gray-500">to {selectedInbox.to}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedInbox(null)}
                  className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-700 transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Subject + meta */}
              <div className="flex-shrink-0 px-6 py-4 bg-white border-b border-gray-100">
                <h1 className="text-lg font-bold text-gray-900 mb-3">{selectedInbox.subject || '(no subject)'}</h1>
                <div className="grid grid-cols-[48px_1fr] gap-y-1.5 text-sm">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-0.5">From</span>
                  <span className="text-gray-800">{selectedInbox.from}</span>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-0.5">To</span>
                  <span className="text-gray-800">{selectedInbox.to}</span>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide pt-0.5">Date</span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />{formatFullDate(selectedInbox.date)}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6 min-h-0 bg-white">
                {selectedInbox.body_html ? (
                  <iframe srcDoc={selectedInbox.body_html} className="w-full min-h-[500px] border-0" sandbox="allow-same-origin" title="Email body" />
                ) : selectedInbox.body_text ? (
                  <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans leading-relaxed">{selectedInbox.body_text}</pre>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-300">
                    <Mail className="w-10 h-10 mb-2" />
                    <p className="text-sm">No body content</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}