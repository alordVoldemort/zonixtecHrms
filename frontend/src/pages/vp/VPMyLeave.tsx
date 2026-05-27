import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { leaveService } from '../../services';
import {
  CalendarDays,
  Plus,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  X,
  Upload,
  Calendar,
  FileText,
  ChevronDown,
} from 'lucide-react';
import type { LeaveRequest, LeaveBalance, LeaveType } from '../../types';

export const VPMyLeave = () => {
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [document, setDocument] = useState<File | null>(null);

  const [formData, setFormData] = useState({
    leaveType: '' as LeaveType | '',
    fromDate: '',
    toDate: '',
    isHalfDay: false,
    halfDayType: '' as 'first_half' | 'second_half' | '',
    reasonCategory: '',
    reason: '',
    acknowledged: false,
  });

  useEffect(() => { fetchData(); }, []);

  const fetchData = async (refresh = false) => {
    if (refresh) setIsRefreshing(true); else setIsLoading(true);
    setError('');
    try {
      const [balanceRes, leavesRes] = await Promise.all([
        leaveService.getLeaveBalance(),
        leaveService.getMyLeaves(),
      ]);
      if (balanceRes.success && balanceRes.data) setLeaveBalance(balanceRes.data);
      if (leavesRes.success && leavesRes.data) {
        const leaves = Array.isArray(leavesRes.data) ? leavesRes.data : (leavesRes.data as { data?: unknown[] }).data || [];
        setMyLeaves(leaves as LeaveRequest[]);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to load leave data');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const resetForm = () => {
    setFormData({ leaveType: '', fromDate: '', toDate: '', isHalfDay: false, halfDayType: '', reasonCategory: '', reason: '', acknowledged: false });
    setDocument(null);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.leaveType) { setError('Please select a leave type'); return; }
    if (!formData.fromDate || !formData.toDate) { setError('Please select both dates'); return; }
    if (formData.reason.trim().length < 10) { setError('Reason must be at least 10 characters'); return; }
    if (!formData.acknowledged) { setError('Please acknowledge the leave policy'); return; }

    setIsSubmitting(true);
    setError('');
    try {
      const response = await leaveService.applyLeave({
        leaveType: formData.leaveType,
        fromDate: formData.fromDate,
        toDate: formData.toDate,
        isHalfDay: formData.isHalfDay,
        halfDayType: formData.halfDayType || undefined,
        reason: formData.reason,
        reasonCategory: formData.reasonCategory,
        document: document || undefined,
      });
      if (response.success) {
        setIsModalOpen(false);
        resetForm();
        setSuccessMessage('Leave request submitted! The Super Admin will review it shortly.');
        setTimeout(() => setSuccessMessage(''), 6000);
        fetchData(true);
      } else {
        setError(response.message || 'Failed to submit leave request');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelLeave = async (id: number) => {
    if (!confirm('Cancel this leave request?')) return;
    try {
      const response = await leaveService.cancelLeave(id);
      if (response.success) {
        setSuccessMessage('Leave request cancelled.');
        setTimeout(() => setSuccessMessage(''), 4000);
        fetchData(true);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to cancel leave');
      setTimeout(() => setError(''), 5000);
    }
  };

  const calcPreviewDays = () => {
    if (!formData.fromDate || !formData.toDate) return 0;
    if (formData.isHalfDay) return 0.5;
    const diff = Math.ceil((new Date(formData.toDate).getTime() - new Date(formData.fromDate).getTime()) / 86400000) + 1;
    return Math.max(diff, 0);
  };

  const formatDate = (d: string) => {
    try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch { return d; }
  };

  const minDate = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().split('T')[0]; })();

  const getStatusStyle = (status: string) => {
    const map: Record<string, { cls: string; dot: string }> = {
      pending:   { cls: 'bg-amber-50 text-amber-700 border-amber-200',     dot: 'bg-amber-400'   },
      approved:  { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400' },
      rejected:  { cls: 'bg-red-50 text-red-700 border-red-200',           dot: 'bg-red-400'     },
      cancelled: { cls: 'bg-gray-50 text-gray-600 border-gray-200',        dot: 'bg-gray-400'    },
    };
    const s = map[status] || map.cancelled;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${s.cls}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const stats = [
    { label: 'Pending',  value: myLeaves.filter(l => l.status === 'pending').length,   valCls: 'text-amber-700',   bgCls: 'bg-amber-100',   iconCls: 'text-amber-600',   border: 'border-l-amber-400',   icon: Clock        },
    { label: 'Approved', value: myLeaves.filter(l => l.status === 'approved').length,  valCls: 'text-emerald-700', bgCls: 'bg-emerald-100', iconCls: 'text-emerald-600', border: 'border-l-emerald-400', icon: CheckCircle2 },
    { label: 'Rejected', value: myLeaves.filter(l => l.status === 'rejected').length,  valCls: 'text-red-700',     bgCls: 'bg-red-100',     iconCls: 'text-red-600',     border: 'border-l-red-400',     icon: XCircle      },
    { label: 'Total',    value: myLeaves.length,                                        valCls: 'text-indigo-700',  bgCls: 'bg-indigo-100',  iconCls: 'text-indigo-600',  border: 'border-l-indigo-400',  icon: FileText     },
  ];

  if (isLoading) {
    return (
      <DashboardLayout role="vp" title="My Leave">
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <div className="relative">
            <div className="w-14 h-14 border-4 border-indigo-100 rounded-full" />
            <div className="w-14 h-14 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0 left-0" />
          </div>
          <p className="text-gray-500">Loading leave data…</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="vp" title="My Leave">
      <div className="flex flex-col gap-5 md:gap-6">

        {/* ── Hero Header ── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl border border-slate-700/50">
          <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="shrink-0 p-2.5 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl shadow-lg shadow-indigo-500/30 mt-0.5">
                <CalendarDays className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight">My Leave</h1>
                <p className="text-slate-400 text-xs sm:text-sm mt-1">Apply for leave — requests go to Super Admin for approval</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => fetchData(true)}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/10 px-3 py-1.5 rounded-lg text-white text-xs font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-white text-xs sm:text-sm font-semibold shadow-lg shadow-indigo-500/30 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Apply Leave</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Toast messages ── */}
        {successMessage && (
          <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span className="text-sm">{successMessage}</span>
          </div>
        )}
        {error && !isModalOpen && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {stats.map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className={`bg-white rounded-xl border border-gray-100 border-l-4 ${s.border} shadow-sm hover:shadow-md transition-all p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide">{s.label}</p>
                    <p className={`text-2xl sm:text-3xl font-bold mt-1 ${s.valCls}`}>{s.value}</p>
                  </div>
                  <div className={`p-2.5 sm:p-3 ${s.bgCls} rounded-xl shrink-0`}>
                    <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${s.iconCls}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Leave Balance ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { key: 'casual', label: 'Casual Leave', note: '1 per Month • No carry forward', color: 'indigo', border: 'border-l-indigo-400', iconBg: 'bg-indigo-50', iconColor: 'text-indigo-600' },
            { key: 'sick',   label: 'Sick Leave',   note: '1 per month • Carries forward', color: 'teal',   border: 'border-l-teal-400',   iconBg: 'bg-teal-50',   iconColor: 'text-teal-600'   },
          ].map(b => {
            const bal = leaveBalance?.balance?.[b.key as 'casual' | 'sick'];
            const usedPct = (bal?.total ?? 0) > 0 ? Math.round(((bal?.used ?? 0) / (bal?.total ?? 0)) * 100) : 0;
            return (
              <div key={b.key} className={`bg-white rounded-xl border border-gray-100 border-l-4 ${b.border} shadow-sm p-6`}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">{b.label}</p>
                    <p className="text-5xl font-bold text-slate-800">{bal?.available ?? 0}</p>
                    <p className="text-sm text-gray-400 mt-1">days available</p>
                  </div>
                  <div className={`p-3 ${b.iconBg} rounded-xl`}>
                    <Calendar className={`w-6 h-6 ${b.iconColor}`} />
                  </div>
                </div>
                {/* Progress bar */}
                <div className="mb-3">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                    <span>Used: {bal?.used ?? 0}</span>
                    <span>Total: {bal?.total ?? 0}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${b.color === 'indigo' ? 'bg-indigo-500' : 'bg-teal-500'}`}
                      style={{ width: `${usedPct}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  {(bal?.pending ?? 0) > 0 && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {bal?.pending} pending
                    </p>
                  )}
                  <p className={`text-xs font-medium ml-auto ${b.color === 'indigo' ? 'text-indigo-500' : 'text-teal-500'}`}>{b.note}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Leave History ── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center gap-3">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <FileText className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-sm">My Leave History</h3>
              <p className="text-xs text-gray-400">{myLeaves.length} total requests</p>
            </div>
          </div>

          {myLeaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="p-4 bg-indigo-50 rounded-2xl mb-4">
                <CalendarDays className="w-10 h-10 text-indigo-300" />
              </div>
              <h3 className="text-base font-semibold text-gray-700">No Leave Requests Yet</h3>
              <p className="text-sm text-gray-500 mt-1">Click "Apply Leave" to submit your first request.</p>
              <button onClick={() => setIsModalOpen(true)} className="mt-4 flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition">
                <Plus className="w-4 h-4" /> Apply Leave
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead className="bg-gray-50/80">
                    <tr>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Type</th>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Duration</th>
                      <th className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Days</th>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Reason</th>
                      <th className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Status</th>
                      <th className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {myLeaves.map(leave => (
                      <tr key={leave.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-4 px-5">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 capitalize">
                            {leave.leaveType}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-xs font-medium text-gray-800">{formatDate(leave.fromDate)}</p>
                              {leave.fromDate !== leave.toDate && (
                                <p className="text-[10px] text-gray-400">to {formatDate(leave.toDate)}</p>
                              )}
                              {leave.isHalfDay && <p className="text-[10px] text-indigo-500">Half Day</p>}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-5 text-center">
                          <span className="inline-flex items-center justify-center w-8 h-8 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-lg">
                            {leave.isHalfDay ? '0.5' : (Math.ceil((new Date(leave.toDate).getTime() - new Date(leave.fromDate).getTime()) / 86400000) + 1)}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <p className="text-xs text-gray-600 max-w-[200px] truncate" title={leave.reason}>{leave.reason || '—'}</p>
                          {leave.rejectionReason && (
                            <p className="text-[10px] text-red-500 mt-0.5">Rejection: {leave.rejectionReason}</p>
                          )}
                        </td>
                        <td className="py-4 px-5 text-center">{getStatusStyle(leave.status)}</td>
                        <td className="py-4 px-5 text-center">
                          {leave.status === 'pending' ? (
                            <button
                              onClick={() => handleCancelLeave(leave.id)}
                              className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-medium border border-red-100 transition-all"
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="text-[10px] text-gray-400 italic">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden p-3 space-y-3">
                {myLeaves.map(leave => (
                  <div key={leave.id} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 capitalize">{leave.leaveType}</span>
                        {leave.isHalfDay && <span className="ml-2 text-xs text-indigo-500">Half Day</span>}
                      </div>
                      {getStatusStyle(leave.status)}
                    </div>
                    <div className="grid grid-cols-3 gap-2 bg-gray-50 rounded-lg p-2.5 mb-3 text-center">
                      <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">From</p><p className="text-[10px] font-medium text-gray-700">{formatDate(leave.fromDate)}</p></div>
                      <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">To</p><p className="text-[10px] font-medium text-gray-700">{formatDate(leave.toDate)}</p></div>
                      <div><p className="text-[10px] text-gray-400 uppercase mb-0.5">Days</p><p className="text-sm font-bold text-indigo-700">{leave.isHalfDay ? '0.5' : Math.ceil((new Date(leave.toDate).getTime() - new Date(leave.fromDate).getTime()) / 86400000) + 1}</p></div>
                    </div>
                    {leave.rejectionReason && <p className="text-xs text-red-500 mb-2">Rejection: {leave.rejectionReason}</p>}
                    {leave.status === 'pending' && (
                      <button onClick={() => handleCancelLeave(leave.id)} className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-medium border border-red-100">Cancel Request</button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Apply Leave Modal ── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-xl">
                  <CalendarDays className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900">Apply for Leave</h2>
                  <p className="text-xs text-gray-400">Request goes to Super Admin</p>
                </div>
              </div>
              <button onClick={() => { setIsModalOpen(false); resetForm(); }} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              {/* Leave Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Leave Type</label>
                <div className="relative">
                  <select
                    value={formData.leaveType}
                    onChange={e => setFormData({ ...formData, leaveType: e.target.value as LeaveType })}
                    className="w-full appearance-none px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-400 bg-gray-50/50 pr-9"
                    required
                  >
                    <option value="">Select leave type</option>
                    <option value="casual">Casual Leave (CL) — 1/year, no carry forward</option>
                    <option value="sick">Sick Leave (SL) — 12/year</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">From Date</label>
                  <input type="date" value={formData.fromDate} min={minDate}
                    onChange={e => setFormData({ ...formData, fromDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">To Date</label>
                  <input type="date" value={formData.toDate} min={formData.fromDate || minDate}
                    onChange={e => setFormData({ ...formData, toDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50" required />
                </div>
              </div>

              {/* Half Day */}
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formData.isHalfDay}
                    onChange={e => setFormData({ ...formData, isHalfDay: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 accent-indigo-600" />
                  <span className="text-sm font-medium text-gray-700">Half Day</span>
                </label>
                {formData.isHalfDay && (
                  <div className="relative flex-1 min-w-[140px]">
                    <select value={formData.halfDayType} onChange={e => setFormData({ ...formData, halfDayType: e.target.value as 'first_half' | 'second_half' })}
                      className="w-full appearance-none px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 pr-8">
                      <option value="">Select half</option>
                      <option value="first_half">First Half</option>
                      <option value="second_half">Second Half</option>
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                )}
              </div>

              {/* Days preview */}
              {formData.fromDate && formData.toDate && (
                <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-2.5 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="text-sm text-indigo-700">Total: <strong>{calcPreviewDays()} day{calcPreviewDays() !== 1 ? 's' : ''}</strong></span>
                </div>
              )}

              {/* Reason Category */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Reason Category</label>
                <div className="relative">
                  <select value={formData.reasonCategory} onChange={e => setFormData({ ...formData, reasonCategory: e.target.value })}
                    className="w-full appearance-none px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 pr-9" required>
                    <option value="">Select category</option>
                    <option value="personal">Personal</option>
                    <option value="medical">Medical</option>
                    <option value="family">Family</option>
                    <option value="travel">Travel</option>
                    <option value="other">Other</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Reason <span className="text-xs text-gray-400 font-normal">(min 10 characters)</span></label>
                <textarea value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })}
                  rows={3} required minLength={10} maxLength={500}
                  placeholder="Please provide a detailed reason…"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 resize-none" />
                <p className="text-[10px] text-gray-400 mt-1">{formData.reason.length}/500</p>
              </div>

              {/* Document Upload */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Supporting Document <span className="text-xs text-gray-400 font-normal">(optional)</span></label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 px-3.5 py-2 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 text-sm text-gray-600 transition">
                    <Upload className="w-4 h-4" />Upload
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={e => setDocument(e.target.files?.[0] || null)} />
                  </label>
                  {document && (
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <span className="text-xs text-gray-600 truncate">{document.name}</span>
                      <button type="button" onClick={() => setDocument(null)} className="shrink-0 p-0.5 hover:bg-gray-100 rounded">
                        <X className="w-3.5 h-3.5 text-gray-400" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1">PDF, JPG, PNG (max 5 MB)</p>
              </div>

              {/* Acknowledge */}
              <label className="flex items-start gap-2.5 p-3.5 bg-gray-50 rounded-xl cursor-pointer border border-gray-100">
                <input type="checkbox" checked={formData.acknowledged} onChange={e => setFormData({ ...formData, acknowledged: e.target.checked })}
                  className="w-4 h-4 mt-0.5 rounded border-gray-300 accent-indigo-600" />
                <span className="text-xs text-gray-700 leading-relaxed">
                  I acknowledge that I have read the leave policy and confirm all information provided is accurate. This request will be sent to the Super Admin for approval.
                </span>
              </label>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); }}
                  className="flex-1 py-2.5 px-4 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting || !formData.acknowledged}
                  className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20">
                  {isSubmitting ? <><RefreshCw className="w-4 h-4 animate-spin" />Submitting…</> : <><CalendarDays className="w-4 h-4" />Submit Request</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
