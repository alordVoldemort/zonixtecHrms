import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Modal } from '../../components/ui';
import api from '../../services/api';
import { getProfilePhotoUrl } from '../../services/profileService';
import {
  Calendar,
  Search,
  RefreshCw,
  Check,
  X,
  ChevronDown,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  Building2,
  Filter,
  CalendarDays,
  FileText,
} from 'lucide-react';

interface LeaveRequest {
  id: number;
  user_id: number;
  user_name: string;
  employee_id: string;
  department_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: string;
  applied_on: string;
  approved_by?: string;
  rejection_reason?: string;
}

interface LeaveStats {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export const VPLeaveManagement: React.FC<{ role?: string }> = ({ role = 'vp' }) => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [stats, setStats] = useState<LeaveStats>({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingLeave, setRejectingLeave] = useState<LeaveRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchLeaves();
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/departments');
      setDepartments(res.data?.data || []);
    } catch { /* fetch departments failed */ }
  };

  const fetchLeaves = async () => {
    setIsLoading(true);
    try {
      const [pendingRes, allRes] = await Promise.all([
        api.get('/leave/pending').catch(() => ({ data: { data: [] } })),
        api.get('/leave/all').catch(() => ({ data: { data: [] } }))
      ]);

      const pendingData = Array.isArray(pendingRes.data?.data) 
        ? pendingRes.data.data 
        : pendingRes.data?.data?.data || [];
      
      const allData = Array.isArray(allRes.data?.data) 
        ? allRes.data.data 
        : allRes.data?.data?.data || [];

      // Combine and deduplicate
      const combinedMap = new Map();
      [...pendingData, ...allData].forEach((leave: any) => {
        if (!combinedMap.has(leave.id)) {
          combinedMap.set(leave.id, {
            id: leave.id,
            user_id: leave.user_id,
            user_name: `${leave.first_name || ''} ${leave.last_name || ''}`.trim() || leave.user_name || 'Unknown',
            employee_id: leave.employee_id || '',
            department_name: leave.department_name || 'N/A',
            leave_type: leave.leave_type || leave.type || 'leave',
            start_date: leave.start_date,
            end_date: leave.end_date,
            days: leave.days || 1,
            reason: leave.reason || '',
            status: leave.status || 'pending',
            applied_on: leave.created_at || leave.applied_on,
            approved_by: leave.approved_by_name,
            rejection_reason: leave.rejection_reason
          });
        }
      });

      const allLeaves = Array.from(combinedMap.values());
      setLeaves(allLeaves);

      // Calculate stats
      setStats({
        pending: allLeaves.filter(l => l.status === 'pending').length,
        approved: allLeaves.filter(l => l.status === 'approved').length,
        rejected: allLeaves.filter(l => l.status === 'rejected').length,
        total: allLeaves.length
      });

    } catch { /* fetch leaves failed */ } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (leaveId: number) => {
    setProcessingId(leaveId);
    try {
      await api.put(`/leave/${leaveId}/approve`);
      setLeaves(prev => prev.map(l => l.id === leaveId ? { ...l, status: 'approved' } : l));
      setStats(prev => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        approved: prev.approved + 1
      }));
    } catch { /* approve failed */ } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingLeave) return;
    setProcessingId(rejectingLeave.id);
    try {
      await api.put(`/leave/${rejectingLeave.id}/reject`, { rejection_reason: rejectionReason || 'Rejected by VP' });
      setLeaves(prev => prev.map(l => l.id === rejectingLeave.id ? { ...l, status: 'rejected', rejection_reason: rejectionReason } : l));
      setStats(prev => ({
        ...prev,
        pending: Math.max(0, prev.pending - 1),
        rejected: prev.rejected + 1
      }));
      setShowRejectModal(false);
      setRejectingLeave(null);
      setRejectionReason('');
    } catch { /* reject failed */ } finally {
      setProcessingId(null);
    }
  };

  const filteredLeaves = leaves.filter(leave => {
    const matchesSearch =
      leave.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      leave.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || leave.status === statusFilter;
    const matchesType = typeFilter === 'all' || leave.leave_type === typeFilter;
    const matchesDept = departmentFilter === 'all' || leave.department_name === departmentFilter;
    return matchesSearch && matchesStatus && matchesType && matchesDept;
  });

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getLeaveTypeStyle = (type: string) => {
    const map: Record<string, { cls: string; label: string }> = {
      casual:    { cls: 'bg-blue-50 text-blue-700 border-blue-100',      label: 'Casual'    },
      sick:      { cls: 'bg-orange-50 text-orange-700 border-orange-100',label: 'Sick'      },
      unpaid:    { cls: 'bg-gray-50 text-gray-700 border-gray-200',      label: 'Unpaid'    },
      annual:    { cls: 'bg-violet-50 text-violet-700 border-violet-100',label: 'Annual'    },
      maternity: { cls: 'bg-pink-50 text-pink-700 border-pink-100',      label: 'Maternity' },
      paternity: { cls: 'bg-cyan-50 text-cyan-700 border-cyan-100',      label: 'Paternity' },
    };
    const s = map[type?.toLowerCase()] || { cls: 'bg-gray-50 text-gray-600 border-gray-200', label: type };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border capitalize ${s.cls}`}>
        {s.label}
      </span>
    );
  };

  const getStatusStyle = (status: string) => {
    const map: Record<string, { cls: string; dot: string; label: string }> = {
      pending:   { cls: 'bg-amber-50 text-amber-700 border-amber-200',     dot: 'bg-amber-400',   label: 'Pending'   },
      approved:  { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-400', label: 'Approved'  },
      rejected:  { cls: 'bg-red-50 text-red-700 border-red-200',           dot: 'bg-red-400',     label: 'Rejected'  },
      cancelled: { cls: 'bg-gray-50 text-gray-600 border-gray-200',        dot: 'bg-gray-400',    label: 'Cancelled' },
    };
    const s = map[status] || { cls: 'bg-gray-50 text-gray-600 border-gray-200', dot: 'bg-gray-400', label: status };
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${s.cls}`}>
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.dot}`} />
        {s.label}
      </span>
    );
  };

  const initials = (name: string) =>
    name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';

  // ─────────────────────────────────────────────────────────────
  return (
    <DashboardLayout role={role as any} title="Leave Management">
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
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight leading-tight">
                  Leave Management
                </h1>
                <p className="text-slate-400 text-xs sm:text-sm mt-1">
                  Review and manage all employee leave requests
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {stats.pending > 0 && (
                <div className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-lg">
                  <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse shrink-0" />
                  <span className="text-amber-300 text-xs font-semibold whitespace-nowrap">{stats.pending} Pending</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg">
                <FileText className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                <span className="text-white text-xs font-semibold whitespace-nowrap">{stats.total} Total</span>
              </div>
              <button
                onClick={fetchLeaves}
                disabled={isLoading}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/10 px-3 py-1.5 rounded-lg text-white text-xs font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Pending',  value: stats.pending,  icon: Clock,        bg: 'bg-amber-100',   icon_cls: 'text-amber-600',   val_cls: 'text-amber-700',   border: 'border-l-amber-400'   },
            { label: 'Approved', value: stats.approved, icon: CheckCircle2, bg: 'bg-emerald-100', icon_cls: 'text-emerald-600', val_cls: 'text-emerald-700', border: 'border-l-emerald-400' },
            { label: 'Rejected', value: stats.rejected, icon: XCircle,      bg: 'bg-red-100',     icon_cls: 'text-red-600',     val_cls: 'text-red-700',     border: 'border-l-red-400'     },
            { label: 'Total',    value: stats.total,    icon: Users,        bg: 'bg-indigo-100',  icon_cls: 'text-indigo-600',  val_cls: 'text-indigo-700',  border: 'border-l-indigo-400'  },
          ].map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className={`bg-white rounded-xl border border-gray-100 border-l-4 ${s.border} shadow-sm hover:shadow-md transition-all duration-200 p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide">{s.label}</p>
                    <p className={`text-2xl sm:text-3xl font-bold mt-1 ${s.val_cls}`}>{s.value}</p>
                  </div>
                  <div className={`p-2.5 sm:p-3 ${s.bg} rounded-xl shrink-0`}>
                    <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${s.icon_cls}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Filters ── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-5">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or employee ID..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-gray-50/50 hover:bg-white focus:bg-white transition-all"
              />
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <div className="relative flex-1 min-w-[120px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 hover:bg-white focus:bg-white transition-all cursor-pointer">
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              <div className="relative flex-1 min-w-[120px]">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 hover:bg-white focus:bg-white transition-all cursor-pointer">
                  <option value="all">All Types</option>
                  <option value="casual">Casual</option>
                  <option value="sick">Sick</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="annual">Annual</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              <div className="relative flex-1 min-w-[140px]">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 bg-gray-50/50 hover:bg-white focus:bg-white transition-all cursor-pointer">
                  <option value="all">All Departments</option>
                  {departments.map(dept => <option key={dept.id} value={dept.name}>{dept.name}</option>)}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* ── Leave Table ── */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 rounded-lg">
                <FileText className="w-4 h-4 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">Leave Requests</h3>
                <p className="text-xs text-gray-400">{filteredLeaves.length} of {leaves.length} requests</p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="relative">
                <div className="w-14 h-14 border-4 border-indigo-100 rounded-full" />
                <div className="w-14 h-14 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0 left-0" />
              </div>
              <p className="text-sm text-gray-500">Loading leave requests...</p>
            </div>
          ) : filteredLeaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <div className="p-4 bg-gray-100 rounded-2xl mb-4">
                <CalendarDays className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-base font-semibold text-gray-700">No Leave Requests Found</h3>
              <p className="text-sm text-gray-500 mt-1">
                {searchQuery || statusFilter !== 'all' || typeFilter !== 'all' || departmentFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'No leave requests have been submitted yet'}
              </p>
              {(searchQuery || statusFilter !== 'all' || typeFilter !== 'all' || departmentFilter !== 'all') && (
                <button onClick={() => { setSearchQuery(''); setStatusFilter('all'); setTypeFilter('all'); setDepartmentFilter('all'); }}
                  className="mt-3 text-xs text-indigo-600 hover:underline">
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[820px]">
                  <thead className="bg-gray-50/80">
                    <tr>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Employee</th>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Type</th>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Duration</th>
                      <th className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Days</th>
                      <th className="text-left text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Reason</th>
                      <th className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Status</th>
                      <th className="text-center text-[10px] font-semibold text-gray-500 uppercase tracking-wider py-3.5 px-5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredLeaves.map(leave => (
                      <tr key={leave.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm overflow-hidden">
                              {(leave as any).profile_photo ? (
                                <img src={getProfilePhotoUrl((leave as any).profile_photo)!} className="w-full h-full object-cover" />
                              ) : (
                                initials(leave.user_name)
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">{leave.user_name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-gray-400">{leave.employee_id}</span>
                                <span className="text-gray-300">·</span>
                                <span className="text-[10px] text-gray-400 truncate max-w-[110px]">{leave.department_name}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-5">{getLeaveTypeStyle(leave.leave_type)}</td>
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <div>
                              <p className="text-xs font-medium text-gray-800">{formatDate(leave.start_date)}</p>
                              <p className="text-[10px] text-gray-400">to {formatDate(leave.end_date)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-5 text-center">
                          <span className="inline-flex items-center justify-center w-8 h-8 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-lg">
                            {leave.days}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <p className="text-xs text-gray-600 max-w-[180px] truncate" title={leave.reason}>
                            {leave.reason || <span className="text-gray-300 italic">—</span>}
                          </p>
                        </td>
                        <td className="py-4 px-5 text-center">{getStatusStyle(leave.status)}</td>
                        <td className="py-4 px-5 text-center">
                          {leave.status === 'pending' ? (
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => handleApprove(leave.id)} disabled={processingId === leave.id}
                                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium transition-all border border-emerald-100 disabled:opacity-50">
                                {processingId === leave.id
                                  ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  : <Check className="w-3.5 h-3.5" />}
                                Approve
                              </button>
                              <button onClick={() => { setRejectingLeave(leave); setShowRejectModal(true); }}
                                disabled={processingId === leave.id}
                                className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-medium transition-all border border-red-100 disabled:opacity-50">
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-gray-400 italic">
                              {leave.status === 'approved' ? `By ${leave.approved_by || 'VP'}` : '—'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden p-3 space-y-3">
                {filteredLeaves.map(leave => (
                  <div key={leave.id} className="border border-gray-100 rounded-xl p-4 hover:shadow-sm transition-all">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 overflow-hidden">
                          {(leave as any).profile_photo ? (
                            <img src={getProfilePhotoUrl((leave as any).profile_photo)!} className="w-full h-full object-cover" />
                          ) : (
                            initials(leave.user_name)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{leave.user_name}</p>
                          <p className="text-[10px] text-gray-400">{leave.employee_id} · {leave.department_name}</p>
                        </div>
                      </div>
                      {getStatusStyle(leave.status)}
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-3 bg-gray-50 rounded-lg p-2.5">
                      <div className="text-center">
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Type</p>
                        {getLeaveTypeStyle(leave.leave_type)}
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-gray-400 uppercase mb-1">Days</p>
                        <p className="text-sm font-bold text-indigo-700">{leave.days}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] text-gray-400 uppercase mb-1">From</p>
                        <p className="text-[10px] font-medium text-gray-700">{formatDate(leave.start_date)}</p>
                      </div>
                    </div>
                    {leave.reason && (
                      <p className="text-[10px] text-gray-500 mb-3 line-clamp-2 italic">"{leave.reason}"</p>
                    )}
                    {leave.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => handleApprove(leave.id)} disabled={processingId === leave.id}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium border border-emerald-100 disabled:opacity-50">
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => { setRejectingLeave(leave); setShowRejectModal(true); }}
                          disabled={processingId === leave.id}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-medium border border-red-100 disabled:opacity-50">
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Footer ── */}
        {!isLoading && filteredLeaves.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500 bg-gradient-to-r from-gray-50 to-white rounded-xl px-4 py-3 border border-gray-100">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>Showing {filteredLeaves.length} of {leaves.length} requests</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-amber-400 rounded-full" />Pending: {stats.pending}</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-emerald-500 rounded-full" />Approved: {stats.approved}</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 bg-red-500 rounded-full" />Rejected: {stats.rejected}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Reject Modal ── */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => { setShowRejectModal(false); setRejectingLeave(null); setRejectionReason(''); }}
        title=""
        size="md"
      >
        {rejectingLeave && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="p-2.5 bg-red-100 rounded-xl shrink-0">
                <XCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Reject Leave Request</h3>
                <p className="text-xs text-gray-400 mt-0.5">This action will notify the employee</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                {(rejectingLeave as any).profile_photo ? (
                  <img src={getProfilePhotoUrl((rejectingLeave as any).profile_photo)!} className="w-full h-full object-cover" />
                ) : (
                  initials(rejectingLeave.user_name)
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">{rejectingLeave.user_name}</p>
                <div className="flex flex-wrap items-center gap-x-2 mt-0.5">
                  <span className="text-[10px] text-gray-500">{rejectingLeave.employee_id}</span>
                  <span className="text-gray-300">·</span>
                  <span className="text-[10px] text-gray-500">{rejectingLeave.department_name}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-indigo-50 rounded-lg p-3 text-center">
                <p className="text-[10px] text-indigo-500 uppercase font-medium mb-1">Type</p>
                <p className="text-xs font-bold text-indigo-700 capitalize">{rejectingLeave.leave_type}</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 text-center">
                <p className="text-[10px] text-amber-500 uppercase font-medium mb-1">Days</p>
                <p className="text-sm font-bold text-amber-700">{rejectingLeave.days}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 text-center">
                <p className="text-[10px] text-slate-500 uppercase font-medium mb-1">From</p>
                <p className="text-[10px] font-bold text-slate-700">{formatDate(rejectingLeave.start_date)}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Reason for rejection <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                placeholder="Provide a reason so the employee understands..."
                rows={3}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:border-red-300 resize-none transition-all"
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => { setShowRejectModal(false); setRejectingLeave(null); setRejectionReason(''); }}
                className="flex-1 py-2.5 px-4 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={processingId === rejectingLeave.id}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2"
              >
                {processingId === rejectingLeave.id
                  ? <><RefreshCw className="w-4 h-4 animate-spin" /> Rejecting...</>
                  : <><XCircle className="w-4 h-4" /> Reject Leave</>}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

