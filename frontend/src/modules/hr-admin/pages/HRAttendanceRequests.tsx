import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../../components/layout';
import api from '../../../services/api';
import {
  Clock, Calendar, RefreshCw, CheckCircle2, XCircle, AlertTriangle,
  Filter, User, ChevronDown, FileText, MessageSquare, Search,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────
interface MissedPunchRequest {
  id: number;
  employee_name: string;
  employee_id: number;
  department: string;
  request_date: string;
  request_type: 'missed_punch_in' | 'missed_punch_out' | 'both';
  expected_punch_in: string | null;
  expected_punch_out: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  review_note: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface HalfDayRequest {
  id: number;
  employee_name: string;
  employee_id: number;
  department: string;
  request_date: string;
  half_type: 'first_half' | 'second_half';
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  outcome: 'half_day' | 'lop' | null;
  actual_hours: number | null;
  review_note: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface Stats {
  missed_punch: { pending: number; approved: number; rejected: number };
  half_day: { pending: number; approved: number; rejected: number };
}

// ── Status Badge ──────────────────────────────────────────────────────
const StatusBadge = ({ status, outcome }: { status: string; outcome?: string | null }) => {
  if (status === 'approved' && outcome === 'lop')
    return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Approved · LOP</span>;
  if (status === 'approved' && outcome === 'half_day')
    return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Approved · Half Day</span>;
  if (status === 'approved')
    return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">Approved</span>;
  if (status === 'rejected')
    return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Rejected</span>;
  return <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Pending</span>;
};

const fmt = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// ── Action Modal ──────────────────────────────────────────────────────
interface ActionModalProps {
  type: 'approve' | 'reject';
  requestType: 'missed_punch' | 'half_day';
  requestId: number;
  employeeName: string;
  onClose: () => void;
  onDone: () => void;
}

const ActionModal = ({ type, requestType, requestId, employeeName, onClose, onDone }: ActionModalProps) => {
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'reject' && !note.trim()) { setError('Please provide a reason for rejection'); return; }
    setSubmitting(true);
    try {
      const endpoint = type === 'approve'
        ? `/attendance-requests/${requestId}/approve?type=${requestType}`
        : `/attendance-requests/${requestId}/reject?type=${requestType}`;
      await api.put(endpoint, { review_note: note });
      onDone();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const isApprove = type === 'approve';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className={`px-5 py-4 ${isApprove ? 'bg-gradient-to-r from-green-600 to-emerald-500' : 'bg-gradient-to-r from-red-600 to-rose-500'}`}>
          <div className="flex items-center gap-3">
            {isApprove
              ? <CheckCircle2 className="w-6 h-6 text-white" />
              : <XCircle className="w-6 h-6 text-white" />}
            <div>
              <h2 className="text-base font-bold text-white">{isApprove ? 'Approve' : 'Reject'} Request</h2>
              <p className="text-xs text-white/80">{employeeName} · {requestType === 'missed_punch' ? 'Missed Punch' : 'Half Day'}</p>
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {isApprove && requestType === 'half_day' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex gap-2.5">
              <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-xs text-blue-700">
                On approval, actual working hours will be checked automatically.
                <br /><strong>≥ 4 hours:</strong> Half Day &nbsp;|&nbsp; <strong>&lt; 4 hours:</strong> Loss of Pay (LOP)
              </p>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Note {type === 'reject' && <span className="text-red-500">*</span>}
              {type === 'approve' && <span className="text-gray-400 font-normal">(optional)</span>}
            </label>
            <textarea rows={3} value={note} onChange={e => { setNote(e.target.value); setError(''); }}
              placeholder={isApprove ? 'Add an optional note for the employee...' : 'Provide a reason for rejection...'}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-indigo-400 resize-none" />
            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={submitting}
              className={`flex-1 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-2 ${isApprove ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : isApprove ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              {type === 'approve' ? 'Approve' : 'Reject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────
export const HRAttendanceRequests = () => {
  const [activeTab, setActiveTab] = useState<'missed_punch' | 'half_day'>('missed_punch');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [missedList, setMissedList] = useState<MissedPunchRequest[]>([]);
  const [halfDayList, setHalfDayList] = useState<HalfDayRequest[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [actionModal, setActionModal] = useState<{
    type: 'approve' | 'reject';
    requestType: 'missed_punch' | 'half_day';
    id: number;
    name: string;
  } | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await api.get('/attendance-requests', { params });
      setMissedList(res.data?.data?.missed_punch || []);
      setHalfDayList(res.data?.data?.half_day || []);
      setStats(res.data?.data?.stats || null);
    } catch {
      showToast('Failed to load requests', false);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleActionDone = () => {
    setActionModal(null);
    showToast(actionModal?.type === 'approve' ? 'Request approved!' : 'Request rejected');
    fetchRequests();
  };

  const filteredMissed = missedList.filter(r =>
    !search || r.employee_name.toLowerCase().includes(search.toLowerCase()) || r.department?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredHalfDay = halfDayList.filter(r =>
    !search || r.employee_name.toLowerCase().includes(search.toLowerCase()) || r.department?.toLowerCase().includes(search.toLowerCase())
  );

  const currentList = activeTab === 'missed_punch' ? filteredMissed : filteredHalfDay;
  const typeLabel = { missed_punch_in: 'Punch In', missed_punch_out: 'Punch Out', both: 'Both In & Out' };
  const halfLabel = { first_half: 'Morning Off', second_half: 'Afternoon Off' };

  return (
    <DashboardLayout role="hr_admin" title="Attendance Requests Management">
      <div className="space-y-5">
        {/* Toast */}
        {toast && (
          <div className={`fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition-all ${toast.ok ? 'bg-green-600' : 'bg-red-600'}`}>
            {toast.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}

        {/* Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Attendance Requests</h1>
                <p className="text-sm text-indigo-200 mt-0.5">Review and manage employee attendance requests</p>
              </div>
            </div>
            <button onClick={fetchRequests}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white text-sm font-medium transition-all self-start sm:self-auto">
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'MP Pending', value: stats.missed_punch.pending, color: 'from-amber-500 to-amber-600' },
                { label: 'MP Approved', value: stats.missed_punch.approved, color: 'from-green-500 to-green-600' },
                { label: 'HD Pending', value: stats.half_day.pending, color: 'from-indigo-500 to-indigo-600' },
                { label: 'HD Approved', value: stats.half_day.approved, color: 'from-purple-500 to-purple-600' },
              ].map(s => (
                <div key={s.label} className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                  <p className="text-[10px] text-indigo-200 uppercase font-medium">{s.label}</p>
                  <p className="text-2xl font-bold text-white">{s.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or department..."
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-indigo-400" />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
                className="pl-9 pr-8 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-indigo-400 appearance-none">
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Tabs + List */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex border-b border-gray-100">
            {([['missed_punch', 'Missed Punch', Clock, filteredMissed.length], ['half_day', 'Half Day', Calendar, filteredHalfDay.length]] as const).map(([key, label, Icon, count]) => (
              <button key={key} onClick={() => setActiveTab(key)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-semibold transition-all border-b-2 ${
                  activeTab === key
                    ? key === 'missed_punch' ? 'border-orange-500 text-orange-600 bg-orange-50' : 'border-indigo-500 text-indigo-600 bg-indigo-50'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                <Icon className="w-4 h-4" />
                {label}
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  key === 'missed_punch' ? 'bg-orange-100 text-orange-700' : 'bg-indigo-100 text-indigo-700'
                }`}>{count}</span>
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-5">
            {isLoading ? (
              <div className="flex items-center justify-center py-16 gap-3">
                <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
                <p className="text-sm text-gray-500">Loading...</p>
              </div>
            ) : currentList.length === 0 ? (
              <div className="text-center py-14 text-gray-400">
                {activeTab === 'missed_punch' ? <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" /> : <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />}
                <p className="font-medium text-gray-500">No {activeTab === 'missed_punch' ? 'missed punch' : 'half-day'} requests</p>
                <p className="text-xs mt-1">
                  {statusFilter === 'pending' ? 'All caught up! No pending requests.' : `No ${statusFilter} requests found.`}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {currentList.map(r => (
                  <div key={r.id} className={`p-4 border rounded-xl transition-all ${
                    r.status === 'pending'
                      ? activeTab === 'missed_punch' ? 'border-orange-200 bg-orange-50/30 hover:bg-orange-50/60' : 'border-indigo-200 bg-indigo-50/30 hover:bg-indigo-50/60'
                      : 'border-gray-100 hover:border-gray-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                      {/* Employee info */}
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className={`p-2 rounded-lg shrink-0 ${activeTab === 'missed_punch' ? 'bg-orange-100' : 'bg-indigo-100'}`}>
                          <User className={`w-4 h-4 ${activeTab === 'missed_punch' ? 'text-orange-600' : 'text-indigo-600'}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-gray-900">{r.employee_name}</p>
                            {r.department && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-full">{r.department}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <p className="text-xs text-gray-500">{fmt(r.request_date)}</p>
                            {activeTab === 'missed_punch' ? (
                              <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                {typeLabel[(r as MissedPunchRequest).request_type]}
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                {halfLabel[(r as HalfDayRequest).half_type]}
                              </span>
                            )}
                            <StatusBadge status={r.status} outcome={(r as HalfDayRequest).outcome} />
                          </div>

                          {/* Times for missed punch */}
                          {activeTab === 'missed_punch' && ((r as MissedPunchRequest).expected_punch_in || (r as MissedPunchRequest).expected_punch_out) && (
                            <p className="text-xs text-gray-500 mt-1">
                              {(r as MissedPunchRequest).expected_punch_in && `Est. In: ${(r as MissedPunchRequest).expected_punch_in}`}
                              {(r as MissedPunchRequest).expected_punch_in && (r as MissedPunchRequest).expected_punch_out && ' · '}
                              {(r as MissedPunchRequest).expected_punch_out && `Est. Out: ${(r as MissedPunchRequest).expected_punch_out}`}
                            </p>
                          )}

                          {/* Outcome for half day */}
                          {activeTab === 'half_day' && (r as HalfDayRequest).outcome && (
                            <p className="text-xs mt-1">
                              Worked: {(r as HalfDayRequest).actual_hours}h ·
                              <span className={(r as HalfDayRequest).outcome === 'lop' ? 'text-red-600 font-semibold' : 'text-blue-600 font-semibold'}>
                                {(r as HalfDayRequest).outcome === 'lop' ? ' Loss of Pay' : ' Half Day'}
                              </span>
                            </p>
                          )}

                          {/* Reason */}
                          <div className="mt-2 p-2 bg-gray-50 rounded-lg">
                            <p className="text-xs text-gray-600 flex gap-1.5">
                              <MessageSquare className="w-3 h-3 text-gray-400 mt-0.5 shrink-0" />
                              <span className="line-clamp-2">{r.reason}</span>
                            </p>
                          </div>

                          {/* Review info */}
                          {r.status !== 'pending' && r.reviewer_name && (
                            <p className="text-[10px] text-gray-400 mt-1.5">
                              {r.status === 'approved' ? '✓ Approved' : '✗ Rejected'} by {r.reviewer_name}
                              {r.reviewed_at && ` on ${fmtDateTime(r.reviewed_at)}`}
                              {r.review_note && ` — "${r.review_note}"`}
                            </p>
                          )}

                          <p className="text-[10px] text-gray-400 mt-1">Submitted {fmtDateTime(r.created_at)}</p>
                        </div>
                      </div>

                      {/* Actions */}
                      {r.status === 'pending' && (
                        <div className="flex items-center gap-2 sm:flex-col sm:gap-2 sm:min-w-[90px]">
                          <button
                            onClick={() => setActionModal({ type: 'approve', requestType: activeTab, id: r.id, name: r.employee_name })}
                            className="flex-1 sm:flex-none sm:w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded-lg text-white text-xs font-semibold transition-colors">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => setActionModal({ type: 'reject', requestType: activeTab, id: r.id, name: r.employee_name })}
                            className="flex-1 sm:flex-none sm:w-full flex items-center justify-center gap-1.5 px-3 py-1.5 bg-red-500 hover:bg-red-600 rounded-lg text-white text-xs font-semibold transition-colors">
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Modal */}
      {actionModal && (
        <ActionModal
          type={actionModal.type}
          requestType={actionModal.requestType}
          requestId={actionModal.id}
          employeeName={actionModal.name}
          onClose={() => setActionModal(null)}
          onDone={handleActionDone}
        />
      )}
    </DashboardLayout>
  );
};

export default HRAttendanceRequests;
