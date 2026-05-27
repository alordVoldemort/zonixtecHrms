import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { helpService } from '../services';
import { getErrorMessage } from '../../../utils/errorHandler';
import { computeStats, type FaqItem,  type TicketStatsData } from '../../../utils/helpUtils';
import type { HelpTicket, TicketReply, TicketCategory } from '../../../types';

// ─── Constants ───────────────────────────────────────────────────────────────
const TICKET_POLL_MS = 30_000; // background ticket refresh
const CHAT_POLL_MS   = 3_000;  // chat polling when detail is open

// ─── Types ───────────────────────────────────────────────────────────────────
export interface TicketFormData {
  category: TicketCategory | '';
  subject: string;
  description: string;
}

export interface UseHelpReturn {
  // data
  tickets: HelpTicket[];
  faqs: FaqItem[];
  stats: TicketStatsData;
  selectedTicket: HelpTicket | null;
  ticketReplies: TicketReply[];
  // loading / error / success
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  success: string | null;
  // form
  formData: TicketFormData;
  attachment: File | null;
  replyMessage: string;
  // actions
  fetchTickets: () => Promise<void>;
  fetchFaqs: () => Promise<void>;
  handleViewTicket: (ticket: HelpTicket) => Promise<void>;
  handleSubmitTicket: (e: React.FormEvent) => Promise<void>;
  handleAddReply: () => Promise<void>;
  closeDetailModal: () => void;
  setFormData: React.Dispatch<React.SetStateAction<TicketFormData>>;
  setAttachment: React.Dispatch<React.SetStateAction<File | null>>;
  setReplyMessage: React.Dispatch<React.SetStateAction<string>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  setSuccess: React.Dispatch<React.SetStateAction<string | null>>;
  resetForm: () => void;
}

