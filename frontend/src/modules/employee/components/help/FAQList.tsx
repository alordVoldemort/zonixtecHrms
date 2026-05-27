import { ChevronRight, MessageSquare, Loader2 } from 'lucide-react';
import type { FaqItem } from '../../../../utils/helpUtils';

interface FAQListProps {
  faqs: FaqItem[];
  isLoading: boolean;
  expandedFaq: number | null;
  onToggle: (index: number) => void;
}

const FAQList = ({ faqs, isLoading, expandedFaq, onToggle }: FAQListProps) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-100 p-6 sm:p-8 text-center">
        <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400 mx-auto animate-spin mb-3" />
        <p className="text-gray-500 text-sm sm:text-base">Loading FAQs...</p>
      </div>
    );
  }

  if (faqs.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-100 p-8 sm:p-12 text-center">
        <MessageSquare className="h-8 h-8 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500 text-sm sm:text-base">No FAQs available</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {faqs.map((faq, index) => (
        <div
          key={index}
          onClick={() => onToggle(index)}
          className="bg-white rounded-lg border border-gray-100 p-3 sm:p-4 shadow-sm hover:shadow-md hover:border-gray-200 cursor-pointer transition-all"
        >
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded w-fit">
                  {faq.category}
                </span>
              </div>
              <h3 className="font-medium text-gray-900 text-sm sm:text-base pr-2">
                {faq.question}
              </h3>
              {expandedFaq === index && (
                <p className="text-gray-600 mt-3 pt-3 border-t border-gray-100 text-sm sm:text-base leading-relaxed">
                  {faq.answer}
                </p>
              )}
            </div>
            <ChevronRight
              className={`h-4 w-4 sm:h-5 sm:w-5 text-gray-400 transition-transform flex-shrink-0 ${
                expandedFaq === index ? 'rotate-90' : ''
              }`}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default FAQList;
