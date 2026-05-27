import { useState, useEffect, useCallback, Fragment, type ReactElement } from 'react';
import { DashboardLayout } from '../../components/layout';
import { useAuthStore } from '../../store';
import { recruitmentService, type Candidate, type CandidateDocument } from '../../services/recruitmentService';
import api from '../../services/api';
import {
  Search, Plus, X, ChevronLeft, ChevronRight, Eye, Edit2, Trash2,
  Upload, FileText, Download, UserPlus, Filter, RefreshCw, MapPin,
  Briefcase, Calendar, Phone, Mail, Clock, CheckCircle2, XCircle, Pause,
  Lock, AlertCircle, Info
} from 'lucide-react';

/* ───── helpers ───── */
const STATUS_COLORS: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
  selected: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  offer_sent: 'bg-purple-50 text-purple-700 border-purple-200',
  joined: 'bg-teal-50 text-teal-700 border-teal-200',
  withdrawn: 'bg-slate-100 text-slate-600 border-slate-200',
};

const STAGE_ICON: Record<string, ReactElement> = {
  pending: <Clock className="w-3.5 h-3.5 text-amber-500" />,
  selected: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />,
  rejected: <XCircle className="w-3.5 h-3.5 text-red-500" />,
  on_hold: <Pause className="w-3.5 h-3.5 text-slate-400" />,
  na: <span className="text-[10px] text-slate-400">N/A</span>,
};

const STAGE_BG: Record<string, string> = {
  pending: 'bg-amber-50',
  selected: 'bg-emerald-50',
  rejected: 'bg-red-50',
  on_hold: 'bg-slate-50',
  na: 'bg-slate-50',
};

const SCREENING_ICON: Record<string, ReactElement> = {
  pending: <Clock className="w-3.5 h-3.5 text-amber-500" />,
  screened: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />,
  rejected: <XCircle className="w-3.5 h-3.5 text-red-500" />,
};
const SCREENING_BG: Record<string, string> = {
  pending: 'bg-amber-50',
  screened: 'bg-emerald-50',
  rejected: 'bg-red-50',
};

const humanize = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const emptyForm: Partial<Candidate> = {
  full_name: '', email: '', phone: '', current_location: '', position: '',
  department_id: null, years_of_experience: 0, current_ctc: '', expected_ctc: '',
  notice_period: '', source: '', screening_status: 'pending', screening_remarks: '',
  comments: '', l1_status: 'pending', l2_status: 'pending',
  l3_status: 'pending', overall_status: 'new', joining_date: null,
  l1_interviewer: '', l1_remarks: '', l2_interviewer: '', l2_remarks: '',
  l3_interviewer: '', l3_remarks: '', offered_ctc: '',
};

