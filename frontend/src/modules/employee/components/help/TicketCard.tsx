import { Eye, ArrowRight, Calendar } from 'lucide-react';
import type { HelpTicket } from '../../../../types';
import {
  getCategoryColor,
  getCategoryLabel,
  getStatusConfig,
  formatTimeAgo,
  getTicketNumber,
  getTicketCreatedAt,
  getTicketDescription,
} from '../../../../utils/helpUtils';

interface TicketCardProps {
  ticket: HelpTicket;
  onView: (ticket: HelpTicket) => void;
}

const TicketCard = ({ ticket, onView }: TicketCardProps) => {
  const ticketNumber  = getTicketNumber(ticket);
  const createdAt     = getTicketCreatedAt(ticket);
  const description   = getTicketDescription(ticket);
  const statusConfig  = getStatusConfig(ticket.status);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-full md:p-5 md:gap-2">
      {/* Card Header */}
      <div className="p-3 sm:p-4 md:p-5 border-b border-gray-100">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-col xs:flex-row xs:items-center gap-1 xs:gap-2 mb-2">
              <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2 py-0.5 rounded w-fit">
                {ticketNumber}
              </span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded w-fit ${statusConfig.bg} ${statusConfig.text}`}
              >
                {statusConfig.label}
              </span>
            </div>
            <h3 className="font-medium text-gray-900 text-sm sm:text-base md:text-lg line-clamp-2">
              {ticket.subject}
            </h3>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-4 md:p-5 space-y-2 sm:space-y-3 md:space-y-4 flex-1">
        <span
          className={`inline-flex text-xs font-medium px-2 py-1 rounded w-fit ${getCategoryColor(ticket.category)}`}
        >
          {getCategoryLabel(ticket.category)}
        </span>
        <p className="text-sm md:text-base text-gray-600 line-clamp-2">
          {description || 'No description'}
        </p>
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
          <span className="truncate">{createdAt ? formatTimeAgo(createdAt) : 'Recently'}</span>
        </div>
      </div>

      {/* Card Footer */}
      <div className="px-3 sm:px-4 md:px-5 py-3 md:py-4 border-t border-gray-100 bg-gray-50">
        <button
          onClick={() => onView(ticket)}
          className="flex flex-row items-center justify-center gap-1 w-full text-sm px-3 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors mt-1 sm:mt-0"
        >
          <Eye className="w-4 h-4" />
          <span className="hidden xs:inline">View Details</span>
          <span className="xs:hidden">View</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export default TicketCard;
