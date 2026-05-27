import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import api from '../../../services/api';
import { getProfilePhotoUrl } from '../services/profileService';
import { 
  MessageSquare,
  Clock,
  CheckCircle2,
  Send,
  Search,
  RefreshCw,
  XCircle,
  AlertCircle,
  Inbox,
  X,
  Loader2,
  Filter,
  AlertTriangle,
  Calendar,
  Eye,
  MessageCircle,
  ArrowRight
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface Ticket {
  id: number;
  ticket_number: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  user_id: number;
  subject: string;
  description: string;
  message?: string;
  category: string;
  priority: string;
  status: string;
  assigned_to: number | null;
  assignee_first_name?: string;
  assignee_last_name?: string;
  created_at: string;
  updated_at: string;
  replies?: TicketReply[];
}

interface TicketReply {
  id: number;
  user_id: number;
  message: string;
  first_name: string;
  last_name: string;
  role: string;
  created_at: string;
}

interface TicketStats {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
}

interface SupportTicketsProps {
  role?: 'hr_admin' | 'hr_executive' | 'super_admin';
}

export const SupportTickets: React.FC<SupportTicketsProps> = ({ role = 'hr_admin' }) => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState<TicketStats>({ total: 0, open: 0, in_progress: 0, resolved: 0, closed: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Initial fetch
  useEffect(() => {
    fetchTickets();
  }, []);

  // Auto-refresh every 30 seconds for real-time updates
  useEffect(() => {
    const intervalId = setInterval(() => {
      fetchTicketsSilent();
    }, 30000); // 30 seconds

    return () => clearInterval(intervalId);
  }, []);

  // Real-time chat polling - every 3 seconds when viewing a ticket
  useEffect(() => {
    if (!showDetailModal || !selectedTicket) return;

    const chatIntervalId = setInterval(() => {
      fetchTicketDetailsSilent(selectedTicket.id);
    }, 3000); // 3 seconds for real-time chat

    return () => clearInterval(chatIntervalId);
  }, [showDetailModal, selectedTicket?.id]);

  // Silent fetch ticket details (for real-time chat updates)
  const fetchTicketDetailsSilent = async (ticketId: number) => {
    try {
      const res = await api.get(`/tickets/${ticketId}`);
      const ticketData = res.data?.data;
      if (ticketData) {
        setSelectedTicket(ticketData);
      }
    } catch { /* silent refresh */ }
  };

  // Silent fetch without loading state (for auto-refresh)
  const fetchTicketsSilent = async () => {
    try {
      const [ticketsRes, statsRes] = await Promise.all([
        api.get('/tickets'),
        api.get('/tickets/stats')
      ]);

      const ticketData = ticketsRes.data?.data?.items || ticketsRes.data?.data || [];
      setTickets(Array.isArray(ticketData) ? ticketData : []);
      
      const statsData = statsRes.data?.data?.overall || statsRes.data?.data || {};
      setStats({
        total: Number(statsData.total) || ticketData.length || 0,
        open: Number(statsData.open) || 0,
        in_progress: Number(statsData.in_progress) || 0,
        resolved: Number(statsData.resolved) || 0,
        closed: Number(statsData.closed) || 0
      });
    } catch { /* silent refresh */ }
  };

  const fetchTickets = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [ticketsRes, statsRes] = await Promise.all([
        api.get('/tickets'),
        api.get('/tickets/stats')
      ]);

      // Handle paginated response: { success, data: { items: [...], pagination } }
      const ticketData = ticketsRes.data?.data?.items || ticketsRes.data?.data || [];
      setTickets(Array.isArray(ticketData) ? ticketData : []);
      
      const statsData = statsRes.data?.data?.overall || statsRes.data?.data || {};
      setStats({
        total: Number(statsData.total) || ticketData.length || 0,
        open: Number(statsData.open) || 0,
        in_progress: Number(statsData.in_progress) || 0,
        resolved: Number(statsData.resolved) || 0,
        closed: Number(statsData.closed) || 0
      });

    } catch {
      setError('Failed to load support tickets');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTicketDetails = async (ticketId: number) => {
    try {
      const res = await api.get(`/tickets/${ticketId}`);
      const ticketData = res.data?.data;
      if (ticketData) {
        setSelectedTicket(ticketData);
      }
    } catch {
      setError('Failed to load ticket details');
    }
  };

  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const result = await api.post(`/tickets/${selectedTicket.id}/reply`, { message: replyText.trim() });
      void result;
      setReplyText('');
      
      // Only refresh the ticket details (not the whole list) for real-time chat feel
      await fetchTicketDetails(selectedTicket.id);
      
      // Silently update the ticket list in background without loading state
      fetchTicketsSilent();
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const errorMsg = axiosError.response?.data?.message || 
                       Object.values(axiosError.response?.data?.errors || {})?.[0]?.[0] ||
                       'Failed to send reply. Please try again.';
      setError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (ticket: Ticket, newStatus: string) => {
    setIsSubmitting(true);
    try {
      if (newStatus === 'closed') {
        await api.put(`/tickets/${ticket.id}/close`);
      } else {
        await api.put(`/tickets/${ticket.id}`, { status: newStatus });
      }
      
      setSuccess(`Ticket ${newStatus === 'in_progress' ? 'marked as In Progress' : newStatus === 'resolved' ? 'resolved' : 'closed'} successfully`);
      await fetchTickets();
      
      if (selectedTicket?.id === ticket.id) {
        await fetchTicketDetails(ticket.id);
      }
    } catch {
      setError('Failed to update ticket status');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => { setSuccess(null); setError(null); }, 3000);
    }
  };

  const openDetailModal = async (ticket: Ticket) => {
    setSelectedTicket(ticket);
    setShowDetailModal(true);
    await fetchTicketDetails(ticket.id);
  };

  const closeModal = () => {
    setShowDetailModal(false);
    setSelectedTicket(null);
    setReplyText('');
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      payroll: 'Payroll',
      leave: 'Leave',
      attendance: 'Attendance',
      documents: 'Documents',
      it_support: 'IT Support',
      hr_query: 'HR Query',
      general: 'General',
      other: 'Other'
    };
    return labels[category] || category;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      payroll: 'bg-green-100 text-green-700',
      leave: 'bg-blue-100 text-blue-700',
      attendance: 'bg-purple-100 text-purple-700',
      documents: 'bg-amber-100 text-amber-700',
      it_support: 'bg-cyan-100 text-cyan-700',
      hr_query: 'bg-pink-100 text-pink-700',
      general: 'bg-gray-100 text-gray-700',
      other: 'bg-gray-100 text-gray-700'
    };
    return colors[category] || 'bg-gray-100 text-gray-700';
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'bg-blue-100 text-blue-600',
      medium: 'bg-amber-100 text-amber-600',
      high: 'bg-orange-100 text-orange-600',
      urgent: 'bg-red-100 text-red-600'
    };
    return colors[priority] || 'bg-gray-100 text-gray-600';
  };

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { bg: string, text: string, label: string }> = {
      open: { bg: 'bg-red-100', text: 'text-red-700', label: 'Open' },
      in_progress: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'In Progress' },
      resolved: { bg: 'bg-green-100', text: 'text-green-700', label: 'Resolved' },
      closed: { bg: 'bg-gray-100', text: 'text-gray-700', label: 'Closed' }
    };
    return configs[status] || configs.open;
  };

  const formatTimeAgo = (date: string) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return date;
    }
  };

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), 'MMM d, yyyy h:mm a');
    } catch {
      return date;
    }
  };

  // Filter tickets
  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = 
      ticket.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.ticket_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${ticket.first_name} ${ticket.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || ticket.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  if (isLoading) {
    return (
      <DashboardLayout role={role} title="Support Tickets">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading support tickets...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={role} title="Support Tickets">
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            {success}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2">
            <XCircle className="w-5 h-5" />
            {error}
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <MessageSquare className="w-7 h-7 text-emerald-600" />
              Support Tickets
            </h1>
            <p className="text-gray-500 mt-1">Manage employee support requests</p>
          </div>
          <button
            onClick={fetchTickets}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="p-2 bg-blue-100 rounded-lg">
                <Inbox className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Open</p>
                <p className="text-2xl font-bold text-red-600">{stats.open}</p>
              </div>
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">In Progress</p>
                <p className="text-2xl font-bold text-amber-600">{stats.in_progress}</p>
              </div>
              <div className="p-2 bg-amber-100 rounded-lg">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Resolved</p>
                <p className="text-2xl font-bold text-green-600">{stats.resolved}</p>
              </div>
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Closed</p>
                <p className="text-2xl font-bold text-gray-600">{stats.closed}</p>
              </div>
              <div className="p-2 bg-gray-100 rounded-lg">
                <XCircle className="w-5 h-5 text-gray-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[250px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by ticket #, subject, or employee..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
              >
                <option value="all">All Priority</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tickets Grid */}
        {filteredTickets.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <MessageSquare className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Tickets Found</h3>
            <p className="text-gray-500">
              {searchQuery || statusFilter !== 'all' 
                ? 'No tickets match your filters.' 
                : 'No support tickets have been submitted yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTickets.map((ticket) => {
              const statusConfig = getStatusConfig(ticket.status);
              
              return (
                <div 
                  key={ticket.id} 
                  className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="p-4 border-b border-gray-100">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2 py-0.5 rounded">
                            {ticket.ticket_number || `#${ticket.id}`}
                          </span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded ${statusConfig.bg} ${statusConfig.text}`}>
                            {statusConfig.label}
                          </span>
                        </div>
                        <h3 className="font-medium text-gray-900 text-sm line-clamp-2">
                          {ticket.subject}
                        </h3>
                      </div>
                      {ticket.priority === 'urgent' && (
                        <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
                      )}
                    </div>
                  </div>

                  {/* Employee Info */}
                  <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-sm font-medium flex-shrink-0 overflow-hidden">
                        {(ticket as any).profile_photo ? (
                          <img src={getProfilePhotoUrl((ticket as any).profile_photo)!} className="w-full h-full object-cover" />
                        ) : (
                          <>{ticket.first_name?.[0] || 'U'}{ticket.last_name?.[0] || ''}</>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">
                          {ticket.first_name} {ticket.last_name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {ticket.employee_id || 'Employee'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-medium px-2 py-1 rounded ${getCategoryColor(ticket.category)}`}>
                        {getCategoryLabel(ticket.category)}
                      </span>
                      <span className={`text-xs font-medium px-2 py-1 rounded ${getPriorityColor(ticket.priority)}`}>
                        {ticket.priority?.charAt(0).toUpperCase() + ticket.priority?.slice(1)} Priority
                      </span>
                    </div>
                    
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {ticket.description || ticket.message || 'No description'}
                    </p>
                    
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatTimeAgo(ticket.created_at)}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                    <div className="flex items-center justify-between gap-2">
                      {/* Quick Status Buttons */}
                      <div className="flex items-center gap-1">
                        {ticket.status === 'open' && (
                          <button
                            onClick={() => handleStatusChange(ticket, 'in_progress')}
                            disabled={isSubmitting}
                            className="text-xs px-2 py-1 bg-amber-100 text-amber-700 hover:bg-amber-200 rounded transition-colors disabled:opacity-50"
                          >
                            Start
                          </button>
                        )}
                        {ticket.status === 'in_progress' && (
                          <button
                            onClick={() => handleStatusChange(ticket, 'resolved')}
                            disabled={isSubmitting}
                            className="text-xs px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded transition-colors disabled:opacity-50"
                          >
                            Resolve
                          </button>
                        )}
                        {ticket.status === 'resolved' && (
                          <button
                            onClick={() => handleStatusChange(ticket, 'closed')}
                            disabled={isSubmitting}
                            className="text-xs px-2 py-1 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded transition-colors disabled:opacity-50"
                          >
                            Close
                          </button>
                        )}
                      </div>
                      
                      {/* View Details Button */}
                      <button
                        onClick={() => openDetailModal(ticket)}
                        className="flex items-center gap-1 text-xs px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Detail Modal */}
        {showDetailModal && selectedTicket && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50" onClick={closeModal}></div>
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                    {selectedTicket.ticket_number || `#${selectedTicket.id}`}
                  </span>
                  <span className={`text-xs font-medium px-2 py-1 rounded ${getStatusConfig(selectedTicket.status).bg} ${getStatusConfig(selectedTicket.status).text}`}>
                    {getStatusConfig(selectedTicket.status).label}
                  </span>
                </div>
                <button 
                  onClick={closeModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Subject */}
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{selectedTicket.subject}</h2>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-xs font-medium px-2 py-1 rounded ${getCategoryColor(selectedTicket.category)}`}>
                      {getCategoryLabel(selectedTicket.category)}
                    </span>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${getPriorityColor(selectedTicket.priority)}`}>
                      {selectedTicket.priority?.charAt(0).toUpperCase() + selectedTicket.priority?.slice(1)} Priority
                    </span>
                  </div>
                </div>

                {/* Employee Info */}
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-semibold overflow-hidden">
                    {(selectedTicket as any).profile_photo ? (
                      <img src={getProfilePhotoUrl((selectedTicket as any).profile_photo)!} className="w-full h-full object-cover" />
                    ) : (
                      <>{selectedTicket.first_name?.[0]}{selectedTicket.last_name?.[0]}</>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">
                      {selectedTicket.first_name} {selectedTicket.last_name}
                    </p>
                    <p className="text-sm text-gray-500">{selectedTicket.employee_id}</p>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    <p>{formatDate(selectedTicket.created_at)}</p>
                  </div>
                </div>

                {/* Original Message */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Message
                  </h4>
                  <div className="p-4 bg-white border border-gray-200 rounded-xl">
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {selectedTicket.description || selectedTicket.message || 'No description provided'}
                    </p>
                  </div>
                </div>

                {/* Replies */}
                {selectedTicket.replies && selectedTicket.replies.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                      <MessageCircle className="w-4 h-4" />
                      Conversation ({selectedTicket.replies.length})
                    </h4>
                    <div className="space-y-3">
                      {selectedTicket.replies.map((reply) => {
                        const isHR = ['hr_admin', 'super_admin'].includes(reply.role);
                        return (
                          <div 
                            key={reply.id} 
                            className={`p-4 rounded-xl ${isHR ? 'bg-emerald-50 border border-emerald-100 ml-6' : 'bg-gray-50 border border-gray-100 mr-6'}`}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium overflow-hidden ${isHR ? 'bg-emerald-600 text-white' : 'bg-gray-400 text-white'}`}>
                                {(reply as any).profile_photo ? (
                                  <img src={getProfilePhotoUrl((reply as any).profile_photo)!} className="w-full h-full object-cover" />
                                ) : (
                                  <>{reply.first_name?.[0]}{reply.last_name?.[0]}</>
                                )}
                              </div>
                              <span className="text-sm font-medium text-gray-900">
                                {reply.first_name} {reply.last_name}
                              </span>
                              {isHR && (
                                <span className="text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">HR</span>
                              )}
                              <span className="text-xs text-gray-400 ml-auto">
                                {formatTimeAgo(reply.created_at)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{reply.message}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Reply Box */}
                {selectedTicket.status !== 'closed' && selectedTicket.status !== 'resolved' && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                      <Send className="w-4 h-4" />
                      Send Reply
                    </h4>
                    
                    {/* Error/Success Messages inside modal */}
                    {error && (
                      <div className="mb-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
                        <XCircle className="w-4 h-4 flex-shrink-0" />
                        {error}
                      </div>
                    )}
                    {success && (
                      <div className="mb-2 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        {success}
                      </div>
                    )}
                    
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
                      rows={3}
                      placeholder="Type your response to the employee..."
                    />
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-2xl">
                <div className="flex items-center gap-2">
                  {selectedTicket.status === 'open' && (
                    <button
                      onClick={() => handleStatusChange(selectedTicket, 'in_progress')}
                      disabled={isSubmitting}
                      className="px-3 py-2 text-sm font-medium text-amber-700 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Clock className="w-4 h-4" />
                      Mark In Progress
                    </button>
                  )}
                  {selectedTicket.status === 'in_progress' && (
                    <button
                      onClick={() => handleStatusChange(selectedTicket, 'resolved')}
                      disabled={isSubmitting}
                      className="px-3 py-2 text-sm font-medium text-green-700 bg-green-100 hover:bg-green-200 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Resolved
                    </button>
                  )}
                  {selectedTicket.status === 'resolved' && (
                    <button
                      onClick={() => handleStatusChange(selectedTicket, 'closed')}
                      disabled={isSubmitting}
                      className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Close Ticket
                    </button>
                  )}
                </div>
                
                <div className="flex items-center gap-3">
                  <button
                    onClick={closeModal}
                    className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  {selectedTicket.status !== 'closed' && selectedTicket.status !== 'resolved' && (
                    <button
                      onClick={handleReply}
                      disabled={!replyText.trim() || isSubmitting}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Send Reply
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default SupportTickets;
