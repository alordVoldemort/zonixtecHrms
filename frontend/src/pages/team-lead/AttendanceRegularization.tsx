import { useState, useEffect } from 'react';
import { Card, Button, Badge, Modal, EmptyState } from '../../components/ui';
import { 
  Clock,
  CheckCircle,
  XCircle,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';
import { getProfilePhotoUrl } from '../../services/profileService';

interface RegularizationRequest {
  id: number;
  employee: {
    id: number;
    first_name: string;
    last_name: string;
    employee_id: string;
  };
  date: string;
  request_type: 'punch_in' | 'punch_out' | 'both';
  original_punch_in: string | null;
  original_punch_out: string | null;
  requested_punch_in: string | null;
  requested_punch_out: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export const AttendanceRegularization: React.FC = () => {
  const [requests, setRequests] = useState<RegularizationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RegularizationRequest | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  useEffect(() => {
    // Simulated data
    const mockRequests: RegularizationRequest[] = [
      {
        id: 1,
        employee: { id: 2, first_name: 'Rahul', last_name: 'Kumar', employee_id: 'EMP002' },
        date: '2025-01-10',
        request_type: 'punch_in',
        original_punch_in: null,
        original_punch_out: '18:30:00',
        requested_punch_in: '09:30:00',
        requested_punch_out: null,
        reason: 'Forgot to punch in due to urgent meeting in the morning',
        status: 'pending',
        created_at: '2025-01-11T09:00:00'
      },
      {
        id: 2,
        employee: { id: 3, first_name: 'Priya', last_name: 'Sharma', employee_id: 'EMP003' },
        date: '2025-01-09',
        request_type: 'both',
        original_punch_in: '09:00:00',
        original_punch_out: null,
        requested_punch_in: '09:00:00',
        requested_punch_out: '19:00:00',
        reason: 'System was down when I tried to punch out',
        status: 'pending',
        created_at: '2025-01-10T08:30:00'
      },
      {
        id: 3,
        employee: { id: 4, first_name: 'Amit', last_name: 'Patel', employee_id: 'EMP004' },
        date: '2025-01-08',
        request_type: 'punch_out',
        original_punch_in: '09:15:00',
        original_punch_out: null,
        requested_punch_in: null,
        requested_punch_out: '18:45:00',
        reason: 'Had to rush for a family emergency, forgot to punch out',
        status: 'approved',
        created_at: '2025-01-09T10:00:00'
      },
      {
        id: 4,
        employee: { id: 5, first_name: 'Sneha', last_name: 'Reddy', employee_id: 'EMP005' },
        date: '2025-01-07',
        request_type: 'punch_in',
        original_punch_in: '11:30:00',
        original_punch_out: '19:00:00',
        requested_punch_in: '09:00:00',
        requested_punch_out: null,
        reason: 'Biometric was not working, reported to HR',
        status: 'rejected',
        created_at: '2025-01-08T09:00:00'
      },
    ];

    setRequests(mockRequests);
    setIsLoading(false);
  }, []);

  const handleApprove = (request: RegularizationRequest) => {
    setRequests(requests.map(r => 
      r.id === request.id ? { ...r, status: 'approved' as const } : r
    ));
    setSelectedRequest(null);
  };

  const handleReject = () => {
    if (!selectedRequest) return;
    
    setRequests(requests.map(r => 
      r.id === selectedRequest.id ? { ...r, status: 'rejected' as const } : r
    ));
    setIsRejectModalOpen(false);
    setSelectedRequest(null);
    setRejectReason('');
  };

  const openRejectModal = (request: RegularizationRequest) => {
    setSelectedRequest(request);
    setIsRejectModalOpen(true);
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getRequestTypeBadge = (type: string) => {
    const labels: Record<string, string> = {
      punch_in: 'Punch In',
      punch_out: 'Punch Out',
      both: 'Both'
    };
    return <Badge variant="info">{labels[type]}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'warning' | 'success' | 'danger'> = {
      pending: 'warning',
      approved: 'success',
      rejected: 'danger'
    };
    return <Badge variant={variants[status]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  const filteredRequests = filter === 'all' 
    ? requests 
    : requests.filter(r => r.status === filter);

  const stats = {
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Attendance Regularization</h1>
        <p className="text-gray-500 mt-1">Review and process attendance regularization requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'All Requests', value: requests.length, filter: 'all' as const, icon: Clock, color: 'blue' },
          { label: 'Pending', value: stats.pending, filter: 'pending' as const, icon: AlertTriangle, color: 'yellow' },
          { label: 'Approved', value: stats.approved, filter: 'approved' as const, icon: CheckCircle, color: 'green' },
          { label: 'Rejected', value: stats.rejected, filter: 'rejected' as const, icon: XCircle, color: 'red' },
        ].map((stat) => (
          <button
            key={stat.label}
            onClick={() => setFilter(stat.filter)}
            className={`p-4 rounded-lg border-2 transition-colors ${
              filter === stat.filter 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <stat.icon className={`w-6 h-6 text-${stat.color}-500 mb-2`} />
            <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
          </button>
        ))}
      </div>

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<Clock className="w-12 h-12" />}
          title="No Regularization Requests"
          description={`No ${filter === 'all' ? '' : filter} regularization requests found`}
        />
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <Card key={request.id}>
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium overflow-hidden">
                        {(request.employee as any).profile_photo ? (
                          <img src={getProfilePhotoUrl((request.employee as any).profile_photo)!} className="w-full h-full object-cover" />
                        ) : (
                          <>{request.employee.first_name[0]}{request.employee.last_name[0]}</>
                        )}
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">
                          {request.employee.first_name} {request.employee.last_name}
                        </h3>
                        <p className="text-sm text-gray-500">{request.employee.employee_id}</p>
                      </div>
                      {getRequestTypeBadge(request.request_type)}
                      {getStatusBadge(request.status)}
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-medium mb-1">Date</p>
                        <p className="text-sm text-gray-900 flex items-center">
                          <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                          {format(new Date(request.date), 'MMMM d, yyyy')}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 uppercase font-medium mb-1">Requested On</p>
                        <p className="text-sm text-gray-900">
                          {format(new Date(request.created_at), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                      {(request.request_type === 'punch_in' || request.request_type === 'both') && (
                        <>
                          <div>
                            <p className="text-xs text-gray-500 uppercase font-medium mb-1">Original Punch In</p>
                            <p className="text-sm text-gray-900">{formatTime(request.original_punch_in)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 uppercase font-medium mb-1">Requested Punch In</p>
                            <p className="text-sm text-green-600 font-medium">{formatTime(request.requested_punch_in)}</p>
                          </div>
                        </>
                      )}
                      {(request.request_type === 'punch_out' || request.request_type === 'both') && (
                        <>
                          <div>
                            <p className="text-xs text-gray-500 uppercase font-medium mb-1">Original Punch Out</p>
                            <p className="text-sm text-gray-900">{formatTime(request.original_punch_out)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 uppercase font-medium mb-1">Requested Punch Out</p>
                            <p className="text-sm text-green-600 font-medium">{formatTime(request.requested_punch_out)}</p>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-4">
                      <p className="text-xs text-gray-500 uppercase font-medium mb-1">Reason</p>
                      <p className="text-sm text-gray-700">{request.reason}</p>
                    </div>
                  </div>

                  {request.status === 'pending' && (
                    <div className="flex items-center space-x-2 ml-4">
                      <Button 
                        variant="primary" 
                        size="sm"
                        onClick={() => handleApprove(request)}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button 
                        variant="danger" 
                        size="sm"
                        onClick={() => openRejectModal(request)}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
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
        isOpen={isRejectModalOpen}
        onClose={() => {
          setIsRejectModalOpen(false);
          setSelectedRequest(null);
          setRejectReason('');
        }}
        title="Reject Regularization Request"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 rounded-lg">
            <p className="text-sm text-red-800">
              You are about to reject the regularization request from{' '}
              <strong>{selectedRequest?.employee.first_name} {selectedRequest?.employee.last_name}</strong>
              {' '}for {selectedRequest?.date ? format(new Date(selectedRequest.date), 'MMMM d, yyyy') : ''}.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              rows={3}
              placeholder="Please provide a reason for rejection..."
              required
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsRejectModalOpen(false);
                setSelectedRequest(null);
                setRejectReason('');
              }}
            >
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleReject}
              disabled={!rejectReason.trim()}
            >
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AttendanceRegularization;
