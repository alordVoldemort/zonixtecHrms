import { useState, useEffect, type ChangeEvent } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Card, Button, Badge, Modal, Select, EmptyState } from '../../../components/ui';
import { 
  Calendar,
  CheckCircle,
  XCircle,
  Search,
  Clock,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';

interface LeaveRequest {
  id: number;
  employee: {
    id: number;
    first_name: string;
    last_name: string;
    employee_id: string;
    team: string;
    team_lead: string;
  };
  leave_type: 'casual' | 'sick' | 'earned' | 'unpaid' | 'maternity' | 'paternity';
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  team_lead_approval: 'pending' | 'approved' | 'rejected';
  applied_on: string;
}

interface Team {
  id: number;
  name: string;
}

export const DepartmentLeaves: React.FC = () => {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const mockTeams: Team[] = [
      { id: 1, name: 'Frontend Team' },
      { id: 2, name: 'Backend Team' },
      { id: 3, name: 'QA Team' },
      { id: 4, name: 'DevOps Team' },
    ];

    const mockRequests: LeaveRequest[] = [
      {
        id: 1,
        employee: { id: 2, first_name: 'Rahul', last_name: 'Kumar', employee_id: 'EMP002', team: 'Frontend Team', team_lead: 'Arun Mehta' },
        leave_type: 'casual',
        start_date: '2025-01-20',
        end_date: '2025-01-21',
        days: 2,
        reason: 'Personal work at home town',
        status: 'pending',
        team_lead_approval: 'approved',
        applied_on: '2025-01-15'
      },
      {
        id: 2,
        employee: { id: 3, first_name: 'Priya', last_name: 'Sharma', employee_id: 'EMP003', team: 'Backend Team', team_lead: 'Vikram Singh' },
        leave_type: 'sick',
        start_date: '2025-01-18',
        end_date: '2025-01-19',
        days: 2,
        reason: 'Fever and cold',
        status: 'pending',
        team_lead_approval: 'approved',
        applied_on: '2025-01-17'
      },
      {
        id: 3,
        employee: { id: 4, first_name: 'Amit', last_name: 'Patel', employee_id: 'EMP004', team: 'QA Team', team_lead: 'Sneha Reddy' },
        leave_type: 'earned',
        start_date: '2025-02-01',
        end_date: '2025-02-05',
        days: 5,
        reason: 'Family vacation',
        status: 'approved',
        team_lead_approval: 'approved',
        applied_on: '2025-01-10'
      },
      {
        id: 4,
        employee: { id: 5, first_name: 'Sneha', last_name: 'Reddy', employee_id: 'EMP005', team: 'DevOps Team', team_lead: 'Neha Gupta' },
        leave_type: 'casual',
        start_date: '2025-01-22',
        end_date: '2025-01-22',
        days: 1,
        reason: 'Doctor appointment',
        status: 'pending',
        team_lead_approval: 'pending',
        applied_on: '2025-01-16'
      },
    ];

    setTeams(mockTeams);
    setRequests(mockRequests);
    setIsLoading(false);
  }, []);

  const handleApprove = (request: LeaveRequest) => {
    setRequests(requests.map(r => 
      r.id === request.id ? { ...r, status: 'approved' as const } : r
    ));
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

  const openRejectModal = (request: LeaveRequest) => {
    setSelectedRequest(request);
    setIsRejectModalOpen(true);
  };

  const getLeaveTypeBadge = (type: string) => {
    const variants: Record<string, 'success' | 'warning' | 'info' | 'danger'> = {
      casual: 'info',
      sick: 'warning',
      earned: 'success',
      unpaid: 'danger',
      maternity: 'success',
      paternity: 'success'
    };
    return <Badge variant={variants[type]}>{type.charAt(0).toUpperCase() + type.slice(1)}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'warning' | 'success' | 'danger'> = {
      pending: 'warning',
      approved: 'success',
      rejected: 'danger'
    };
    return <Badge variant={variants[status]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>;
  };

  const getTeamLeadApprovalBadge = (status: string) => {
    if (status === 'approved') return <span className="text-xs text-green-600">✓ TL Approved</span>;
    if (status === 'pending') return <span className="text-xs text-yellow-600">⏳ TL Pending</span>;
    return <span className="text-xs text-red-600">✗ TL Rejected</span>;
  };

  const filteredRequests = requests.filter(request => {
    const matchesSearch = 
      `${request.employee.first_name} ${request.employee.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.employee.employee_id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTeam = selectedTeam === 'all' || request.employee.team === selectedTeam;
    const matchesStatus = filter === 'all' || request.status === filter;
    
    return matchesSearch && matchesTeam && matchesStatus;
  });

  const stats = {
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    rejected: requests.filter(r => r.status === 'rejected').length
  };

  if (isLoading) {
    return <DashboardLayout role="manager" title="Leave Approvals">
      <div className="flex items-center justify-center h-64">Loading...</div>
    </DashboardLayout>;
  }

  return (
    <DashboardLayout role="manager" title="Leave Approvals">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Leave Approvals</h1>
            <p className="mt-1 text-emerald-100">Review and manage leave requests from your team members</p>
          </div>
        </div>

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Department Leave Management</h1>
        <p className="text-gray-500 mt-1">Review and approve leave requests from all teams</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Pending', value: stats.pending, filter: 'pending' as const, icon: Clock, color: 'yellow' },
          { label: 'Approved', value: stats.approved, filter: 'approved' as const, icon: CheckCircle, color: 'green' },
          { label: 'Rejected', value: stats.rejected, filter: 'rejected' as const, icon: XCircle, color: 'red' },
        ].map((stat) => {
          const IconComponent = stat.icon;
          const colorClasses: Record<string, { bg: string; icon: string; border: string; hover: string }> = {
            yellow: { bg: 'bg-yellow-50', icon: 'text-yellow-500', border: 'border-yellow-200', hover: 'hover:shadow-md' },
            green: { bg: 'bg-green-50', icon: 'text-green-500', border: 'border-green-200', hover: 'hover:shadow-md' },
            red: { bg: 'bg-red-50', icon: 'text-red-500', border: 'border-red-200', hover: 'hover:shadow-md' },
          };
          const colors = colorClasses[stat.color];
          return (
            <button
              key={stat.label}
              onClick={() => setFilter(stat.filter)}
              className={`group relative overflow-hidden rounded-xl border-2 p-5 transition-all duration-300 ${colors.bg} ${colors.border} ${colors.hover} ${
                filter === stat.filter ? 'ring-2 ring-offset-2 ring-' + stat.color + '-500' : ''
              }`}
            >
              <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full opacity-10 blur-2xl" style={{backgroundColor: stat.color === 'yellow' ? '#EAB308' : stat.color === 'green' ? '#22C55E' : '#EF4444'}}></div>
              <div className="relative flex items-center justify-between">
                <div className="text-left">
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-sm text-gray-600 font-medium mt-1">{stat.label}</p>
                </div>
                <IconComponent className={`h-10 w-10 ${colors.icon} opacity-20`} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <Card>
        <div className="p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Filter Requests</h2>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or employee ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>
            <Select
              value={selectedTeam}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setSelectedTeam(e.target.value)}
              options={[
                { value: 'all', label: 'All Teams' },
                ...teams.map(t => ({ value: t.name, label: t.name }))
              ]}
              className="w-48"
            />
            <Button 
              variant={filter === 'all' ? 'primary' : 'outline'}
              onClick={() => setFilter('all')}
            >
              View All
            </Button>
          </div>
        </div>
      </Card>

      {/* Leave Requests */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-12 h-12" />}
          title="No Leave Requests"
          description={`No ${filter === 'all' ? '' : filter} leave requests found`}
        />
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <div key={request.id} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-semibold text-lg">
                      {request.employee.first_name[0]}{request.employee.last_name[0]}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900">
                        {request.employee.first_name} {request.employee.last_name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {request.employee.employee_id} • {request.employee.team}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {getLeaveTypeBadge(request.leave_type)}
                      {getStatusBadge(request.status)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4 p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg border border-gray-100">
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-2 flex items-center gap-1">
                        <Calendar className="w-4 h-4" /> Duration
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(request.start_date), 'MMM d')} - {format(new Date(request.end_date), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Days Requested</p>
                      <p className="text-sm font-medium text-gray-900">{request.days} day(s)</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Team Lead</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900">{request.employee.team_lead}</p>
                        {getTeamLeadApprovalBadge(request.team_lead_approval)}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Applied On</p>
                      <p className="text-sm font-medium text-gray-900">{format(new Date(request.applied_on), 'MMM d, yyyy')}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Reason</p>
                    <p className="text-sm text-gray-700 border-l-4 border-emerald-500 pl-3">{request.reason}</p>
                  </div>
                </div>

                {request.status === 'pending' && (
                  <div className="flex items-center gap-2 ml-4">
                    <Button 
                      className="bg-green-600 hover:bg-green-700 text-white"
                      size="sm"
                      onClick={() => handleApprove(request)}
                      disabled={request.team_lead_approval !== 'approved'}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button 
                      className="bg-red-600 hover:bg-red-700 text-white"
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
        title="Reject Leave Request"
      >
        <div className="space-y-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">
              You are about to reject the leave request from{' '}
              <strong>{selectedRequest?.employee.first_name} {selectedRequest?.employee.last_name}</strong>. This action will notify the employee and their team lead.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
              rows={3}
              placeholder="Please provide a clear reason for rejection..."
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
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
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleReject}
              disabled={!rejectReason.trim()}
            >
              <XCircle className="w-4 h-4 mr-1" />
              Confirm Rejection
            </Button>
          </div>
        </div>
      </Modal>
      </div>
    </DashboardLayout>
  );
};

export default DepartmentLeaves;