const DEFAULT_FORM: TicketFormData = {
  category: '',
  subject: '',
  description: '',
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useHelp(activeTab: 'tickets' | 'faqs', isDetailOpen: boolean): UseHelpReturn {
  const [tickets, setTickets]               = useState<HelpTicket[]>([]);
  const [faqs, setFaqs]                     = useState<FaqItem[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<HelpTicket | null>(null);
  const [ticketReplies, setTicketReplies]   = useState<TicketReply[]>([]);
  const [isLoading, setIsLoading]           = useState(true);
  const [isSubmitting, setIsSubmitting]     = useState(false);
  const [error, setError]                   = useState<string | null>(null);
  const [success, setSuccess]               = useState<string | null>(null);
  const [formData, setFormData]             = useState<TicketFormData>(DEFAULT_FORM);
  const [attachment, setAttachment]         = useState<File | null>(null);
  const [replyMessage, setReplyMessage]     = useState('');

  // stable ref so interval callbacks always see up-to-date selectedTicket
  const selectedTicketRef = useRef(selectedTicket);
  useEffect(() => { selectedTicketRef.current = selectedTicket; }, [selectedTicket]);

  const stats = useMemo(() => computeStats(tickets), [tickets]);

  // ── Fetch helpers ──────────────────────────────────────────────────────────
  const fetchTicketsSilent = useCallback(async () => {
    try {
      const response = await helpService.getMyTickets();
      setTickets(response.data.data);
    } catch (err) {
      console.error('[useHelp] silent ticket refresh failed:', err);
    }
  }, []);

  const fetchTickets = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await helpService.getMyTickets();
      setTickets(response.data.data);
    } catch (err) {
      console.error('[useHelp] fetchTickets failed:', err);
      setError(getErrorMessage(err));
      setTickets([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchFaqs = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await helpService.getFaqs();
      setFaqs(Array.isArray(response.data) ? (response.data as FaqItem[]) : []);
    } catch (err) {
      console.error('[useHelp] fetchFaqs failed:', err);
      setError(getErrorMessage(err));
      setFaqs([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchTicketDetailsSilent = useCallback(async (ticketId: number) => {
    try {
      const response = await helpService.getTicketDetails(ticketId);
      if (response.success && response.data) {
        setTicketReplies((response.data.replies ?? []) as TicketReply[]);
        if (response.data.ticket) {
          setSelectedTicket(response.data.ticket as HelpTicket);
        }
      }
    } catch (err) {
      console.error('[useHelp] silent chat refresh failed:', err);
    }
  }, []);

  // ── Effects ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab === 'tickets') fetchTickets();
    else fetchFaqs();
  }, [activeTab, fetchTickets, fetchFaqs]);

  // background ticket polling
  useEffect(() => {
    if (activeTab !== 'tickets') return;
    const id = setInterval(fetchTicketsSilent, TICKET_POLL_MS);
    return () => clearInterval(id);
  }, [activeTab, fetchTicketsSilent]);

  // real-time chat polling
  useEffect(() => {
    if (!isDetailOpen || !selectedTicket) return;
    const id = setInterval(
      () => fetchTicketDetailsSilent(selectedTicketRef.current!.id),
      CHAT_POLL_MS,
    );
    return () => clearInterval(id);
  }, [isDetailOpen, selectedTicket, fetchTicketDetailsSilent]);

  // ── Actions ────────────────────────────────────────────────────────────────
  const resetForm = useCallback(() => {
    setFormData(DEFAULT_FORM);
    setAttachment(null);
    setError(null);
  }, []);

  const handleSubmitTicket = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.category || !formData.subject || !formData.description) {
        setError('Please fill in all required fields');
        return;
      }
      if (formData.description.length < 10) {
        setError('Description must be at least 10 characters');
        return;
      }
      setIsSubmitting(true);
      setError(null);
      try {
        await helpService.createTicket({
          category: formData.category,
          subject: formData.subject,
          description: formData.description,
        });
        setSuccess('Ticket created successfully!');
        resetForm();
        await fetchTickets();
        setTimeout(() => setSuccess(null), 3000);
        return; // signal success to caller
      } catch (err) {
        console.error('[useHelp] createTicket failed:', err);
        setError(getErrorMessage(err, 'Failed to create ticket. Please try again.'));
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, fetchTickets, resetForm],
  );

  const handleViewTicket = useCallback(async (ticket: HelpTicket) => {
    const raw = ticket as unknown as Record<string, unknown>;
    setSelectedTicket({
      ...ticket,
      ticket_number: (raw.ticket_number || `#${ticket.id}`) as string,
      created_at: (raw.created_at || raw.createdAt || '') as string,
    } as unknown as HelpTicket);
    try {
      const response = await helpService.getTicketDetails(ticket.id);
      if (response.success && response.data) {
        setTicketReplies((response.data.replies ?? []) as TicketReply[]);
        if (response.data.ticket) {
          setSelectedTicket(response.data.ticket as HelpTicket);
        }
      }
    } catch (err) {
      console.error('[useHelp] getTicketDetails failed:', err);
    }
  }, []);

  const handleAddReply = useCallback(async () => {
    if (!selectedTicket || !replyMessage.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await helpService.addReply(selectedTicket.id, replyMessage.trim());
      setReplyMessage('');
      const response = await helpService.getTicketDetails(selectedTicket.id);
      if (response.success && response.data) {
        setTicketReplies((response.data.replies ?? []) as TicketReply[]);
      }
    } catch (err) {
      console.error('[useHelp] addReply failed:', err);
      setError(getErrorMessage(err, 'Failed to send reply. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedTicket, replyMessage]);

  const closeDetailModal = useCallback(() => {
    setSelectedTicket(null);
    setTicketReplies([]);
    setReplyMessage('');
  }, []);

  return {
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
    fetchFaqs,
    handleViewTicket,
    handleSubmitTicket,
    handleAddReply,
    closeDetailModal,
    setFormData,
    setAttachment,
    setReplyMessage,
    setError,
    setSuccess,
    resetForm,
  };
}
