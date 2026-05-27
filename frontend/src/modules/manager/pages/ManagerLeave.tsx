import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { leaveService } from '../../../services';
import { Calendar, Plus, Upload, RefreshCw, Clock, CheckCircle2, XCircle } from 'lucide-react';
import type { LeaveRequest, LeaveBalance, LeaveType, LeaveStatus } from '../../../types';

export const ManagerLeave: React.FC = () => {
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Form state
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
  const [document, setDocument] = useState<File | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError('');

    try {
      const [balanceRes, leavesRes] = await Promise.all([
        leaveService.getLeaveBalance(),
        leaveService.getMyLeaves(),
      ]);

      if (balanceRes.success && balanceRes.data) {
        setLeaveBalance(balanceRes.data);
      }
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

  const handleRefresh = () => {
    fetchData(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.leaveType) {
      setError('Please select a leave type');
      return;
    }
    if (!formData.fromDate || !formData.toDate) {
      setError('Please select both from and to dates');
      return;
    }
    if (formData.reason.trim().length < 10) {
      setError('Reason must be at least 10 characters long');
      return;
    }
    if (!formData.acknowledged) {
      setError('Please acknowledge the leave policy');
      return;
    }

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
        setSuccessMessage('Leave request submitted successfully!');
        setTimeout(() => setSuccessMessage(''), 5000);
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

  const resetForm = () => {
    setFormData({
      leaveType: '',
      fromDate: '',
      toDate: '',
      isHalfDay: false,
      halfDayType: '',
      reasonCategory: '',
      reason: '',
      acknowledged: false,
    });
    setDocument(null);
    setError('');
  };

  const handleCancelLeave = async (id: number) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;

    try {
      const response = await leaveService.cancelLeave(id);
      if (response.success) {
        setSuccessMessage('Leave request cancelled successfully!');
        setTimeout(() => setSuccessMessage(''), 5000);
        fetchData(true);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to cancel leave request');
      setTimeout(() => setError(''), 5000);
    }
  };

  const getStatusBadge = (status: LeaveStatus) => {
    const variants: Record<LeaveStatus, { variant: 'warning' | 'success' | 'danger' | 'default'; label: string }> = {
      pending: { variant: 'warning', label: 'Pending' },
      approved: { variant: 'success', label: 'Approved' },
      rejected: { variant: 'danger', label: 'Rejected' },
      cancelled: { variant: 'default', label: 'Cancelled' },
    };
    const config = variants[status];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const calculateLeaveDays = () => {
    if (!formData.fromDate || !formData.toDate) return 0;
    const from = new Date(formData.fromDate);
    const to = new Date(formData.toDate);
    let days = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (formData.isHalfDay) days = 0.5;
    return days;
  };

  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split('T')[0];

  // Loading state
  if (isLoading) {
    return (
      <DashboardLayout role="manager" title="">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-slate-500 animate-spin" />
            <p className="text-gray-500">Loading leave data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="manager" title="Leave Management">
      <div className="flex flex-col gap-6">
        {/* Success/Error Messages */}
        {successMessage && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}
        {error && !isModalOpen && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <XCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-slate-700 to-slate-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/5 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/5 blur-2xl"></div>
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
            <div className="flex-1 min-w-0 md:max-w-[70%] md:pr-6 flex flex-col justify-center">
              <h1 className="text-xl sm:text-2xl font-bold break-words">Leave Management</h1>
              <p className="mt-1 text-slate-300 text-sm sm:text-base break-words">Request and track your leaves with ease</p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-lg transition-colors disabled:opacity-50 w-auto justify-center"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Leave Balance Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-indigo-50 group-hover:bg-indigo-100 transition-colors"></div>
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-600 mb-2">Casual Leave</p>
                <p className="text-4xl font-bold text-slate-800 mb-2">{leaveBalance?.balance?.casual?.available ?? 0}</p>
                <div className="space-y-1">
                  <p className="text-xs text-gray-600">Used: {leaveBalance?.balance?.casual?.used ?? 0} / {leaveBalance?.balance?.casual?.total ?? 0}</p>
                  <p className="text-xs text-indigo-700 font-medium">1 per Month • No carry forward</p>
                  {(leaveBalance?.balance?.casual?.pending ?? 0) > 0 && (
                    <p className="text-xs text-amber-700 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Pending: {leaveBalance?.balance?.casual?.pending}
                    </p>
                  )}
                </div>
              </div>
              <div className="p-3 bg-indigo-100 rounded-lg group-hover:bg-indigo-200 transition-colors flex-shrink-0">
                <Calendar className="w-6 h-6 text-indigo-700" />
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-200 p-6 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-teal-50 group-hover:bg-teal-100 transition-colors"></div>
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-600 mb-2">Sick Leave</p>
                <p className="text-4xl font-bold text-slate-800 mb-2">{leaveBalance?.balance?.sick?.available ?? 0}</p>
                <div className="space-y-1">
                  <p className="text-xs text-gray-600">Used: {leaveBalance?.balance?.sick?.used ?? 0} / {leaveBalance?.balance?.sick?.total ?? 0}</p>
                  <p className="text-xs text-teal-700 font-medium">12 per year • Fixed allocation</p>
                  {(leaveBalance?.balance?.sick?.pending ?? 0) > 0 && (
                    <p className="text-xs text-amber-700 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Pending: {leaveBalance?.balance?.sick?.pending}
                    </p>
                  )}
                </div>
              </div>
              <div className="p-3 bg-teal-100 rounded-lg group-hover:bg-teal-200 transition-colors flex-shrink-0">
                <Calendar className="w-6 h-6 text-teal-700" />
              </div>
            </div>
          </div>
        </div>

        {/* Apply Leave Button */}
        <div className="flex justify-end">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Apply Leave
          </button>
        </div>

        {/* Leave History */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">My Leave Requests</h2>
          {myLeaves.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Leave Type</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Date Range</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Days</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Remarks</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {myLeaves.map((leave) => (
                    <tr key={leave.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">
                        {leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1)} Leave
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700">
                        {new Date(leave.fromDate).toLocaleDateString('en-IN')}
                        {leave.fromDate !== leave.toDate && (
                          <> - {new Date(leave.toDate).toLocaleDateString('en-IN')}</>
                        )}
                        {leave.isHalfDay && <span className="text-gray-500 ml-2">(Half Day)</span>}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700">
                        {leave.isHalfDay ? '0.5' : Math.ceil((new Date(leave.toDate).getTime() - new Date(leave.fromDate).getTime()) / (1000 * 60 * 60 * 24)) + 1}
                      </td>
                      <td className="py-3 px-4">{getStatusBadge(leave.status)}</td>
                      <td className="py-3 px-4 text-sm text-gray-500">
                        {leave.rejectionReason || '-'}
                      </td>
                      <td className="py-3 px-4">
                        {leave.status === 'pending' && (
                          <button
                            onClick={() => handleCancelLeave(leave.id)}
                            className="px-3 py-1 text-sm text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors font-medium"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No leave requests found</p>
            </div>
          )}
        </div>
      </div>

      {/* Apply Leave Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Apply Leave</h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Leave Type</label>
                <select
                  value={formData.leaveType}
                  onChange={(e) => setFormData({ ...formData, leaveType: e.target.value as LeaveType })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                  required
                >
                  <option value="">Select leave type</option>
                  <option value="casual">Casual Leave (CL) - 1 per Month, no carry forward</option>
                  <option value="sick">Sick Leave (SL) - 12 per year</option>
                  <option value="unpaid">Leave Without Pay (LWP)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
                  <input
                    type="date"
                    value={formData.fromDate}
                    onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                    min={formData.leaveType === 'sick' ? undefined : minDateStr}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
                  <input
                    type="date"
                    value={formData.toDate}
                    onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                    min={formData.leaveType === 'sick' ? undefined : (formData.fromDate || minDateStr)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isHalfDay}
                    onChange={(e) => setFormData({ ...formData, isHalfDay: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm font-medium text-gray-700">Apply Half Day</span>
                </label>

                {formData.isHalfDay && (
                  <select
                    value={formData.halfDayType}
                    onChange={(e) => setFormData({ ...formData, halfDayType: e.target.value as 'first_half' | 'second_half' })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                  >
                    <option value="">Select half</option>
                    <option value="first_half">First Half</option>
                    <option value="second_half">Second Half</option>
                  </select>
                )}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm">
                <span className="text-gray-700">Total Leave Days: </span>
                <strong className="text-slate-800">{calculateLeaveDays()}</strong>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reason Category</label>
                <select
                  value={formData.reasonCategory}
                  onChange={(e) => setFormData({ ...formData, reasonCategory: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                  required
                >
                  <option value="">Select reason</option>
                  <option value="personal">Personal</option>
                  <option value="medical">Medical</option>
                  <option value="family">Family</option>
                  <option value="travel">Travel</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Leave</label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                  rows={3}
                  required
                  minLength={10}
                  maxLength={500}
                  placeholder="Please provide a detailed reason (minimum 10 characters)"
                />
                <p className="text-xs text-gray-500 mt-1">{formData.reason.length}/500 characters (min: 10)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Supporting Document (Optional)</label>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                    <Upload className="w-4 h-4" />
                    <span className="text-sm">Upload File</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setDocument(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  {document && <span className="text-sm text-gray-600">{document.name}</span>}
                </div>
                <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG (max 5MB)</p>
              </div>

              <label className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.acknowledged}
                  onChange={(e) => setFormData({ ...formData, acknowledged: e.target.checked })}
                  className="w-4 h-4 mt-0.5 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">
                  I acknowledge that I have read the leave policy and declare all information above is correct.
                </span>
              </label>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !formData.acknowledged}
                  className="flex-1 px-4 py-2.5 bg-slate-700 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium shadow-sm"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ManagerLeave;