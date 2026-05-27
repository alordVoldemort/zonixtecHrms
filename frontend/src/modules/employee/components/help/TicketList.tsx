import { MessageSquare, Plus } from 'lucide-react';
import type { HelpTicket } from '../../../../types';
import TicketCard from './TicketCard';

interface TicketListProps {
  tickets: HelpTicket[];
  onView: (ticket: HelpTicket) => void;
  onCreateTicket: () => void;
}

const TicketList = ({ tickets, onView, onCreateTicket }: TicketListProps) => {
  if (tickets.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-12 text-center shadow-sm">
        <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
          <MessageSquare className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400" />
        </div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">
          No Support Tickets Yet
        </h3>
        <p className="text-sm sm:text-base text-gray-500 mb-4 max-w-md mx-auto">
          Need help? Create a support ticket and our HR team will assist you.
        </p>
        <button
          onClick={onCreateTicket}
          className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-sm sm:text-base"
        >
          <Plus className="h-4 w-4" />
          Raise Your First Ticket
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
      {tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} onView={onView} />
      ))}
    </div>
  );
};

export default TicketList;
