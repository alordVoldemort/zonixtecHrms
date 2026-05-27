import { useState, useEffect } from 'react';
import { Card, Button, Badge, Modal, EmptyState } from '../../components/ui';
import { 
  Calendar, 
  Clock, 
  Check, 
  X,
  User,
  FileText,
  RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';
import { leaveService } from '../../services';
import { getProfilePhotoUrl } from '../../services/profileService';
import type { LeaveRequest } from '../../types';

export const LeaveApprovals: React.FC = () => {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [error, setError] = useState('');

  const fetchLeaveRequests = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await leaveService.getPendingApprovals();
      if (response.success && response.data) {
        setRequests(response.data);
      } else {
        setError(response.message || 'Failed to load leave requests');
      }
    } catch (err) {
      setError('Failed to load leave requests');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const handleApprove = async (request: LeaveRequest) => {
    setIsProcessing(true);
    try {
      const response = await leaveService.approveLeave(request.id);
      if (response.success) {
        // Update local state
        setRequests(prev => 
          prev.map(r => r.id === request.id ? { ...r, status: 'approved' as const } : r)
        );
      } else {
        setError(response.message || 'Failed to approve leave');
      }
    } catch (err) {
      setError('Failed to approve leave');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !rejectReason.trim()) return;
    
    setIsProcessing(true);
    try {
      const response = await leaveService.rejectLeave(selectedRequest.id, rejectReason);
      if (response.success) {
        setRequests(prev => 
          prev.map(r => r.id === selectedRequest.id ? { ...r, status: 'rejected' as const } : r)
        );
        setIsModalOpen(false);
        setSelectedRequest(null);
        setRejectReason('');
      } else {
        setError(response.message || 'Failed to reject leave');
      }
    } catch (err) {
      setError('Failed to reject leave');
    } finally {
      setIsProcessing(false);
    }
  };

  const openRejectModal = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setIsModalOpen(true);
  };

  const getLeaveTypeBadge = (type: string) => {
    const variants: Record<string, 'success' | 'warning' | 'info' | 'danger'> = {
      casual: 'info',
      sick: 'warning',
      earned: 'success',
      unpaid: 'danger'
    };
    return <Badge variant={variants[type] || 'info'}>{type.toUpperCase()}</Badge>;
  };

  const filteredRequests = filter === 'pending' 
    ? requests.filter(r => r.status === 'pending')
    : requests;

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Leave Approvals</h1>
          <p className="text-gray-500 mt-1">Review and manage team leave requests</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={fetchLeaveRequests}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            variant={filter === 'pending' ? 'primary' : 'outline'}
            onClick={() => setFilter('pending')}
          >
            Pending ({requests.filter(r => r.status === 'pending').length})
          </Button>
          <Button 
            variant={filter === 'all' ? 'primary' : 'outline'}
            onClick={() => setFilter('all')}
          >
            All Requests
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Leave Requests */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="No Leave Requests"
          description={filter === 'pending' ? "No pending leave requests to review" : "No leave requests found"}
        />
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <Card key={request.id}>
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0 h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                      {(request as any).profile_photo ? (
                        <img src={getProfilePhotoUrl((request as any).profile_photo)!} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-6 h-6 text-blue-600" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-medium text-gray-900">
                          {request.employeeName || `Employee #${request.employeeId}`}
                        </h3>
                        {getLeaveTypeBadge(request.leaveType)}
                        {request.status !== 'pending' && (
                          <Badge variant={request.status === 'approved' ? 'success' : 'danger'}>
                            {request.status.toUpperCase()}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-6 mt-3">
                        <div className="flex items-center text-sm text-gray-600">
                          <Calendar className="w-4 h-4 mr-2" />
                          {format(new Date(request.fromDate), 'MMM d')} - {format(new Date(request.toDate), 'MMM d, yyyy')}
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="w-4 h-4 mr-2" />
                          {request.days || 1} day{(request.days || 1) > 1 ? 's' : ''}
                        </div>
                      </div>

                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-start">
                          <FileText className="w-4 h-4 text-gray-400 mr-2 mt-0.5" />
                          <p className="text-sm text-gray-600">{request.reason}</p>
                        </div>
                      </div>

                      <p className="text-xs text-gray-400 mt-2">
                        Applied on {format(new Date(request.createdAt), 'MMM d, yyyy at h:mm a')}
                      </p>
                    </div>
                  </div>

                  {request.status === 'pending' && (
                    <div className="flex space-x-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(request)}
                        disabled={isProcessing}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => openRejectModal(request)}
                        disabled={isProcessing}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedRequest(null);
          setRejectReason('');
        }}
        title="Reject Leave Request"
      >
        <div className="space-y-4">
          {selectedRequest && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Employee:</span> {selectedRequest.employeeName || `Employee #${selectedRequest.employeeId}`}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                <span className="font-medium">Leave Type:</span> {selectedRequest.leaveType}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                <span className="font-medium">Duration:</span> {format(new Date(selectedRequest.fromDate), 'MMM d')} - {format(new Date(selectedRequest.toDate), 'MMM d, yyyy')}
              </p>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for Rejection *
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={4}
              placeholder="Please provide a reason for rejecting this leave request..."
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleReject}
              disabled={!rejectReason.trim() || isProcessing}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default LeaveApprovals;
