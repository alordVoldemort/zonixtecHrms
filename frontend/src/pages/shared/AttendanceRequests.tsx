import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout';
import { useAuthStore } from '../../store';
import api from '../../services/api';
import type { UserRole } from '../../types';
import {
  Clock, Calendar, Plus, X, RefreshCw, CheckCircle2,
  XCircle, AlertTriangle, ChevronDown, FileText, Info,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────
interface MissedPunchRequest {
  id: number;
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

// ── Status badge ──────────────────────────────────────────────────────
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

// ── Main Component ────────────────────────────────────────────────────
interface Props { role?: UserRole }

export const AttendanceRequests = ({ role }: Props) => {
  const { user } = useAuthStore();
  const effectiveRole: UserRole = role || (user?.role as UserRole) || 'employee';

  const [activeTab, setActiveTab] = useState<'missed_punch' | 'half_day'>('missed_punch');
  const [missedList, setMissedList] = useState<MissedPunchRequest[]>([]);
  const [halfDayList, setHalfDayList] = useState<HalfDayRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState<'missed_punch' | 'half_day' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // ── Form state ──
  const [mpForm, setMpForm] = useState({
    request_date: '',
    request_type: 'both' as 'missed_punch_in' | 'missed_punch_out' | 'both',
    expected_punch_in: '',
    expected_punch_out: '',
    reason: '',
  });
  const [hdForm, setHdForm] = useState({
    request_date: '',
    half_type: 'second_half' as 'first_half' | 'second_half',
    reason: '',
  });

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/attendance-requests/my');
      setMissedList(res.data?.data?.missed_punch || []);
      setHalfDayList(res.data?.data?.half_day || []);
    } catch {
      showToast('Failed to load requests', false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  // ── Submit missed punch ──
  const submitMissedPunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/attendance-requests/missed-punch', mpForm);
      showToast('Missed punch request submitted!');
      setShowModal(null);
      setMpForm({ request_date: '', request_type: 'both', expected_punch_in: '', expected_punch_out: '', reason: '' });
      fetchRequests();
    } catch (err: unknown) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Submission failed', false);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Submit half day ──
  const submitHalfDay = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/attendance-requests/half-day', hdForm);
      showToast('Half-day request submitted!');
      setShowModal(null);
      setHdForm({ request_date: '', half_type: 'second_half', reason: '' });
      fetchRequests();
    } catch (err: unknown) {
      showToast((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Submission failed', false);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Cancel ──
  const handleCancel = async (id: number, type: 'missed_punch' | 'half_day') => {
    if (!confirm('Cancel this request?')) return;
    setCancellingId(id);
    try {
      await api.delete(`/attendance-requests/${id}?type=${type}`);
      showToast('Request cancelled');
      fetchRequests();
    } catch {
      showToast('Failed to cancel', false);
    } finally {
      setCancellingId(null);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <DashboardLayout role={effectiveRole} title="Attendance Requests">
      <div className="space-y-5">

        {/* ── Toast ── */}
        {toast && (
          <div className={`fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition-all ${toast.ok ? 'bg-green-600' : 'bg-red-600'}`}>
            {toast.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}

        {/* ── Hero Header ── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA0IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Attendance Requests</h1>
                <p className="text-sm text-indigo-200 mt-0.5">Submit missed punch or half-day requests</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowModal('missed_punch')}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-400 rounded-xl text-white text-sm font-semibold shadow transition-all"
              >
                <Plus className="w-4 h-4" /> Missed Punch
              </button>
              <button
                onClick={() => setShowModal('half_day')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-400 rounded-xl text-white text-sm font-semibold shadow transition-all"
              >
                <Plus className="w-4 h-4" /> Half Day
              </button>
              <button onClick={fetchRequests} className="p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-all">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Summary chips */}
          <div className="relative mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Missed Punch', value: missedList.length, color: 'from-orange-500 to-orange-600' },
              { label: 'Pending MP', value: missedList.filter(r => r.status === 'pending').length, color: 'from-amber-500 to-amber-600' },
              { label: 'Half Day', value: halfDayList.length, color: 'from-indigo-500 to-indigo-600' },
              { label: 'Pending HD', value: halfDayList.filter(r => r.status === 'pending').length, color: 'from-purple-500 to-purple-600' },
            ].map(s => (
              <div key={s.label} className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                <p className="text-[10px] text-indigo-200 uppercase font-medium">{s.label}</p>
                <p className="text-2xl font-bold text-white">{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Info banner ── */}
        <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <div className="text-sm text-blue-700">
            <span className="font-semibold">Half-day rule:</span> If your working hours on the requested day are <span className="font-semibold">4 hours or more</span>, it will be marked as <span className="font-semibold">Half Day</span>. If less than 4 hours, it will be marked as <span className="font-semibold text-red-600">Loss of Pay (LOP)</span>.
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex border-b border-gray-100">
            {([['missed_punch', 'Missed Punch', Clock, 'orange'], ['half_day', 'Half Day', Calendar, 'indigo']] as const).map(([key, label, Icon, color]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-semibold transition-all border-b-2 ${
                  activeTab === key
                    ? color === 'orange' ? 'border-orange-500 text-orange-600 bg-orange-50' : 'border-indigo-500 text-indigo-600 bg-indigo-50'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  key === 'missed_punch' ? 'bg-orange-100 text-orange-700' : 'bg-indigo-100 text-indigo-700'
                }`}>
                  {key === 'missed_punch' ? missedList.length : halfDayList.length}
                </span>
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-5">
            {isLoading ? (
              <div className="flex items-center justify-center py-16 gap-3">
                <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
                <p className="text-sm text-gray-500">Loading...</p>
              </div>
            ) : activeTab === 'missed_punch' ? (
              <MissedPunchList list={missedList} onCancel={(id) => handleCancel(id, 'missed_punch')} cancellingId={cancellingId} />
            ) : (
              <HalfDayList list={halfDayList} onCancel={(id) => handleCancel(id, 'half_day')} cancellingId={cancellingId} />
            )}
          </div>
        </div>
      </div>

      {/* ── Missed Punch Modal ── */}
      {showModal === 'missed_punch' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-orange-600 to-amber-500">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl"><Clock className="w-5 h-5 text-white" /></div>
                <div>
                  <h2 className="text-base font-bold text-white">Missed Punch Request</h2>
                  <p className="text-xs text-orange-100">Forgot to punch? Submit here</p>
                </div>
              </div>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-white/10 rounded-xl text-white/70 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitMissedPunch} className="p-5 space-y-4 overflow-y-auto max-h-[75vh]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Date <span className="text-red-500">*</span></label>
                  <input type="date" max={today} required value={mpForm.request_date}
                    onChange={e => setMpForm(p => ({ ...p, request_date: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-orange-400 focus:border-orange-400" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Issue Type <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <select required value={mpForm.request_type}
                      onChange={e => setMpForm(p => ({ ...p, request_type: e.target.value as typeof mpForm.request_type }))}
                      className="w-full appearance-none px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-orange-400 pr-8">
                      <option value="both">Both Punch In & Out</option>
                      <option value="missed_punch_in">Missed Punch In</option>
                      <option value="missed_punch_out">Missed Punch Out</option>
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Approx. Punch In</label>
                  <input type="time" value={mpForm.expected_punch_in}
                    onChange={e => setMpForm(p => ({ ...p, expected_punch_in: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-orange-400" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Approx. Punch Out</label>
                  <input type="time" value={mpForm.expected_punch_out}
                    onChange={e => setMpForm(p => ({ ...p, expected_punch_out: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-orange-400" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Reason <span className="text-red-500">*</span></label>
                <textarea required minLength={10} maxLength={1000} rows={4} value={mpForm.reason}
                  onChange={e => setMpForm(p => ({ ...p, reason: e.target.value }))}
                  placeholder="Explain why you missed punching (e.g. forgot, device issue, system error)..."
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-orange-400 resize-none" />
                <p className="text-[10px] text-gray-400 mt-1">{mpForm.reason.length}/1000 chars · min 10 chars</p>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(null)}
                  className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                  {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Half Day Modal ── */}
      {showModal === 'half_day' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(null)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-indigo-600 to-purple-600">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl"><Calendar className="w-5 h-5 text-white" /></div>
                <div>
                  <h2 className="text-base font-bold text-white">Half-Day Request</h2>
                  <p className="text-xs text-indigo-100">≥ 4 hrs = Half Day · &lt; 4 hrs = LOP</p>
                </div>
              </div>
              <button onClick={() => setShowModal(null)} className="p-2 hover:bg-white/10 rounded-xl text-white/70 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitHalfDay} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Date <span className="text-red-500">*</span></label>
                  <input type="date" required value={hdForm.request_date}
                    onChange={e => setHdForm(p => ({ ...p, request_date: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Half Type <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <select required value={hdForm.half_type}
                      onChange={e => setHdForm(p => ({ ...p, half_type: e.target.value as typeof hdForm.half_type }))}
                      className="w-full appearance-none px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-indigo-400 pr-8">
                      <option value="first_half">Morning Off (1st Half)</option>
                      <option value="second_half">Afternoon Off (2nd Half)</option>
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700">
                  Working hours will be checked on approval. <strong>≥ 4 hours</strong> → Half Day. <strong>&lt; 4 hours</strong> → Loss of Pay (LOP).
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Reason <span className="text-red-500">*</span></label>
                <textarea required minLength={10} maxLength={1000} rows={4} value={hdForm.reason}
                  onChange={e => setHdForm(p => ({ ...p, reason: e.target.value }))}
                  placeholder="Explain why you need a half day (e.g. personal appointment, health issue)..."
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50/50 focus:ring-2 focus:ring-indigo-400 resize-none" />
                <p className="text-[10px] text-gray-400 mt-1">{hdForm.reason.length}/1000 chars · min 10 chars</p>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(null)}
                  className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                  {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

// ── Missed Punch List ────────────────────────────────────────────────
const MissedPunchList = ({ list, onCancel, cancellingId }: {
  list: MissedPunchRequest[];
  onCancel: (id: number) => void;
  cancellingId: number | null;
}) => {
  if (list.length === 0)
    return (
      <div className="text-center py-14 text-gray-400">
        <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium text-gray-500">No missed punch requests</p>
        <p className="text-xs mt-1">Click "Missed Punch" to submit a request</p>
      </div>
    );

  const typeLabel = { missed_punch_in: 'Punch In', missed_punch_out: 'Punch Out', both: 'Both In & Out' };

  return (
    <div className="space-y-2">
      {list.map(r => (
        <div key={r.id} className="p-4 border border-gray-100 rounded-xl hover:border-orange-200 hover:bg-orange-50/30 transition-all">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="p-2 bg-orange-100 rounded-lg shrink-0">
                <Clock className="w-4 h-4 text-orange-600" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-gray-900">{fmt(r.request_date)}</p>
                  <span className="text-[10px] font-medium px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">{typeLabel[r.request_type]}</span>
                  <StatusBadge status={r.status} />
                </div>
                {(r.expected_punch_in || r.expected_punch_out) && (
                  <p className="text-xs text-gray-500 mt-1">
                    {r.expected_punch_in && `In: ${r.expected_punch_in}`}
                    {r.expected_punch_in && r.expected_punch_out && ' · '}
                    {r.expected_punch_out && `Out: ${r.expected_punch_out}`}
                  </p>
                )}
                <p className="text-xs text-gray-600 mt-1 line-clamp-2">{r.reason}</p>
                {r.status !== 'pending' && r.reviewer_name && (
                  <p className="text-[10px] text-gray-400 mt-1">
                    Reviewed by {r.reviewer_name}{r.review_note ? ` — "${r.review_note}"` : ''}
                  </p>
                )}
              </div>
            </div>
            {r.status === 'pending' && (
              <button onClick={() => onCancel(r.id)} disabled={cancellingId === r.id}
                className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 disabled:opacity-50">
                {cancellingId === r.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

// ── Half Day List ────────────────────────────────────────────────────
const HalfDayList = ({ list, onCancel, cancellingId }: {
  list: HalfDayRequest[];
  onCancel: (id: number) => void;
  cancellingId: number | null;
}) => {
  if (list.length === 0)
    return (
      <div className="text-center py-14 text-gray-400">
        <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium text-gray-500">No half-day requests</p>
        <p className="text-xs mt-1">Click "Half Day" to submit a request</p>
      </div>
    );

  const halfLabel = { first_half: 'Morning Off', second_half: 'Afternoon Off' };

  return (
    <div className="space-y-2">
      {list.map(r => (
        <div key={r.id} className="p-4 border border-gray-100 rounded-xl hover:border-indigo-200 hover:bg-indigo-50/30 transition-all">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className="p-2 bg-indigo-100 rounded-lg shrink-0">
                <Calendar className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-gray-900">{fmt(r.request_date)}</p>
                  <span className="text-[10px] font-medium px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">{halfLabel[r.half_type]}</span>
                  <StatusBadge status={r.status} outcome={r.outcome} />
                </div>
                {r.outcome && r.actual_hours !== null && (
                  <p className="text-xs text-gray-500 mt-1">
                    Worked: {r.actual_hours}h ·
                    <span className={r.outcome === 'lop' ? 'text-red-600 font-semibold' : 'text-blue-600 font-semibold'}>
                      {r.outcome === 'lop' ? ' Loss of Pay' : ' Half Day'}
                    </span>
                  </p>
                )}
                <p className="text-xs text-gray-600 mt-1 line-clamp-2">{r.reason}</p>
                {r.status !== 'pending' && r.reviewer_name && (
                  <p className="text-[10px] text-gray-400 mt-1">
                    Reviewed by {r.reviewer_name}{r.review_note ? ` — "${r.review_note}"` : ''}
                  </p>
                )}
              </div>
            </div>
            {r.status === 'pending' && (
              <button onClick={() => onCancel(r.id)} disabled={cancellingId === r.id}
                className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 disabled:opacity-50">
                {cancellingId === r.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default AttendanceRequests;
