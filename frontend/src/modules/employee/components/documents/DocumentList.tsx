import { RefreshCw, Folder } from 'lucide-react';
import DocumentCard from './DocumentCard';
import type { Document } from '../../../../types';
import type { TabType } from '../../hooks/useDocuments';

interface DocumentListProps {
  docs: Document[];
  isLoading: boolean;
  fetchError: string;
  downloadError: string;
  activeTab: TabType;
  searchQuery: string;
  onView: (doc: Document) => void;
  onDownload: (doc: Document) => void;
  onMarkRead: (id: number) => void;
}

const DocumentList = ({
  docs,
  isLoading,
  fetchError,
  downloadError,
  activeTab,
  searchQuery,
  onView,
  onDownload,
  onMarkRead,
}: DocumentListProps) => {
  if (isLoading) {
    return (
      <div className="flex h-48 sm:h-64 items-center justify-center rounded-xl border border-gray-200 bg-white">
        <div className="text-center">
          <RefreshCw className="mx-auto h-6 w-6 sm:h-8 sm:w-8 animate-spin text-orange-500" />
          <p className="mt-2 sm:mt-3 text-sm sm:text-base text-gray-500">Loading documents…</p>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-sm font-medium text-red-700">{fetchError}</p>
      </div>
    );
  }

  if (docs.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 sm:p-16 text-center">
        <div className="mx-auto mb-3 sm:mb-4 flex h-14 w-14 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-orange-50">
          <Folder className="h-7 w-7 sm:h-10 sm:w-10 text-orange-300" />
        </div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900">No Documents Found</h3>
        <p className="mx-auto mt-2 max-w-sm text-xs sm:text-sm text-gray-500">
          {searchQuery
            ? 'No documents match your search. Try different keywords.'
            : activeTab === 'personal'
            ? 'Upload your personal documents to keep them safe and accessible.'
            : 'Documents will appear here once HR uploads them.'}
        </p>
      </div>
    );
  }

  return (
    <>
      {downloadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {downloadError}
        </div>
      )}
      <div className="space-y-2 sm:space-y-3">
        {docs.map(doc => (
          <DocumentCard
            key={doc.id}
            doc={doc}
            activeTab={activeTab}
            onView={onView}
            onDownload={onDownload}
            onMarkRead={onMarkRead}
          />
        ))}
      </div>
    </>
  );
};

export default DocumentList;
