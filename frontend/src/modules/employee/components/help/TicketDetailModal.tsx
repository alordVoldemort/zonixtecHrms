import { X, MessageSquare, MessageCircle, Send, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import type { HelpTicket, TicketReply } from '../../../../types';
import {
  getCategoryColor,
  getCategoryLabel,
  getStatusConfig,
  formatTimeAgo,
  formatDate,
  getTicketNumber,
  getTicketCreatedAt,
  isHRRole,
  type ReplyRaw,
} from '../../../../utils/helpUtils';

interface TicketDetailModalProps {
  ticket: HelpTicket;
  replies: TicketReply[];
  replyMessage: string;
  isSubmitting: boolean;
  error: string | null;
  success: string | null;
  setReplyMessage: React.Dispatch<React.SetStateAction<string>>;
  onAddReply: () => Promise<void>;
  onClose: () => void;
}

const TicketDetailModal = ({
  ticket,
  replies,
  replyMessage,
  isSubmitting,
  error,
  success,
  setReplyMessage,
  onAddReply,
  onClose,
}: TicketDetailModalProps) => {
  const statusConfig = getStatusConfig(ticket.status);
  const createdAt    = getTicketCreatedAt(ticket);
  const isClosed     = ticket.status === 'closed' || ticket.status === 'resolved';

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-none sm:rounded-2xl shadow-2xl w-full max-w-2xl h-full sm:h-auto md:max-h-[85vh] max-h-[100dvh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <span className="text-xs sm:text-sm font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              {getTicketNumber(ticket)}
            </span>
            <span
              className={`text-xs font-medium px-2 py-1 rounded ${statusConfig.bg} ${statusConfig.text}`}
            >
              {statusConfig.label}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Subject */}
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 line-clamp-2">
              {ticket.subject}
            </h2>
            <div className="flex flex-col xs:flex-row xs:items-center gap-2 mt-2">
              <span
                className={`text-xs font-medium px-2 py-1 rounded w-fit ${getCategoryColor(ticket.category)}`}
              >
                {getCategoryLabel(ticket.category)}
              </span>
              <span className="text-xs text-gray-400">
                {createdAt ? formatDate(createdAt) : ''}
              </span>
            </div>
          </div>

          {/* Original message */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 flex-shrink-0" />
              <span>Your Message</span>
            </h4>
            <div className="p-3 sm:p-4 bg-gray-50 border border-gray-200 rounded-xl">
              <p className="text-gray-700 whitespace-pre-wrap text-sm sm:text-base leading-relaxed">
                {ticket.description || 'No description provided'}
              </p>
            </div>
          </div>

          {/* Conversation */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <MessageCircle className="w-4 h-4 flex-shrink-0" />
              <span>Conversation ({replies.length})</span>
            </h4>
            <div className="space-y-3">
              {replies.length === 0 ? (
                <p className="text-gray-500 text-sm p-3 sm:p-4 bg-gray-50 rounded-xl text-center">
                  No replies yet. HR will respond to your ticket soon.
                </p>
              ) : (
                replies.map((reply) => {
                  const raw    = reply as unknown as ReplyRaw;
                  const hrRole = isHRRole(raw.role);
                  const ts     = raw.created_at ?? raw.createdAt ?? '';
                  return (
                    <div
                      key={reply.id}
                      className={`p-3 sm:p-4 rounded-xl ${
                        hrRole
                          ? 'bg-green-50 border border-green-100 ml-2 sm:ml-6'
                          : 'bg-gray-50 border border-gray-100 mr-2 sm:mr-6'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div
                          className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs font-medium ${
                            hrRole ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                          }`}
                        >
                          {String(raw.first_name ?? 'U')[0]}
                          {String(raw.last_name ?? '')[0]}
                        </div>
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {raw.first_name ?? ''} {raw.last_name ?? ''}
                        </span>
                        {hrRole && (
                          <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded flex-shrink-0">
                            HR
                          </span>
                        )}
                        <span className="text-xs text-gray-400 ml-auto flex-shrink-0">
                          {ts ? formatTimeAgo(ts) : ''}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {reply.message}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Reply box */}
          {!isClosed && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <Send className="w-4 h-4 flex-shrink-0" />
                <span>Send Reply</span>
              </h4>

              {error && (
                <div className="mb-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm flex items-start gap-2">
                  <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              {success && (
                <div className="mb-2 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              <textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                className="w-full px-3 sm:px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none text-sm sm:text-base"
                rows={3}
                placeholder="Type your message..."
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 px-4 sm:px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-none sm:rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors text-sm sm:text-base"
          >
            Close
          </button>
          {!isClosed && (
            <button
              onClick={onAddReply}
              disabled={!replyMessage.trim() || isSubmitting}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send Reply
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketDetailModal;
