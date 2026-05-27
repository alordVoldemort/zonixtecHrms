import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { getProfilePhotoUrl } from '../services/profileService';
import api from '../../../services/api';
import { 
  Calendar, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  RefreshCw,
  Users,
  Eye,
  X,
  CheckCheck,
  Ban
} from 'lucide-react';

interface LeaveRequest {
  id: number;
  user_id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  department_name: string;
  designation: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  applied_at: string;
  approved_by?: string;
  rejection_reason?: string;
  profile_photo?: string;
}

interface LeaveStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export const HRLeaveManagement: React.FC = () => {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [stats, setStats] = useState<LeaveStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('all');

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const fetchLeaveRequests = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await api.get('/leave/all');
      const allLeaves: LeaveRequest[] = res.data?.data?.data || res.data?.data || res.data || [];

      setLeaveRequests(allLeaves);

      setStats({
        total: allLeaves.length,
        pending: allLeaves.filter((l) => l.status === 'pending').length,
        approved: allLeaves.filter((l) => l.status === 'approved').length,
        rejected: allLeaves.filter((l) => l.status === 'rejected').length
      });

    } catch (err) {
      setError('Failed to load leave requests');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = async () => {
    if (!selectedLeave) return;
    
    setIsSubmitting(true);
    try {
      if (actionType === 'approve') {
        await api.put(`/leave/${selectedLeave.id}/approve`);
        setSuccess('Leave request approved successfully');
      } else {
        await api.put(`/leave/${selectedLeave.id}/reject`, { reason: rejectionReason });
        setSuccess('Leave request rejected');
      }
      setShowActionModal(false);
      setRejectionReason('');
      setSelectedLeave(null);
      fetchLeaveRequests();
    } catch (err) {
      setError(`Failed to ${actionType} leave request`);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSuccess(null), 3000);
    }
  };

  const openActionModal = (leave: LeaveRequest, action: 'approve' | 'reject') => {
    setSelectedLeave(leave);
    setActionType(action);
    setShowActionModal(true);
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'warning' | 'success' | 'danger', label: string }> = {
      pending: { variant: 'warning', label: 'Pending' },
      approved: { variant: 'success', label: 'Approved' },
      rejected: { variant: 'danger', label: 'Rejected' }
    };
    const { variant, label } = config[status] || { variant: 'warning', label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const filteredRequests = leaveRequests.filter(request => {
    const matchesSearch = 
      `${request.first_name} ${request.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || request.status === statusFilter;
    const matchesType = leaveTypeFilter === 'all' || request.leave_type === leaveTypeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  if (isLoading) {
    return (
      <DashboardLayout role="hr_admin" title="Leave Management">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading leave requests...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="Leave Management">
      <div className="flex flex-col gap-4 sm:gap-5 lg:gap-6">
        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {success}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <XCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Page Header */}
        <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-4 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">Leave Management</h1>
                <p className="mt-1 text-sm sm:text-base text-emerald-100">Review and manage employee leave requests</p>
              </div>
              {(stats?.pending || 0) > 0 && (
                <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2">
                  <div className="w-3 h-3 rounded-full bg-amber-400 animate-pulse"></div>
                  <span className="text-sm font-medium">{stats?.pending} Pending Requests</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">Total Requests</p>
                <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{stats?.total || 0}</p>
                <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-blue-600">
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>All time</span>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-amber-50 group-hover:bg-amber-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">Pending</p>
                <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{stats?.pending || 0}</p>
                <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-amber-600">
                  <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Need review</span>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-amber-50 rounded-xl group-hover:bg-amber-100 transition-colors">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">Approved</p>
                <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{stats?.approved || 0}</p>
                <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-green-600">
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Granted</span>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-green-50 rounded-xl group-hover:bg-green-100 transition-colors">
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500">Rejected</p>
                <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{stats?.rejected || 0}</p>
                <div className="mt-1.5 sm:mt-2 flex items-center gap-1 text-xs sm:text-sm text-red-600">
                  <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Declined</span>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-red-50 rounded-xl group-hover:bg-red-100 transition-colors">
                <XCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
            <div className="w-full sm:flex-1 sm:min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by employee name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={leaveTypeFilter}
              onChange={(e) => setLeaveTypeFilter(e.target.value)}
              className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="all">All Types</option>
              <option value="casual">Casual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
        </div>

        {/* Leave Requests Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {filteredRequests.length === 0 ? (
            <div className="p-12 text-center">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Leave Requests</h3>
              <p className="text-gray-500">No leave requests found matching your criteria</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                    <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Leave Type</th>
                    <th className="hidden sm:table-cell px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                    <th className="hidden sm:table-cell px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Days</th>
                    <th className="px-3 sm:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-3 sm:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredRequests.map((request) => (
                    <tr key={request.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold overflow-hidden flex-shrink-0">
                            {request.profile_photo ? (
                              <img src={getProfilePhotoUrl(request.profile_photo)!} className="w-full h-full object-cover" />
                            ) : (
                              <>{request.first_name?.[0]}{request.last_name?.[0]}</>
                            )}
                          </div>
                          <div className="ml-3 min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{request.first_name} {request.last_name}</p>
                            <p className="text-[10px] sm:text-xs text-gray-500 truncate">{request.employee_id} • {request.department_name}</p>
                            <p className="text-[10px] text-gray-500 sm:hidden mt-0.5 capitalize">{request.leave_type?.replace('_', ' ')} • {request.days || 1}d</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap">
                        <p className="text-sm text-gray-900 capitalize">{request.leave_type?.replace('_', ' ') || 'Leave'}</p>
                      </td>
                      <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap text-center">
                        <p className="text-sm text-gray-900">{formatDate(request.start_date)}</p>
                        {request.start_date !== request.end_date && (
                          <p className="text-xs text-gray-500">to {formatDate(request.end_date)}</p>
                        )}
                      </td>
                      <td className="hidden sm:table-cell px-6 py-4 whitespace-nowrap text-center">
                        <span className="text-sm font-semibold text-gray-900">{request.days || 1}</span>
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-center">
                        {getStatusBadge(request.status)}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => { setSelectedLeave(request); setShowDetailModal(true); }}
                            className="p-2 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {request.status === 'pending' && (
                            <>
                              <button
                                onClick={() => openActionModal(request, 'approve')}
                                className="p-2 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                title="Approve"
                              >
                                <CheckCheck className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => openActionModal(request, 'reject')}
                                className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Reject"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Detail Modal */}
        {showDetailModal && selectedLeave && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}></div>
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">Leave Request Details</h2>
                <button onClick={() => setShowDetailModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                    {selectedLeave.profile_photo ? (
                      <img src={getProfilePhotoUrl(selectedLeave.profile_photo)!} className="w-full h-full object-cover" />
                    ) : (
                      <>{selectedLeave.first_name?.[0]}{selectedLeave.last_name?.[0]}</>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{selectedLeave.first_name} {selectedLeave.last_name}</p>
                    <p className="text-sm text-gray-500">{selectedLeave.employee_id} • {selectedLeave.department_name}</p>
                  </div>
                  <div className="ml-auto">{getStatusBadge(selectedLeave.status)}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Leave Type</p>
                    <p className="font-medium text-gray-900 capitalize">{selectedLeave.leave_type?.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Duration</p>
                    <p className="font-medium text-gray-900">{selectedLeave.days || 1} day(s)</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">From</p>
                    <p className="font-medium text-gray-900">{formatDate(selectedLeave.start_date)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">To</p>
                    <p className="font-medium text-gray-900">{formatDate(selectedLeave.end_date)}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-1">Reason</p>
                  <p className="text-gray-900">{selectedLeave.reason || 'No reason provided'}</p>
                </div>

                {selectedLeave.status === 'pending' && (
                  <div className="flex gap-3 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => { setShowDetailModal(false); openActionModal(selectedLeave, 'reject'); }}
                      className="flex-1 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors font-medium"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => { setShowDetailModal(false); openActionModal(selectedLeave, 'approve'); }}
                      className="flex-1 px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-colors font-medium"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Modal */}
        {showActionModal && selectedLeave && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowActionModal(false)}></div>
            <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md mx-4">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  {actionType === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'}
                </h2>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-gray-600">
                  {actionType === 'approve' 
                    ? `Are you sure you want to approve ${selectedLeave.first_name}'s leave request for ${selectedLeave.days || 1} day(s)?`
                    : `Please provide a reason for rejecting ${selectedLeave.first_name}'s leave request.`
                  }
                </p>

                {actionType === 'reject' && (
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter rejection reason..."
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowActionModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAction}
                    disabled={isSubmitting || (actionType === 'reject' && !rejectionReason.trim())}
                    className={`flex-1 px-4 py-2 rounded-lg transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-50 ${
                      actionType === 'approve' 
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                        : 'bg-red-600 text-white hover:bg-red-700'
                    }`}
                  >
                    {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
                    {actionType === 'approve' ? 'Approve' : 'Reject'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default HRLeaveManagement;
