import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Button, Badge, Modal, Input, Select } from '../../components/ui';
import { leaveService } from '../../services';
import { Plus } from 'lucide-react';
import type { LeaveRequest, LeaveBalance, LeaveType, LeaveStatus } from '../../types';

const TeamLeadLeavePage = () => {
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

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

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [balanceRes, leavesRes] = await Promise.all([
        leaveService.getLeaveBalance(),
        leaveService.getMyLeaves(),
      ]);

      if (balanceRes.success && balanceRes.data) {
        setLeaveBalance(balanceRes.data);
      }

      if (leavesRes.success && leavesRes.data) {
        setMyLeaves(Array.isArray(leavesRes.data) ? leavesRes.data : []);
      }
    } catch (error) {
      setError('Failed to load leave data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.leaveType || !formData.fromDate || !formData.toDate) {
      setError('Please fill all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await leaveService.applyLeave({
        ...formData,
        leaveType: formData.leaveType as LeaveType,
      });

      if (response.success) {
        setIsModalOpen(false);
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
        fetchData();
      } else {
        setError(response.message || 'Failed to request leave');
      }
    } catch (err) {
      setError('Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: LeaveStatus) => {
    const variants: Record<LeaveStatus, 'success' | 'warning' | 'info' | 'danger'> = {
      pending: 'warning',
      approved: 'success',
      rejected: 'danger',
      cancelled: 'info',
    };
    const labels: Record<LeaveStatus, string> = {
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
    };
    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  return (
    <DashboardLayout role="team_lead" title="My Leave">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-600 via-purple-700 to-pink-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">My Leave</h1>
            <p className="mt-1 text-purple-100">Manage your leave requests and approvals</p>
          </div>
        </div>

        {/* Leave Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative">
              <p className="text-sm text-gray-500">Casual Leave</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{leaveBalance?.balance?.casual?.available ?? 0}</p>
              <p className="text-xs text-gray-500 mt-1">Per month, carries forward</p>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative">
              <p className="text-sm text-gray-500">Sick Leave</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{leaveBalance?.balance?.sick?.available ?? 0}</p>
              <p className="text-xs text-gray-500 mt-1">12 per year (fixed)</p>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-orange-50 group-hover:bg-orange-100 transition-colors"></div>
            <div className="relative">
              <p className="text-sm text-gray-500">Total Available</p>
              <p className="text-3xl font-bold text-orange-600 mt-2">
                {(Number(leaveBalance?.balance?.casual?.available) || 0) + (Number(leaveBalance?.balance?.sick?.available) || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Request Leave Button and Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Your Leave Requests</h2>
              <p className="text-sm text-gray-500 mt-1">History of all your leave requests</p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
            >
              <Plus className="w-4 h-4" />
              Request Leave
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Leave Type</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">From Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">To Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Days</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Reason</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {myLeaves.map((leave) => {
                  const daysCount = Math.ceil((new Date(leave.toDate).getTime() - new Date(leave.fromDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
                  return (
                    <tr key={leave.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{leave.leaveType}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{new Date(leave.fromDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{new Date(leave.toDate).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{daysCount}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{leave.reason}</td>
                      <td className="px-6 py-4">{getStatusBadge(leave.status)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Request Leave Modal */}
      {isModalOpen && (
        <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}>
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Request Leave</h2>
            
            <div className="space-y-4">
              <Select
                label="Leave Type"
                value={formData.leaveType}
                onChange={(e) => setFormData({ ...formData, leaveType: e.target.value as LeaveType })}
                options={[
                  { value: 'casual', label: 'Casual Leave' },
                  { value: 'sick', label: 'Sick Leave' },
                  { value: 'earned', label: 'Earned Leave' },
                ]}
              />

              <Input
                label="From Date"
                type="date"
                value={formData.fromDate}
                onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
              />

              <Input
                label="To Date"
                type="date"
                value={formData.toDate}
                onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
              />

              <Input
                label="Reason"
                type="text"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Enter reason for leave"
              />

              <div className="flex gap-3">
                <Button
                  onClick={() => setIsModalOpen(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
};

export default TeamLeadLeavePage;