/* ───── Component ───── */
const Recruitment = () => {
  const { user } = useAuthStore();

  /* list state */
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);

  /* modals */
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [form, setForm] = useState<Partial<Candidate>>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [viewCandidate, setViewCandidate] = useState<Candidate | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docType, setDocType] = useState('resume');

  /* toast / popup state */
  const [toast, setToast] = useState<{ type: 'error' | 'warning' | 'success' | 'info'; title: string; message: string } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);

  /* fetch departments once */
  useEffect(() => {
    api.get('/departments').then(r => setDepartments(r.data?.data?.departments || [])).catch(() => {});
  }, []);

  /* fetch list */
  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await recruitmentService.getCandidates({ page, search, status: filterStatus });
      setCandidates(res.candidates);
      setTotal(res.total);
      setPages(res.pages);
    } catch { /* ignore */ }
    setLoading(false);
  }, [page, search, filterStatus]);

  useEffect(() => { fetchList(); }, [fetchList]);

  /* form helpers */
  const openCreate = () => { setEditing(null); setForm({ ...emptyForm }); setShowForm(true); };
  const openEdit = (c: Candidate) => {
    setEditing(c);
    setForm({
      full_name: c.full_name, email: c.email, phone: c.phone,
      current_location: c.current_location || '', position: c.position,
      department_id: c.department_id, years_of_experience: c.years_of_experience,
      current_ctc: c.current_ctc || '', expected_ctc: c.expected_ctc || '',
      notice_period: c.notice_period || '', source: c.source || '',
      screening_status: c.screening_status || 'pending', screening_date: c.screening_date || null,
      screening_by: c.screening_by || '', screening_remarks: c.screening_remarks || '',
      comments: c.comments || '',
      l1_status: c.l1_status, l1_date: c.l1_date || null,
      l1_interviewer: c.l1_interviewer || '', l1_remarks: c.l1_remarks || '',
      l2_status: c.l2_status, l2_date: c.l2_date || null,
      l2_interviewer: c.l2_interviewer || '', l2_remarks: c.l2_remarks || '',
      l3_status: c.l3_status, l3_date: c.l3_date || null,
      l3_interviewer: c.l3_interviewer || '', l3_remarks: c.l3_remarks || '',
      overall_status: c.overall_status, offered_ctc: c.offered_ctc || '',
      joining_date: c.joining_date || null,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.full_name?.trim() || !form.email?.trim() || !form.phone?.trim() || !form.position?.trim()) {
      setShowForm(false);
      setToast({ type: 'warning', title: 'Missing Fields', message: 'Please fill in all required fields: Full Name, Email, Phone, and Position.' });
      return;
    }
    // Client-side duplicate check for new candidates
    if (!editing) {
      const dup = candidates.find(c =>
        c.email.toLowerCase() === form.email!.trim().toLowerCase() ||
        c.phone === form.phone!.trim()
      );
      if (dup) {
        setShowForm(false);
        setToast({ type: 'error', title: 'Duplicate Candidate', message: `${dup.full_name} (${dup.email}) already exists with the same email or phone number.` });
        return;
      }
    }
    setSaving(true);
    try {
      if (editing) {
        await recruitmentService.updateCandidate(editing.id, form);
      } else {
        await recruitmentService.createCandidate(form);
      }
      setShowForm(false);
      setToast({ type: 'success', title: 'Saved', message: editing ? 'Candidate updated successfully.' : 'Candidate added successfully.' });
      fetchList();
    } catch (e: unknown) {
      setShowForm(false);
      setToast({ type: 'error', title: 'Save Failed', message: (e as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Something went wrong while saving. Please try again.' });
    }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    setConfirmDialog({
      title: 'Delete Candidate',
      message: 'Are you sure you want to permanently delete this candidate? This action cannot be undone.',
      onConfirm: async () => {
        setConfirmDialog(null);
        try { await recruitmentService.deleteCandidate(id); fetchList(); } catch { /* ignore */ }
      },
    });
  };

  /* view detail */
  const openView = async (id: number) => {
    try {
      const c = await recruitmentService.getCandidate(id);
      setViewCandidate(c);
    } catch { /* ignore */ }
  };

  /* doc upload */
  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!viewCandidate || !e.target.files?.[0]) return;
    setUploadingDoc(true);
    const fd = new FormData();
    fd.append('file', e.target.files[0]);
    fd.append('doc_type', docType);
    fd.append('doc_name', e.target.files[0].name);
    try {
      await recruitmentService.uploadDocument(viewCandidate.id, fd);
      const c = await recruitmentService.getCandidate(viewCandidate.id);
      setViewCandidate(c);
    } catch { /* ignore */ }
    setUploadingDoc(false);
    e.target.value = '';
  };

  const handleDocDelete = async (docId: number) => {
    if (!viewCandidate) return;
    setConfirmDialog({
      title: 'Delete Document',
      message: 'Are you sure you want to delete this document? This action cannot be undone.',
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          await recruitmentService.deleteDocument(docId);
          const c = await recruitmentService.getCandidate(viewCandidate.id);
          setViewCandidate(c);
        } catch { /* ignore */ }
      },
    });
  };

  /* field updater with cascading logic */
  const f = (key: string, val: any) => setForm(prev => {
    const next: Record<string, any> = { ...prev, [key]: val };
    const today = new Date().toISOString().split('T')[0];
    if (key === 'screening_status') {
      if ((val === 'screened' || val === 'rejected') && !prev.screening_date) next.screening_date = today;
      if (val === 'screened' && prev.overall_status === 'new') next.overall_status = 'in_progress';
      if (val === 'rejected') { next.overall_status = 'rejected'; next.l1_status = 'pending'; next.l2_status = 'pending'; next.l3_status = 'pending'; }
      if (val === 'pending') { next.l1_status = 'pending'; next.l2_status = 'pending'; next.l3_status = 'pending'; }
    }
    if (key === 'l1_status') {
      if ((val === 'selected' || val === 'rejected') && !(prev as any).l1_date) next.l1_date = today;
      if (val === 'rejected') { next.overall_status = 'rejected'; next.l2_status = 'pending'; next.l3_status = 'pending'; }
    }
    if (key === 'l2_status') {
      if ((val === 'selected' || val === 'rejected') && !(prev as any).l2_date) next.l2_date = today;
      if (val === 'rejected') { next.overall_status = 'rejected'; next.l3_status = 'pending'; }
    }
    if (key === 'l3_status') {
      if ((val === 'selected' || val === 'rejected') && !(prev as any).l3_date) next.l3_date = today;
      if (val === 'rejected') next.overall_status = 'rejected';
    }
    return next as Partial<Candidate>;
  });

  /* pipeline state (form) */
  const isRejected = form.screening_status === 'rejected' || form.l1_status === 'rejected' || form.l2_status === 'rejected' || form.l3_status === 'rejected';
  const rejectedStage = form.screening_status === 'rejected' ? 'Initial Screening' : form.l1_status === 'rejected' ? 'L1 Interview' : form.l2_status === 'rejected' ? 'L2 Interview' : form.l3_status === 'rejected' ? 'L3 Interview' : null;
  const canSeeL1 = form.screening_status === 'screened';
  const canSeeL2 = canSeeL1 && form.l1_status === 'selected';
  const canSeeL3 = canSeeL2 && form.l2_status === 'selected';
  const canSeeFinal = canSeeL3 && form.l3_status === 'selected';

  const pipelineStages = [
    { key: 'screening', label: 'Screening', status: form.screening_status === 'screened' ? 'completed' : form.screening_status === 'rejected' ? 'rejected' : 'active' },
    { key: 'l1', label: 'L1', status: !canSeeL1 ? 'upcoming' : form.l1_status === 'selected' ? 'completed' : form.l1_status === 'rejected' ? 'rejected' : 'active' },
    { key: 'l2', label: 'L2', status: !canSeeL2 ? 'upcoming' : form.l2_status === 'selected' ? 'completed' : form.l2_status === 'rejected' ? 'rejected' : 'active' },
    { key: 'l3', label: 'L3', status: !canSeeL3 ? 'upcoming' : form.l3_status === 'selected' ? 'completed' : form.l3_status === 'rejected' ? 'rejected' : 'active' },
    { key: 'final', label: 'Decision', status: !canSeeFinal ? 'upcoming' : ['selected','offer_sent','joined'].includes(form.overall_status || '') ? 'completed' : 'active' },
  ];

  /* pipeline state (view modal) */
  const vcScreened = viewCandidate?.screening_status === 'screened';
  const vcL1Passed = vcScreened && viewCandidate?.l1_status === 'selected';
  const vcL2Passed = vcL1Passed && viewCandidate?.l2_status === 'selected';
  const vcL3Passed = vcL2Passed && viewCandidate?.l3_status === 'selected';
  const vcIsRejected = viewCandidate?.screening_status === 'rejected' || viewCandidate?.l1_status === 'rejected' || viewCandidate?.l2_status === 'rejected' || viewCandidate?.l3_status === 'rejected';
  const vcRejectedStage = !viewCandidate ? null : viewCandidate.screening_status === 'rejected' ? 'Initial Screening' : viewCandidate.l1_status === 'rejected' ? 'L1 Interview' : viewCandidate.l2_status === 'rejected' ? 'L2 Interview' : viewCandidate.l3_status === 'rejected' ? 'L3 Interview' : null;

  /* ───── RENDER ───── */
  return (
    <DashboardLayout title="Recruitment" role={user?.role || 'hr_executive'}>
      <div className="flex flex-col gap-5">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Recruitment Pipeline</h1>
            <p className="text-slate-500 text-sm mt-0.5">{total} total candidates</p>
          </div>
          <button onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 transition-colors">
            <Plus className="w-4 h-4" /> Add Candidate
          </button>
        </div>

        {/* Search + Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, phone…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
          <button onClick={() => setShowFilters(!showFilters)} className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            <Filter className="w-4 h-4" /> Filters
          </button>
          <button onClick={() => fetchList()} className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-2">
            {['', 'new', 'in_progress', 'selected', 'rejected', 'offer_sent', 'joined', 'withdrawn'].map(s => (
              <button
                key={s}
                onClick={() => { setFilterStatus(s); setPage(1); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                  filterStatus === s ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {s === '' ? 'All' : humanize(s)}
              </button>
            ))}
          </div>
        )}

        {/* Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Candidate</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 hidden md:table-cell">Position</th>
                  <th className="text-center px-3 py-3 font-semibold text-slate-600">Screen</th>
                  <th className="text-center px-3 py-3 font-semibold text-slate-600">L1</th>
                  <th className="text-center px-3 py-3 font-semibold text-slate-600">L2</th>
                  <th className="text-center px-3 py-3 font-semibold text-slate-600">L3</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                  <th className="text-right px-4 py-3 font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  [...Array(6)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-32" /></td>
                      <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 bg-gray-200 rounded w-24" /></td>
                      <td className="px-3 py-3"><div className="h-4 bg-gray-200 rounded w-8 mx-auto" /></td>
                      <td className="px-3 py-3"><div className="h-4 bg-gray-200 rounded w-8 mx-auto" /></td>
                      <td className="px-3 py-3"><div className="h-4 bg-gray-200 rounded w-8 mx-auto" /></td>
                      <td className="px-3 py-3"><div className="h-4 bg-gray-200 rounded w-8 mx-auto" /></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-20" /></td>
                      <td className="px-4 py-3"><div className="h-4 bg-gray-200 rounded w-16 ml-auto" /></td>
                    </tr>
                  ))
                ) : candidates.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-16 text-slate-400">
                    <UserPlus className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    No candidates found
                  </td></tr>
                ) : candidates.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{c.full_name}</p>
                      <p className="text-xs text-slate-400">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-slate-600">{c.position}</td>
                    <td className="px-3 py-3 text-center"><div className={`inline-flex items-center justify-center w-7 h-7 rounded-full ${SCREENING_BG[c.screening_status] || 'bg-slate-50'}`}>{SCREENING_ICON[c.screening_status] || <Clock className="w-3.5 h-3.5 text-slate-400" />}</div></td>
                    <td className="px-3 py-3 text-center"><div className={`inline-flex items-center justify-center w-7 h-7 rounded-full ${c.screening_status === 'screened' ? STAGE_BG[c.l1_status] : 'bg-slate-50'}`}>{c.screening_status === 'screened' ? STAGE_ICON[c.l1_status] : <span className="text-[10px] text-slate-300">—</span>}</div></td>
                    <td className="px-3 py-3 text-center"><div className={`inline-flex items-center justify-center w-7 h-7 rounded-full ${c.screening_status === 'screened' && c.l1_status === 'selected' ? STAGE_BG[c.l2_status] : 'bg-slate-50'}`}>{c.screening_status === 'screened' && c.l1_status === 'selected' ? STAGE_ICON[c.l2_status] : <span className="text-[10px] text-slate-300">—</span>}</div></td>
                    <td className="px-3 py-3 text-center"><div className={`inline-flex items-center justify-center w-7 h-7 rounded-full ${c.screening_status === 'screened' && c.l1_status === 'selected' && c.l2_status === 'selected' ? STAGE_BG[c.l3_status] : 'bg-slate-50'}`}>{c.screening_status === 'screened' && c.l1_status === 'selected' && c.l2_status === 'selected' ? STAGE_ICON[c.l3_status] : <span className="text-[10px] text-slate-300">—</span>}</div></td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full border ${STATUS_COLORS[c.overall_status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {humanize(c.overall_status)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openView(c.id)} className="p-1.5 rounded hover:bg-slate-100"><Eye className="w-4 h-4 text-slate-500" /></button>
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded hover:bg-slate-100"><Edit2 className="w-4 h-4 text-slate-500" /></button>
                        <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-400" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
              <p className="text-xs text-slate-500">Page {page} of {pages} · {total} records</p>
              <div className="flex gap-1">
                <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
                <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}
        </div>

        {/* ════════ ADD / EDIT MODAL ════════ */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 overflow-y-auto">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl my-8" onClick={e => e.stopPropagation()}>
              {/* header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Candidate' : 'Add Candidate'}</h2>
                <button onClick={() => setShowForm(false)} className="p-1.5 rounded hover:bg-slate-100"><X className="w-5 h-5 text-slate-500" /></button>
              </div>

              {/* Pipeline Progress Indicator */}
              <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-slate-100 border-b border-slate-200">
                <div className="flex items-center justify-between max-w-xl mx-auto">
                  {pipelineStages.map((stage, i) => (
                    <Fragment key={stage.key}>
                      {i > 0 && (
                        <div className={`flex-1 h-0.5 mx-1 ${pipelineStages[i-1].status === 'completed' ? 'bg-emerald-400' : pipelineStages[i-1].status === 'rejected' ? 'bg-red-300' : 'bg-slate-200'}`} />
                      )}
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${stage.status === 'completed' ? 'bg-emerald-500 border-emerald-500 text-white' : stage.status === 'rejected' ? 'bg-red-500 border-red-500 text-white' : stage.status === 'active' ? 'bg-white border-blue-500 text-blue-600 shadow-sm' : 'bg-white border-slate-200 text-slate-400'}`}>
                          {stage.status === 'completed' ? <CheckCircle2 className="w-4 h-4" /> : stage.status === 'rejected' ? <XCircle className="w-4 h-4" /> : i + 1}
                        </div>
                        <span className={`text-[10px] font-semibold ${stage.status === 'completed' ? 'text-emerald-600' : stage.status === 'rejected' ? 'text-red-600' : stage.status === 'active' ? 'text-blue-600' : 'text-slate-400'}`}>{stage.label}</span>
                      </div>
                    </Fragment>
                  ))}
                </div>
              </div>

              {isRejected && (
                <div className="mx-6 mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                  <Lock className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-800">Process Stopped — Rejected at {rejectedStage}</p>
                    <p className="text-xs text-red-600 mt-0.5">The recruitment pipeline is locked. No further changes can be made to the interview process.</p>
                  </div>
                </div>
              )}

              <div className="px-6 py-5 max-h-[60vh] overflow-y-auto">
                {/* Personal Info */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Personal Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <Input label="Full Name *" value={form.full_name || ''} onChange={v => f('full_name', v)} />
                  <Input label="Email *" value={form.email || ''} onChange={v => f('email', v)} type="email" />
                  <Input label="Phone *" value={form.phone || ''} onChange={v => f('phone', v)} />
                  <Input label="Current Location" value={form.current_location || ''} onChange={v => f('current_location', v)} />
                </div>

                {/* Professional Info */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Professional Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <Input label="Position *" value={form.position || ''} onChange={v => f('position', v)} />
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
                    <select value={form.department_id ?? ''} onChange={e => f('department_id', e.target.value ? Number(e.target.value) : null)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300">
                      <option value="">Select</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <Input label="Experience (years)" value={String(form.years_of_experience || '')} onChange={v => f('years_of_experience', Number(v))} type="number" />
                  <Input label="Current CTC" value={form.current_ctc || ''} onChange={v => f('current_ctc', v)} />
                  <Input label="Expected CTC" value={form.expected_ctc || ''} onChange={v => f('expected_ctc', v)} />
                  <Input label="Notice Period" value={form.notice_period || ''} onChange={v => f('notice_period', v)} />
                  <Input label="Source" value={form.source || ''} onChange={v => f('source', v)} placeholder="LinkedIn, Naukri, Referral…" />
                </div>

                {/* Comments Section */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Comments / Notes</h3>
                <div className="mb-6">
                  <textarea 
                    value={form.comments || ''} 
                    onChange={e => f('comments', e.target.value)} 
                    rows={3} 
                    placeholder="Add general notes or comments about this candidate..."
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 resize-none"
                  />
                </div>

                {/* ── STEP 1: INITIAL SCREENING ── */}
                <div className={`border-2 rounded-xl p-5 mb-5 transition-all ${
                  form.screening_status === 'screened' ? 'border-emerald-200 bg-emerald-50/30' :
                  form.screening_status === 'rejected' ? 'border-red-200 bg-red-50/30' :
                  'border-blue-200 bg-blue-50/20'
                }`}>
                  <div className="flex items-center gap-2 mb-4">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      form.screening_status === 'screened' ? 'bg-emerald-500 text-white' :
                      form.screening_status === 'rejected' ? 'bg-red-500 text-white' :
                      'bg-blue-500 text-white'
                    }`}>1</div>
                    <h3 className="text-sm font-bold text-slate-800">Initial Screening</h3>
                    {form.screening_status === 'screened' && <span className="ml-auto text-xs font-semibold text-emerald-600 bg-emerald-100 px-2.5 py-0.5 rounded-full">Passed</span>}
                    {form.screening_status === 'rejected' && <span className="ml-auto text-xs font-semibold text-red-600 bg-red-100 px-2.5 py-0.5 rounded-full flex items-center gap-1"><Lock className="w-3 h-3" /> Rejected</span>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Screening Status *</label>
                      <select
                        value={form.screening_status || 'pending'}
                        onChange={e => f('screening_status', e.target.value)}
                        disabled={isRejected}
                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:bg-slate-100 disabled:cursor-not-allowed"
                      >
                        <option value="pending">Pending</option>
                        <option value="screened">Screened — Proceed to Interviews</option>
                        <option value="rejected">Rejected at Screening</option>
                      </select>
                    </div>
                    <Input label="Screened By" value={form.screening_by || ''} onChange={v => f('screening_by', v)} placeholder="Name of screener" disabled={isRejected} />
                  </div>
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Screening Remarks</label>
                    <textarea
                      value={form.screening_remarks || ''}
                      onChange={e => f('screening_remarks', e.target.value)}
                      rows={2}
                      disabled={isRejected}
                      placeholder="Notes from initial screening..."
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 resize-none disabled:bg-slate-100 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* ── STEP 2: L1 INTERVIEW ── */}
                {canSeeL1 && (
                  <InterviewStageCard step={2} label="L1 Interview" stageKey="l1" form={form} f={f} isRejected={isRejected} isCompleted={form.l1_status === 'selected'} isStageRejected={form.l1_status === 'rejected'} />
                )}
                {!canSeeL1 && !isRejected && form.screening_status === 'pending' && (
                  <LockedStageHint step={2} label="L1 Interview" hint="Complete Initial Screening to unlock" />
                )}

                {/* ── STEP 3: L2 INTERVIEW ── */}
                {canSeeL2 && (
                  <InterviewStageCard step={3} label="L2 Interview" stageKey="l2" form={form} f={f} isRejected={isRejected} isCompleted={form.l2_status === 'selected'} isStageRejected={form.l2_status === 'rejected'} />
                )}
                {canSeeL1 && !canSeeL2 && !isRejected && (
                  <LockedStageHint step={3} label="L2 Interview" hint="L1 must be Selected to unlock" />
                )}

                {/* ── STEP 4: L3 INTERVIEW ── */}
                {canSeeL3 && (
                  <InterviewStageCard step={4} label="L3 Interview" stageKey="l3" form={form} f={f} isRejected={isRejected} isCompleted={form.l3_status === 'selected'} isStageRejected={form.l3_status === 'rejected'} />
                )}
                {canSeeL2 && !canSeeL3 && !isRejected && (
                  <LockedStageHint step={4} label="L3 Interview" hint="L2 must be Selected to unlock" />
                )}

                {/* ── STEP 5: FINAL DECISION ── */}
                {canSeeFinal && (
                  <div className="border-2 border-purple-200 bg-purple-50/30 rounded-xl p-5 mb-5">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-purple-500 text-white">5</div>
                      <h3 className="text-sm font-bold text-slate-800">Final Decision</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Overall Status</label>
                        <select value={form.overall_status || 'new'} onChange={e => f('overall_status', e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300">
                          {['selected','offer_sent','joined','withdrawn'].map(s => (
                            <option key={s} value={s}>{humanize(s)}</option>
                          ))}
                        </select>
                      </div>
                      <Input label="Offered CTC" value={form.offered_ctc || ''} onChange={v => f('offered_ctc', v)} />
                      <Input label="Joining Date" value={form.joining_date || ''} onChange={v => f('joining_date', v)} type="date" />
                    </div>
                  </div>
                )}
                {canSeeL3 && !canSeeFinal && !isRejected && (
                  <LockedStageHint step={5} label="Final Decision" hint="L3 must be Selected to unlock" />
                )}
              </div>

              {/* footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-700 disabled:opacity-50 transition-colors">
                  {saving ? 'Saving…' : editing ? 'Update' : 'Add Candidate'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════════ VIEW DETAIL MODAL ════════ */}
        {viewCandidate && (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 overflow-y-auto">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl my-8">
              {/* header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{viewCandidate.full_name}</h2>
                  <p className="text-xs text-slate-400">{viewCandidate.position} · Added {new Date(viewCandidate.created_at).toLocaleDateString()}</p>
                </div>
                <button onClick={() => setViewCandidate(null)} className="p-1.5 rounded hover:bg-slate-100"><X className="w-5 h-5 text-slate-500" /></button>
              </div>

              <div className="px-6 py-5 max-h-[72vh] overflow-y-auto">
                {/* Status Badge */}
                <div className="flex items-center gap-3 mb-5">
                  <span className={`inline-block px-3 py-1.5 text-xs font-semibold rounded-full border ${STATUS_COLORS[viewCandidate.overall_status]}`}>
                    {humanize(viewCandidate.overall_status)}
                  </span>
                  {vcIsRejected && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-red-200 bg-red-50 text-red-700">
                      <Lock className="w-3 h-3" /> Stopped at {vcRejectedStage}
                    </span>
                  )}
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                  <InfoItem icon={<Mail className="w-3.5 h-3.5" />} label="Email" value={viewCandidate.email} />
                  <InfoItem icon={<Phone className="w-3.5 h-3.5" />} label="Phone" value={viewCandidate.phone} />
                  <InfoItem icon={<MapPin className="w-3.5 h-3.5" />} label="Location" value={viewCandidate.current_location || '—'} />
                  <InfoItem icon={<Briefcase className="w-3.5 h-3.5" />} label="Experience" value={`${viewCandidate.years_of_experience} yrs`} />
                  <InfoItem icon={<Calendar className="w-3.5 h-3.5" />} label="Joining Date" value={viewCandidate.joining_date || '—'} />
                  <InfoItem icon={<Briefcase className="w-3.5 h-3.5" />} label="Source" value={viewCandidate.source || '—'} />
                </div>

                {/* CTC Info */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="border border-slate-200 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400 font-semibold">Current CTC</p>
                    <p className="text-sm font-bold text-slate-800 mt-1">{viewCandidate.current_ctc || '—'}</p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400 font-semibold">Expected CTC</p>
                    <p className="text-sm font-bold text-slate-800 mt-1">{viewCandidate.expected_ctc || '—'}</p>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3 text-center">
                    <p className="text-[10px] uppercase text-slate-400 font-semibold">Offered CTC</p>
                    <p className="text-sm font-bold text-slate-800 mt-1">{viewCandidate.offered_ctc || '—'}</p>
                  </div>
                </div>

                {/* Comments */}
                {viewCandidate.comments && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Comments</h3>
                    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{viewCandidate.comments}</p>
                    </div>
                  </div>
                )}

                {/* ═══ RECRUITMENT PIPELINE ═══ */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Recruitment Pipeline</h3>
                <div className="relative pl-8 mb-6">
                  {/* Timeline stages */}
                  {[
                    { label: 'Initial Screening', status: viewCandidate.screening_status === 'screened' ? 'passed' : viewCandidate.screening_status === 'rejected' ? 'rejected' : 'pending', by: viewCandidate.screening_by, date: viewCandidate.screening_date, remarks: viewCandidate.screening_remarks, visible: true },
                    { label: 'L1 Interview', status: viewCandidate.l1_status === 'selected' ? 'passed' : viewCandidate.l1_status === 'rejected' ? 'rejected' : viewCandidate.l1_status === 'on_hold' ? 'on_hold' : 'pending', by: viewCandidate.l1_interviewer, date: viewCandidate.l1_date, remarks: viewCandidate.l1_remarks, visible: vcScreened },
                    { label: 'L2 Interview', status: viewCandidate.l2_status === 'selected' ? 'passed' : viewCandidate.l2_status === 'rejected' ? 'rejected' : viewCandidate.l2_status === 'on_hold' ? 'on_hold' : 'pending', by: viewCandidate.l2_interviewer, date: viewCandidate.l2_date, remarks: viewCandidate.l2_remarks, visible: vcL1Passed },
                    { label: 'L3 Interview', status: viewCandidate.l3_status === 'selected' ? 'passed' : viewCandidate.l3_status === 'rejected' ? 'rejected' : viewCandidate.l3_status === 'on_hold' ? 'on_hold' : 'pending', by: viewCandidate.l3_interviewer, date: viewCandidate.l3_date, remarks: viewCandidate.l3_remarks, visible: vcL2Passed },
                    { label: 'Final Decision', status: ['selected','offer_sent','joined'].includes(viewCandidate.overall_status) ? 'passed' : 'pending', by: null, date: viewCandidate.joining_date, remarks: viewCandidate.offered_ctc ? `Offered CTC: ${viewCandidate.offered_ctc}` : null, visible: vcL3Passed },
                  ].filter(s => s.visible).map((stage, i, arr) => {
                    const isLast = i === arr.length - 1;
                    const dotColor = stage.status === 'passed' ? 'bg-emerald-500' : stage.status === 'rejected' ? 'bg-red-500' : stage.status === 'on_hold' ? 'bg-amber-500' : 'bg-slate-300';
                    const lineColor = stage.status === 'passed' ? 'bg-emerald-300' : stage.status === 'rejected' ? 'bg-red-300' : 'bg-slate-200';
                    const bgColor = stage.status === 'passed' ? 'bg-emerald-50' : stage.status === 'rejected' ? 'bg-red-50' : stage.status === 'on_hold' ? 'bg-amber-50' : 'bg-slate-50';
                    return (
                      <div key={i} className="relative pb-6 last:pb-0">
                        {!isLast && <div className={`absolute left-[-20px] top-6 bottom-0 w-0.5 ${lineColor}`} />}
                        <div className={`absolute left-[-24px] top-1.5 w-3 h-3 rounded-full ${dotColor} ring-2 ring-white`} />
                        <div className={`border border-slate-200 rounded-lg p-4 ${bgColor}`}>
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-sm font-bold text-slate-800">{stage.label}</h4>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              stage.status === 'passed' ? 'bg-emerald-100 text-emerald-700' :
                              stage.status === 'rejected' ? 'bg-red-100 text-red-700' :
                              stage.status === 'on_hold' ? 'bg-amber-100 text-amber-700' :
                              'bg-slate-100 text-slate-500'
                            }`}>
                              {stage.status === 'passed' ? '\u2713 Passed' : stage.status === 'rejected' ? '\u2717 Rejected' : stage.status === 'on_hold' ? 'On Hold' : '\u23F3 Pending'}
                            </span>
                          </div>
                          {stage.by && <p className="text-xs text-slate-600">By: {stage.by}</p>}
                          {stage.date && <p className="text-xs text-slate-500">Date: {stage.date}</p>}
                          {stage.remarks && <p className="text-xs text-slate-500 mt-1 italic">"{stage.remarks}"</p>}
                          {stage.status === 'rejected' && (
                            <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 font-medium">
                              <Lock className="w-3 h-3" /> Process stopped here
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {!vcL3Passed && !vcIsRejected && (
                    <div className="relative pb-0">
                      <div className="absolute left-[-24px] top-1.5 w-3 h-3 rounded-full bg-slate-200 ring-2 ring-white" />
                      <div className="border-2 border-dashed border-slate-200 rounded-lg p-4">
                        <p className="text-xs text-slate-400 italic">Next stages will appear as the candidate progresses...</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Documents */}
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Documents</h3>
                <div className="border border-slate-200 rounded-lg mb-4 overflow-hidden">
                  {viewCandidate.documents?.length ? (
                    <div className="divide-y divide-gray-100">
                      {viewCandidate.documents.map((doc: CandidateDocument) => (
                        <div key={doc.id} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <FileText className="w-4 h-4 text-slate-400" />
                            <div>
                              <p className="text-sm font-medium text-slate-700">{doc.doc_name}</p>
                              <p className="text-xs text-slate-400">{humanize(doc.doc_type)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <a href={`${api.defaults.baseURL?.replace('/api', '')}/${doc.file_path}`} target="_blank" rel="noreferrer" className="p-1.5 rounded hover:bg-slate-100"><Download className="w-4 h-4 text-slate-500" /></a>
                            <button onClick={() => handleDocDelete(doc.id)} className="p-1.5 rounded hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-400" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center py-8 text-sm text-slate-400">No documents uploaded</p>
                  )}
                </div>

                {/* Upload */}
                <div className="flex items-center gap-3">
                  <select value={docType} onChange={e => setDocType(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300">
                    <option value="resume">Resume</option>
                    <option value="id_proof">ID Proof</option>
                    <option value="education">Education Certificate</option>
                    <option value="experience">Experience Letter</option>
                    <option value="offer_letter">Offer Letter</option>
                    <option value="other">Other</option>
                  </select>
                  <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" /> {uploadingDoc ? 'Uploading…' : 'Upload Document'}
                    <input type="file" className="hidden" onChange={handleDocUpload} disabled={uploadingDoc} accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════════ TOAST POPUP ════════ */}
        {toast && (
          <ToastPopup type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        )}

        {/* ════════ CONFIRM DIALOG ════════ */}
        {confirmDialog && (
          <ConfirmDialog title={confirmDialog.title} message={confirmDialog.message} onConfirm={confirmDialog.onConfirm} onCancel={() => setConfirmDialog(null)} />
        )}
      </div>
    </DashboardLayout>
  );
};

/* ───── tiny helpers ───── */
const Input = ({ label, value, onChange, type = 'text', placeholder = '', disabled = false }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; disabled?: boolean;
}) => (
  <div>
    <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled}
      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:bg-slate-100 disabled:cursor-not-allowed" />
  </div>
);

const InfoItem = ({ icon, label, value }: { icon: ReactElement; label: string; value: string }) => (
  <div className="flex items-start gap-2">
    <div className="p-1.5 bg-slate-100 rounded text-slate-500 mt-0.5">{icon}</div>
    <div>
      <p className="text-[10px] uppercase text-slate-400 font-semibold">{label}</p>
      <p className="text-sm text-slate-700">{value}</p>
    </div>
  </div>
);

const InterviewStageCard = ({ step, label, stageKey, form, f, isRejected, isCompleted, isStageRejected }: {
  step: number; label: string; stageKey: string; form: Partial<Candidate>;
  f: (key: string, val: any) => void; isRejected: boolean;
  isCompleted: boolean; isStageRejected: boolean;
}) => (
  <div className={`border-2 rounded-xl p-5 mb-5 transition-all ${isCompleted ? 'border-emerald-200 bg-emerald-50/30' : isStageRejected ? 'border-red-200 bg-red-50/30' : 'border-blue-200 bg-blue-50/20'}`}>
    <div className="flex items-center gap-2 mb-4">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${isCompleted ? 'bg-emerald-500 text-white' : isStageRejected ? 'bg-red-500 text-white' : 'bg-blue-500 text-white'}`}>{step}</div>
      <h3 className="text-sm font-bold text-slate-800">{label}</h3>
      {isCompleted && <span className="ml-auto text-xs font-semibold text-emerald-600 bg-emerald-100 px-2.5 py-0.5 rounded-full">Selected</span>}
      {isStageRejected && <span className="ml-auto text-xs font-semibold text-red-600 bg-red-100 px-2.5 py-0.5 rounded-full flex items-center gap-1"><Lock className="w-3 h-3" /> Rejected</span>}
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
        <select value={(form as any)[`${stageKey}_status`] || 'pending'} onChange={e => f(`${stageKey}_status`, e.target.value)} disabled={isRejected} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:bg-slate-100 disabled:cursor-not-allowed">
          <option value="pending">Pending</option>
          <option value="selected">Selected</option>
          <option value="rejected">Rejected</option>
          <option value="on_hold">On Hold</option>
        </select>
      </div>
      <Input label="Interviewer" value={(form as any)[`${stageKey}_interviewer`] || ''} onChange={v => f(`${stageKey}_interviewer`, v)} disabled={isRejected} />
      <Input label="Date" value={(form as any)[`${stageKey}_date`] || ''} onChange={v => f(`${stageKey}_date`, v)} type="date" disabled={isRejected} />
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Remarks</label>
        <textarea value={(form as any)[`${stageKey}_remarks`] || ''} onChange={e => f(`${stageKey}_remarks`, e.target.value)} rows={2} disabled={isRejected} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300 resize-none disabled:bg-slate-100 disabled:cursor-not-allowed" />
      </div>
    </div>
  </div>
);

const LockedStageHint = ({ step, label, hint }: { step: number; label: string; hint: string }) => (
  <div className="border-2 border-dashed border-slate-200 rounded-xl p-5 mb-5 opacity-50">
    <div className="flex items-center gap-3">
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-slate-200 text-slate-400">{step}</div>
      <div>
        <h3 className="text-sm font-medium text-slate-400">{label}</h3>
        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><Lock className="w-3 h-3" /> {hint}</p>
      </div>
    </div>
  </div>
);

/* ───── Toast Popup ───── */
const TOAST_STYLES: Record<string, { bg: string; border: string; icon: ReactElement; titleColor: string }> = {
  error:   { bg: 'bg-red-50',    border: 'border-red-200',    icon: <XCircle className="w-5 h-5 text-red-500" />,       titleColor: 'text-red-800' },
  warning: { bg: 'bg-amber-50',  border: 'border-amber-200',  icon: <AlertCircle className="w-5 h-5 text-amber-500" />, titleColor: 'text-amber-800' },
  success: { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />, titleColor: 'text-emerald-800' },
  info:    { bg: 'bg-blue-50',   border: 'border-blue-200',   icon: <Info className="w-5 h-5 text-blue-500" />,         titleColor: 'text-blue-800' },
};

const ToastPopup = ({ type, title, message, onClose }: {
  type: 'error' | 'warning' | 'success' | 'info'; title: string; message: string; onClose: () => void;
}) => {
  const s = TOAST_STYLES[type];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className={`${s.bg} ${s.border} border-2 rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95`} onClick={e => e.stopPropagation()}>
        <div className="flex items-start gap-4">
          <div className="shrink-0 mt-0.5">{s.icon}</div>
          <div className="flex-1 min-w-0">
            <h3 className={`text-base font-bold ${s.titleColor}`}>{title}</h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{message}</p>
          </div>
          <button onClick={onClose} className="shrink-0 p-1 rounded-lg hover:bg-black/5 transition-colors">
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>
        <div className="mt-5 flex justify-end">
          <button onClick={onClose} className="px-5 py-2 text-sm font-semibold text-white bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors">
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

/* ───── Confirm Dialog ───── */
const ConfirmDialog = ({ title, message, onConfirm, onCancel }: {
  title: string; message: string; onConfirm: () => void; onCancel: () => void;
}) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-4" onClick={onCancel}>
    <div className="bg-white border-2 border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
      <div className="flex items-start gap-4">
        <div className="shrink-0 p-2 bg-red-100 rounded-full">
          <AlertCircle className="w-5 h-5 text-red-500" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{message}</p>
        </div>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button onClick={onCancel} className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
          Cancel
        </button>
        <button onClick={onConfirm} className="px-5 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-500 transition-colors">
          Delete
        </button>
      </div>
    </div>
  </div>
);

export { Recruitment };
export default Recruitment;
