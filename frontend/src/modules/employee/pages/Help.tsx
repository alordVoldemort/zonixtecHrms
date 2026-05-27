import { useState, useCallback } from 'react';
import {
  MessageSquare,
  Plus,
  RefreshCw,
  CheckCircle2,
  XCircle,
  X,
  Loader2,
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import type { UserRole } from '../../../types';
import { useHelp } from '../hooks/useHelp';
import {
  TicketStats,
  TicketList,
  FAQList,
  CreateTicketModal,
  TicketDetailModal,
} from '../components/help';

const HelpPage = () => {
  const { user } = useAuthStore();

  // UI-only state
  const [activeTab, setActiveTab]     = useState<'tickets' | 'faqs'>('tickets');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const {
    tickets,
    faqs,
    stats,
    selectedTicket,
    ticketReplies,
    isLoading,
    isSubmitting,
    error,
    success,
    formData,
    attachment,
    replyMessage,
    fetchTickets,
    handleViewTicket,
    handleSubmitTicket,
    handleAddReply,
    closeDetailModal,
    setFormData,
    setAttachment,
    setReplyMessage,
    setError,
    resetForm,
  } = useHelp(activeTab, isDetailOpen);

  const openCreateModal = useCallback(() => setIsModalOpen(true), []);

  const closeCreateModal = useCallback(() => {
    setIsModalOpen(false);
    resetForm();
  }, [resetForm]);

  const handleSubmitAndClose = useCallback(
    async (e: React.FormEvent) => {
      await handleSubmitTicket(e);
      // success state is set inside hook; close only if no error
      if (!error) setIsModalOpen(false);
    },
    [handleSubmitTicket, error],
  );

  const handleOpenDetail = useCallback(
    async (ticket: Parameters<typeof handleViewTicket>[0]) => {
      await handleViewTicket(ticket);
      setIsDetailOpen(true);
    },
    [handleViewTicket],
  );

  const handleCloseDetail = useCallback(() => {
    setIsDetailOpen(false);
    closeDetailModal();
  }, [closeDetailModal]);

  const toggleFaq = useCallback((index: number) => {
    setExpandedFaq((prev) => (prev === index ? null : index));
  }, []);

  if (isLoading && activeTab === 'tickets') {
    return (
      <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
            <p className="text-gray-500">Loading your tickets...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="Help & Support">
      <div className="space-y-4 sm:max-w-7xl mx-auto px-3 sm:px-4 md:px-6">

        {/* Banners */}
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-3 sm:px-4 py-3 rounded-xl flex items-start gap-2 text-sm sm:text-base">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 sm:px-4 py-3 rounded-xl flex items-start gap-2 text-sm sm:text-base">
            <XCircle className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2 sm:gap-3">
              <MessageSquare className="w-6 h-6 sm:w-7 sm:h-7 text-red-600 flex-shrink-0" />
              <span className="line-clamp-1">Help & Support</span>
            </h1>
            <p className="text-gray-500 mt-1 text-sm sm:text-base">
              Get help with your questions and track your tickets
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={fetchTickets}
              className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden xs:inline">Raise</span>
              <span className="xs:hidden sm:inline">Ticket</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 sm:gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm w-full sm:w-fit">
          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'tickets'
                ? 'bg-red-600 text-white'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            My Tickets
          </button>
          <button
            onClick={() => setActiveTab('faqs')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'faqs'
                ? 'bg-red-600 text-white'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            FAQs
          </button>
        </div>

        {/* Tickets tab */}
        {activeTab === 'tickets' && (
          <>
            <TicketStats stats={stats} />
            <TicketList
              tickets={tickets}
              onView={handleOpenDetail}
              onCreateTicket={openCreateModal}
            />
          </>
        )}

        {/* FAQs tab */}
        {activeTab === 'faqs' && (
          <FAQList
            faqs={faqs}
            isLoading={isLoading}
            expandedFaq={expandedFaq}
            onToggle={toggleFaq}
          />
        )}
      </div>

      {/* Create ticket modal */}
      <CreateTicketModal
        isOpen={isModalOpen}
        formData={formData}
        attachment={attachment}
        isSubmitting={isSubmitting}
        error={error}
        setFormData={setFormData}
        setAttachment={setAttachment}
        onSubmit={handleSubmitAndClose}
        onClose={closeCreateModal}
      />

      {/* Ticket detail modal */}
      {isDetailOpen && selectedTicket && (
        <TicketDetailModal
          ticket={selectedTicket}
          replies={ticketReplies}
          replyMessage={replyMessage}
          isSubmitting={isSubmitting}
          error={error}
          success={success}
          setReplyMessage={setReplyMessage}
          onAddReply={handleAddReply}
          onClose={handleCloseDetail}
        />
      )}
    </DashboardLayout>
  );
};

export default HelpPage;
