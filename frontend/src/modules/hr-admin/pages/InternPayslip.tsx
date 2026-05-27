import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import api from '../../../services/api';
import {
  IndianRupee,
  Users,
  Send,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Calendar,
  Edit3,
  FileText,
  AlertTriangle,
  GraduationCap,
  X,
  Mail,
  TrendingUp,
  XCircle,
} from 'lucide-react';

interface InternRecord {
  id: number;
  payslip_id: number | null;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department_name: string;
  designation: string;
  saved_stipend?: number;
  working_days?: number;
  present_days?: number;
  lop_days?: number;
  deductions?: number;
  net_stipend?: number;
  notes?: string;
  payslip_status?: 'generated' | 'paid';
  generated_at?: string;
  paid_at?: string;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const fmt = (n: number | undefined) =>
  n != null ? `Rs. ${Number(n).toLocaleString('en-IN')}` : '-';

export function InternPayslip() {
  const [records, setRecords]         = useState<InternRecord[]>([]);
  const [loading, setLoading]         = useState(false);
  const [month, setMonth]             = useState<number>(new Date().getMonth() + 1);
  const [year, setYear]               = useState<number>(new Date().getFullYear());
  const [search, setSearch]           = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [toast, setToast]             = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Generate modal
  const [genModal, setGenModal] = useState<{ open: boolean; intern: InternRecord | null }>({ open: false, intern: null });
  const [genStipend, setGenStipend]   = useState('');
  const [genNotes, setGenNotes]       = useState('');
  const [genLoading, setGenLoading]   = useState(false);

  // Send confirmation
  const [sendTarget, setSendTarget]   = useState<InternRecord | null>(null);
  const [sendLoading, setSendLoading] = useState(false);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { month, year };
      if (filterStatus) params.status = filterStatus;
      const res = await api.get('/intern-payroll/list', { params });
      const raw = res.data?.data?.interns ?? res.data?.interns ?? res.data?.data;
      setRecords(Array.isArray(raw) ? raw : []);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, [month, year, filterStatus]);

  const filtered = records.filter(r => {
    const q = search.toLowerCase();
    return (
      !q ||
      `${r.first_name} ${r.last_name}`.toLowerCase().includes(q) ||
      r.employee_id?.toLowerCase().includes(q) ||
      r.email?.toLowerCase().includes(q)
    );
  });

  const openGenerate = (intern: InternRecord) => {
    setGenModal({ open: true, intern });
    setGenStipend(intern.saved_stipend ? String(intern.saved_stipend) : '');
    setGenNotes(intern.notes ?? '');
  };

  const submitGenerate = async () => {
    if (!genModal.intern || !genStipend) return;
    setGenLoading(true);
    try {
      await api.post('/intern-payroll/generate', {
        user_id: genModal.intern.id,
        month,
        year,
        stipend_amount: parseFloat(genStipend),
        notes: genNotes,
      });
      setGenModal({ open: false, intern: null });
      showToast('success', 'Stipend payslip generated and email sent.');
      await fetchList();
    } catch {
      showToast('error', 'Failed to generate payslip. Please try again.');
    } finally {
      setGenLoading(false);
    }
  };

  const confirmSend = async () => {
    if (!sendTarget?.payslip_id) return;
    setSendLoading(true);
    try {
      await api.post(`/intern-payroll/${sendTarget.payslip_id}/send`);
      setSendTarget(null);
      showToast('success', `Stipend slip sent to ${sendTarget.email}.`);
      await fetchList();
    } catch {
      showToast('error', 'Failed to send payslip. Please try again.');
    } finally {
      setSendLoading(false);
    }
  };

  const statsGenerated  = records.filter(r => r.payslip_id).length;
  const statsPaid       = records.filter(r => r.payslip_status === 'paid').length;
  const statsPending    = records.filter(r => !r.payslip_id).length;
  const totalStipends   = records.reduce((sum, r) => sum + (r.net_stipend ?? 0), 0);

  const statCards = [
    { label: 'Total Interns',  value: records.length,  sub: 'Active interns',  color: 'blue',   Icon: Users,        SubIcon: TrendingUp  },
    { label: 'Pending',        value: statsPending,     sub: 'Not generated',   color: 'amber',  Icon: Clock,        SubIcon: Clock       },
    { label: 'Generated',      value: statsGenerated,   sub: `${statsPaid} sent`, color: 'teal', Icon: FileText,     SubIcon: CheckCircle2},
    { label: 'Total Stipend',  value: fmt(totalStipends), sub: 'This month',    color: 'purple', Icon: IndianRupee,  SubIcon: TrendingUp  },
  ] as const;

