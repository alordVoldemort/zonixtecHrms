import { useState } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { 
  HelpCircle, 
  Plus, 
  MessageSquare, 
  ChevronRight, 
  AlertCircle,
  Zap,
  Clock,
  Search,
  Send,
  Download,
  X
} from 'lucide-react';

interface HelpTicket {
  id: string;
  title: string;
  category: 'attendance' | 'leave' | 'team' | 'payroll' | 'report' | 'system' | 'other';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdDate: string;
  lastUpdated: string;
  replies: number;
}

interface FAQ {
  id: number;
  category: string;
  question: string;
  answer: string;
}

const ManagerHelpPage = () => {
  const [activeTab, setActiveTab] = useState<'tickets' | 'faqs' | 'knowledge'>('tickets');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [, setIsDetailOpen] = useState(false);
  const [, setSelectedTicket] = useState<HelpTicket | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    category: 'team' as const,
    description: '',
    priority: 'medium' as const,
  });

  // Mock data
  const mockTickets: HelpTicket[] = [
    {
      id: 'TKT-2026-001',
      title: 'Team attendance report not generating',
      category: 'attendance',
      status: 'in_progress',
      priority: 'high',
      createdDate: '2026-01-14',
      lastUpdated: '2026-01-15',
      replies: 3,
    },
    {
      id: 'TKT-2026-002',
      title: 'Leave approval workflow question',
      category: 'leave',
      status: 'resolved',
      priority: 'medium',
      createdDate: '2026-01-10',
      lastUpdated: '2026-01-12',
      replies: 5,
    },
    {
      id: 'TKT-2026-003',
      title: 'System performance issue during peak hours',
      category: 'system',
      status: 'open',
      priority: 'urgent',
      createdDate: '2026-01-16',
      lastUpdated: '2026-01-16',
      replies: 1,
    },
  ];

  const mockFaqs: FAQ[] = [
    {
      id: 1,
      category: 'Leave Management',
      question: 'How to approve/reject leave requests from my team?',
      answer: 'Navigate to Leave Approvals section, review pending requests with employee details, and use the approve/reject buttons. You can add comments before finalizing your decision.',
    },
    {
      id: 2,
      category: 'Attendance',
      question: 'How to generate attendance reports for my team?',
      answer: 'Go to Reports section, select Department Reports, choose Attendance Report type, set date range, and click Export. Reports can be exported as Excel or PDF.',
    },
    {
      id: 3,
      category: 'Task Management',
      question: 'Can I assign tasks to multiple team members at once?',
      answer: 'Yes, in the Department Tasks section, use the bulk assign feature or assign individually. You can track progress and set deadlines for each task.',
    },
    {
      id: 4,
      category: 'Payroll',
      question: 'How to access and download payslips for my team?',
      answer: 'Use the Team Payroll section to view all team members\' payslips. Filter by month/year and download individual or bulk payslips in PDF format.',
    },
    {
      id: 5,
      category: 'Reporting',
      question: 'What reports are available for managers?',
      answer: 'Available reports include Attendance Summary, Team Performance, Payroll Analytics, Leave Utilization, and Task Completion reports. All can be customized with date ranges.',
    },
    {
      id: 6,
      category: 'System',
      question: 'How often is data updated in the system?',
      answer: 'Real-time data updates occur for attendance check-ins and leave requests. Reports refresh daily at 12:00 AM. Manual refresh available in Reports section.',
    },
  ];

  const knowledgeArticles = [
    {
      title: 'Best Practices for Team Management',
      category: 'Management',
      readTime: '5 min',
      views: 234,
    },
    {
      title: 'Understanding Leave Policies',
      category: 'HR Policies',
      readTime: '3 min',
      views: 567,
    },
    {
      title: 'Performance Review Process',
      category: 'Management',
      readTime: '7 min',
      views: 189,
    },
    {
      title: 'Attendance Tracking Guidelines',
      category: 'Operations',
      readTime: '4 min',
      views: 342,
    },
  ];

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsModalOpen(false);
      setFormData({ title: '', category: 'team', description: '', priority: 'medium' });
      setIsSubmitting(false);
    }, 1000);
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      open: 'bg-red-100 text-red-700',
      in_progress: 'bg-blue-100 text-blue-700',
      resolved: 'bg-green-100 text-green-700',
      closed: 'bg-gray-100 text-gray-700',
    };
    return colors[status] || colors.open;
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'text-green-600 bg-green-50',
      medium: 'text-yellow-600 bg-yellow-50',
      high: 'text-orange-600 bg-orange-50',
      urgent: 'text-red-600 bg-red-50',
    };
    return colors[priority] || colors.medium;
  };

  const filteredTickets = mockTickets.filter(ticket => {
    const matchesSearch = ticket.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || ticket.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <DashboardLayout role="manager" title="Help & Support">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-600 via-blue-700 to-indigo-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold">Help & Support</h1>
              <p className="mt-1 text-blue-100">Get assistance and manage support tickets</p>
            </div>
            <HelpCircle className="h-12 w-12 opacity-20" />
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 -mt-3 -mr-3 h-16 w-16 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative">
              <p className="text-xs text-gray-500 font-medium uppercase">Open Tickets</p>
              <p className="text-2xl font-bold text-blue-600 mt-2">3</p>
              <p className="text-xs text-gray-500 mt-1">Awaiting response</p>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 -mt-3 -mr-3 h-16 w-16 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative">
              <p className="text-xs text-gray-500 font-medium uppercase">Resolved</p>
              <p className="text-2xl font-bold text-green-600 mt-2">12</p>
              <p className="text-xs text-gray-500 mt-1">This month</p>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 -mt-3 -mr-3 h-16 w-16 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
            <div className="relative">
              <p className="text-xs text-gray-500 font-medium uppercase">Response Time</p>
              <p className="text-2xl font-bold text-purple-600 mt-2">2.5h</p>
              <p className="text-xs text-gray-500 mt-1">Average</p>
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 -mt-3 -mr-3 h-16 w-16 rounded-full bg-orange-50 group-hover:bg-orange-100 transition-colors"></div>
            <div className="relative">
              <p className="text-xs text-gray-500 font-medium uppercase">Satisfaction</p>
              <p className="text-2xl font-bold text-orange-600 mt-2">4.8/5</p>
              <p className="text-xs text-gray-500 mt-1">User rating</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm">
            {['tickets', 'faqs', 'knowledge'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {tab === 'tickets' && 'My Tickets'}
                {tab === 'faqs' && 'FAQs'}
                {tab === 'knowledge' && 'Knowledge Base'}
              </button>
            ))}
          </div>

          {activeTab === 'tickets' && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 transition-all font-medium shadow-sm hover:shadow-md"
            >
              <Plus className="h-4 w-4" />
              Raise Ticket
            </button>
          )}
        </div>

        {/* Tickets Tab */}
        {activeTab === 'tickets' && (
          <div className="space-y-4">
            {/* Filter Bar */}
            <div className="bg-white rounded-lg border border-gray-100 p-4 shadow-sm flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'all'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilterStatus('open')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'open'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Open
                </button>
                <button
                  onClick={() => setFilterStatus('resolved')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'resolved'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Resolved
                </button>
              </div>
            </div>

            {/* Tickets Grid */}
            <div className="grid gap-4">
              {filteredTickets.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg border border-gray-100">
                  <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium">No tickets found</p>
                  <p className="text-sm text-gray-400 mt-1">Try adjusting your search or filters</p>
                </div>
              ) : (
                filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition-all p-5 cursor-pointer group"
                    onClick={() => {
                      setSelectedTicket(ticket);
                      setIsDetailOpen(true);
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-xs font-mono text-gray-500 bg-gray-50 px-2 py-1 rounded">{ticket.id}</span>
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${getStatusColor(ticket.status)}`}>
                            {ticket.status.replace('_', ' ').toUpperCase()}
                          </span>
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${getPriorityColor(ticket.priority)}`}>
                            {ticket.priority.toUpperCase()}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                          {ticket.title}
                        </h3>
                        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Created: {ticket.createdDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            {ticket.replies} replies
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all flex-shrink-0 mt-1" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* FAQs Tab */}
        {activeTab === 'faqs' && (
          <div className="space-y-4">
            {mockFaqs.map((faq) => (
              <div
                key={faq.id}
                className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all"
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="text-left">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {faq.category}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">{faq.question}</p>
                  </div>
                  <ChevronRight
                    className={`h-5 w-5 text-gray-400 flex-shrink-0 transition-transform ${
                      expandedFaq === faq.id ? 'rotate-90' : ''
                    }`}
                  />
                </button>
                {expandedFaq === faq.id && (
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                    <p className="text-sm text-gray-700 leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Knowledge Base Tab */}
        {activeTab === 'knowledge' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {knowledgeArticles.map((article, index) => (
              <div
                key={index}
                className="bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition-all p-5 cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {article.category}
                  </span>
                  <Download className="h-4 w-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                </div>
                <h3 className="text-sm font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                  {article.title}
                </h3>
                <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-200">
                  <span>{article.readTime} read time</span>
                  <span>{article.views} views</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Raise Ticket Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-96 overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white">
                <h2 className="text-lg font-bold text-gray-900">Raise Support Ticket</h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitTicket} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Brief title of your issue"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="team">Team</option>
                      <option value="attendance">Attendance</option>
                      <option value="leave">Leave</option>
                      <option value="payroll">Payroll</option>
                      <option value="report">Report</option>
                      <option value="system">System</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    placeholder="Describe your issue in detail"
                  />
                </div>

                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-lg hover:from-cyan-700 hover:to-blue-700 disabled:opacity-50 transition-all font-semibold flex items-center justify-center gap-2"
                  >
                    <Send className="h-4 w-4" />
                    {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Info Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6 flex items-start gap-4">
          <Zap className="h-6 w-6 text-blue-700 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-blue-900">Quick Support Tips</p>
            <ul className="text-sm text-blue-800 mt-2 space-y-1 list-disc list-inside">
              <li>Check FAQs first for common questions</li>
              <li>Provide detailed information when raising tickets</li>
              <li>Set appropriate priority levels for faster resolution</li>
              <li>Average response time is 2-4 hours during business hours</li>
            </ul>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ManagerHelpPage;