  const bgMap    = { blue: 'bg-blue-50',   amber: 'bg-amber-50',   teal: 'bg-teal-50',   purple: 'bg-purple-50'   } as const;
  const hoverMap = { blue: 'group-hover:bg-blue-100', amber: 'group-hover:bg-amber-100', teal: 'group-hover:bg-teal-100', purple: 'group-hover:bg-purple-100' } as const;
  const textMap  = { blue: 'text-blue-600', amber: 'text-amber-600', teal: 'text-teal-600', purple: 'text-purple-600' } as const;

  return (
    <DashboardLayout role="hr_admin" title="Intern Payslips">
      <div className="flex flex-col gap-4 sm:gap-5 lg:gap-6">

        {/* Toast */}
        {toast && (
          <div className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            {toast.type === 'success'
              ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              : <XCircle className="w-4 h-4 flex-shrink-0" />}
            {toast.msg}
          </div>
        )}

        {/* Hero Banner */}
        <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-teal-600 via-teal-700 to-cyan-800 p-4 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0" />
                Intern Stipend Payslips
              </h1>
              <p className="mt-1 text-sm sm:text-base text-teal-100">
                Generate and send monthly stipend slips for interns
              </p>
            </div>
            <button
              onClick={fetchList}
              disabled={loading}
              className="self-start sm:self-auto flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-xl transition-colors text-sm font-medium whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((card, idx) => (
            <div
              key={card.label}
              className={`group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300${idx === 3 ? ' col-span-2 sm:col-span-1' : ''}`}
            >
              <div className={`absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full ${bgMap[card.color]} ${hoverMap[card.color]} transition-colors`} />
              <div className="relative flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-500 truncate">{card.label}</p>
                  <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-gray-900 whitespace-nowrap">{card.value}</p>
                  <div className={`mt-1.5 flex items-center gap-1 text-xs sm:text-sm ${textMap[card.color]}`}>
                    <card.SubIcon className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{card.sub}</span>
                  </div>
                </div>
                <div className={`p-2 sm:p-3 ${bgMap[card.color]} ${hoverMap[card.color]} rounded-xl transition-colors flex-shrink-0`}>
                  <card.Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${textMap[card.color]}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or employee ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            {/* Month */}
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <select
                value={month}
                onChange={e => setMonth(Number(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
              <select
                value={year}
                onChange={e => setYear(Number(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              >
                {[2024, 2025, 2026].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            {/* Status */}
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
            >
              <option value="">All Status</option>
              <option value="generated">Generated</option>
              <option value="paid">Paid / Sent</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
              <RefreshCw className="w-7 h-7 animate-spin text-teal-500" />
              <span className="text-sm">Loading intern payslips...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
              <GraduationCap className="w-12 h-12 opacity-30" />
              <p className="text-base font-medium text-gray-500">No interns found for {MONTHS[month - 1]} {year}</p>
              <p className="text-sm text-gray-400">Interns marked as active with role = intern will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Intern', 'Department', 'Attendance', 'Stipend', 'LOP Deduction', 'Net Stipend', 'Status', 'Actions'].map(h => (
                      <th key={h} className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50/70 transition-colors group">
                      {/* Intern */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-bold text-teal-700">
                              {r.first_name?.[0]}{r.last_name?.[0]}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 whitespace-nowrap">
                              {r.first_name} {r.last_name}
                            </div>
                            <div className="text-xs text-gray-400">{r.employee_id} | {r.designation || 'Intern'}</div>
                          </div>
                        </div>
                      </td>
                      {/* Department */}
                      <td className="px-4 py-3.5 text-gray-600 whitespace-nowrap">
                        {r.department_name || <span className="text-gray-300">-</span>}
                      </td>
                      {/* Attendance */}
                      <td className="px-4 py-3.5">
                        {r.present_days != null ? (
                          <div className="text-xs">
                            <span className="text-green-600 font-medium">{r.present_days}P</span>
                            <span className="text-gray-300 mx-1">/</span>
                            <span className="text-gray-500">{r.working_days ?? 26}W</span>
                            {(r.lop_days ?? 0) > 0 && (
                              <>
                                <span className="text-gray-300 mx-1">/</span>
                                <span className="text-red-500 font-medium">{r.lop_days}LOP</span>
                              </>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-300">Not generated</span>
                        )}
                      </td>
                      {/* Stipend */}
                      <td className="px-4 py-3.5 text-gray-700 font-medium whitespace-nowrap">
                        {r.saved_stipend ? fmt(r.saved_stipend) : <span className="text-gray-300">-</span>}
                      </td>
                      {/* LOP Deduction */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {(r.deductions ?? 0) > 0
                          ? <span className="text-red-500 font-medium">- {fmt(r.deductions)}</span>
                          : <span className="text-gray-300">-</span>
                        }
                      </td>
                      {/* Net Stipend */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {r.net_stipend != null
                          ? <span className="font-bold text-teal-700 text-base">{fmt(r.net_stipend)}</span>
                          : <span className="text-gray-300">-</span>
                        }
                      </td>
                      {/* Status */}
                      <td className="px-4 py-3.5">
                        {!r.payslip_id ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 border border-amber-200">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        ) : r.payslip_status === 'paid' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-600 border border-green-200">
                            <CheckCircle2 className="w-3 h-3" /> Sent
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-600 border border-teal-200">
                            <FileText className="w-3 h-3" /> Generated
                          </span>
                        )}
                      </td>
                      {/* Actions */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openGenerate(r)}
                            title={r.payslip_id ? 'Edit & Regenerate' : 'Generate Payslip'}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 transition-colors whitespace-nowrap"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            {r.payslip_id ? 'Edit' : 'Generate'}
                          </button>
                          {r.payslip_id && r.payslip_status !== 'paid' && (
                            <button
                              onClick={() => setSendTarget(r)}
                              title="Send via Email"
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors whitespace-nowrap"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Send
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* Footer row count */}
          {!loading && filtered.length > 0 && (
            <div className="px-4 py-3 border-t border-gray-50 text-xs text-gray-400">
              Showing {filtered.length} of {records.length} intern{records.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>

      </div>

      {/* ------ Generate / Edit Modal --------------------------------------------------------------------------------------------------------------------- */}
      {genModal.open && genModal.intern && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-50 rounded-xl">
                  <GraduationCap className="w-5 h-5 text-teal-600" />
                </div>
                <h2 className="text-base font-bold text-gray-900">
                  {genModal.intern.payslip_id ? 'Edit Stipend Payslip' : 'Generate Stipend Payslip'}
                </h2>
              </div>
              <button
                onClick={() => setGenModal({ open: false, intern: null })}
                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Intern info */}
              <div className="flex items-center gap-3 bg-teal-50 rounded-xl px-4 py-3">
                <div className="w-10 h-10 rounded-full bg-teal-200 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-teal-800">
                    {genModal.intern.first_name?.[0]}{genModal.intern.last_name?.[0]}
                  </span>
                </div>
                <div>
                  <div className="font-semibold text-teal-900 text-sm">
                    {genModal.intern.first_name} {genModal.intern.last_name}
                  </div>
                  <div className="text-xs text-teal-600">
                    {genModal.intern.employee_id} {MONTHS[month - 1]} {year}
                  </div>
                </div>
              </div>

              {/* Stipend input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Monthly Stipend (Rs. ) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">Rs. </span>
                  <input
                    type="number"
                    value={genStipend}
                    onChange={e => setGenStipend(e.target.value)}
                    placeholder="e.g. 8000"
                    min="0"
                    className="w-full pl-7 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea
                  value={genNotes}
                  onChange={e => setGenNotes(e.target.value)}
                  rows={3}
                  placeholder="Any special note for this month..."
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>

              {/* Info note */}
              <div className="flex items-start gap-2 bg-amber-50 rounded-lg px-3 py-2.5 text-xs text-amber-700">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-500" />
                LOP deduction is calculated automatically from the intern's attendance record.
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 pb-6">
              <button
                onClick={() => setGenModal({ open: false, intern: null })}
                className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitGenerate}
                disabled={genLoading || !genStipend}
                className="px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                {genLoading
                  ? <><RefreshCw className="w-4 h-4 animate-spin" /> Generating...</>
                  : genModal.intern.payslip_id
                  ? <><Edit3 className="w-4 h-4" /> Update & Send</>
                  : <><FileText className="w-4 h-4" /> Generate & Send</>
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------ Send Confirmation Modal --------------------------------------------------------------------------------------------------------------- */}
      {sendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-50 rounded-xl">
                  <Mail className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">Send Stipend Slip</h2>
                  <p className="text-sm text-gray-500">This will email the payslip to the intern.</p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl px-4 py-3 space-y-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-teal-700">
                      {sendTarget.first_name?.[0]}{sendTarget.last_name?.[0]}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">{sendTarget.first_name} {sendTarget.last_name}</div>
                    <div className="text-xs text-gray-500">{sendTarget.email}</div>
                  </div>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-gray-200">
                  <span className="text-gray-500 text-xs">Net Stipend</span>
                  <span className="font-bold text-teal-700 text-base">{fmt(sendTarget.net_stipend)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  onClick={() => setSendTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmSend}
                  disabled={sendLoading}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                >
                  {sendLoading
                    ? <><RefreshCw className="w-4 h-4 animate-spin" /> Sending...</>
                    : <><Send className="w-4 h-4" /> Send Email</>
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

