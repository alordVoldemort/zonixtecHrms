import { useState, useMemo, useCallback } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { Upload, CheckCircle2 } from 'lucide-react';
import type { UserRole } from '../../../types';
import { useDocuments, type TabType } from '../hooks/useDocuments';
import { filterDocuments } from '../../../utils/documentUtils';
import DocumentTabs from '../components/documents/DocumentTabs';
import SearchBar from '../components/documents/SearchBar';
import DocumentList from '../components/documents/DocumentList';
import DocumentCategorySection from '../components/documents/DocumentCategorySection';
import DocumentViewerModal from '../components/documents/DocumentViewerModal';
import UploadModal from '../components/documents/UploadModal';
import EmployeeInfoFormPanel from '../components/EmployeeInfoFormPanel';

const DocumentsPage = () => {
  const { user } = useAuthStore();

  /* UI-only state */
  const [activeTab, setActiveTab]             = useState<TabType>('policy');
  const [searchQuery, setSearchQuery]         = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState<string | null>(null);
  const [successMsg, setSuccessMsg]           = useState('');
  const [uploadSuccess, setUploadSuccess]     = useState(false);

  /* hook — all API / viewer / upload state */
  const {
    documents,
    isLoading,
    isUploading,
    fetchError,
    uploadError,
    downloadError,
    viewingDoc,
    viewUrl,
    viewError,
    isViewerLoading,
    isViewerFullscreen,
    uploadForm,
    handleMarkAsRead,
    handleViewDocument,
    closeViewer,
    toggleFullscreen,
    handleDownload,
    handleUpload,
    setUploadForm,
    resetUpload,
    unreadCount,
  } = useDocuments(activeTab);

  /* derived */
  const filteredDocs = useMemo(
    () => filterDocuments(documents, activeTab, searchQuery),
    [documents, activeTab, searchQuery],
  );

  /* handlers */
  const handleTabChange = useCallback((tab: TabType) => {
    setActiveTab(tab);
    setSearchQuery('');
  }, []);

  const handleOpenUpload = useCallback((type: string, label: string) => {
    setSelectedDocType(type);
    setUploadForm({ name: label, category: type, file: null });
    setShowUploadModal(true);
  }, [setUploadForm]);

  const handleCloseUpload = useCallback(() => {
    setShowUploadModal(false);
    setSelectedDocType(null);
    resetUpload();
  }, [resetUpload]);

  const handleUploadAndClose = useCallback(
    async (e: React.FormEvent) => {
      const ok = await handleUpload(e);
      if (ok) {
        setUploadSuccess(true);
        setTimeout(() => {
          setShowUploadModal(false);
          setSelectedDocType(null);
          setUploadSuccess(false);
          setSuccessMsg('Document uploaded successfully!');
          setTimeout(() => setSuccessMsg(''), 4000);
        }, 1800);
      }
    },
    [handleUpload],
  );

  const handleMarkReadFromViewer = useCallback(() => {
    if (!viewingDoc) return;
    handleMarkAsRead(viewingDoc.id);
  }, [viewingDoc, handleMarkAsRead]);

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
      <div className="flex flex-col gap-6">

        {/* ── Upload success banner ── */}
        {successMsg && (
          <div className="flex items-center gap-3 rounded-xl border border-green-300 bg-green-50 px-4 py-3 shadow-sm">
            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
            <span className="text-sm font-semibold text-green-800">{successMsg}</span>
          </div>
        )}

        {/* ── Header ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-6 sm:p-8 text-white shadow-xl">
          <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Documents</h1>
              <p className="mt-1 text-sm sm:text-base text-orange-100 hidden sm:block">
                Access company policies, documents &amp; your personal files
              </p>
              {unreadCount > 0 && activeTab !== 'personal' && (
                <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-sm px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-300 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-yellow-400" />
                  </span>
                  {unreadCount} new document{unreadCount !== 1 ? 's' : ''} to review
                </span>
              )}
            </div>
            {activeTab === 'personal' && false && (
              <button
                onClick={() => handleOpenUpload('id_proof', 'Document')}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-medium transition-all shrink-0"
              >
                <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Upload</span>
                <span className="sm:hidden">Upload Doc</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Tabs ── */}
        <DocumentTabs activeTab={activeTab} onTabChange={handleTabChange} />

        {/* ── Search ── */}
        {activeTab !== 'personal' && (
          <SearchBar value={searchQuery} onChange={setSearchQuery} />
        )}

        {/* ── Personal: category cards ── */}
        {activeTab === 'personal' && (
          <>
            {/* Employee Info Form */}
            <EmployeeInfoFormPanel />

            <DocumentCategorySection documents={documents} onUpload={handleOpenUpload} />
            {documents.length > 0 && (
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <div className="h-1 w-1 rounded-full bg-gray-500" />
                  Your Uploaded Documents ({documents.length})
                </h3>
              </div>
            )}
          </>
        )}

        {/* ── Document list ── */}
        <DocumentList
          docs={filteredDocs}
          isLoading={isLoading}
          fetchError={fetchError}
          downloadError={downloadError}
          activeTab={activeTab}
          searchQuery={searchQuery}
          onView={handleViewDocument}
          onDownload={handleDownload}
          onMarkRead={handleMarkAsRead}
        />
      </div>

      {/* ── Document viewer ── */}
      {viewingDoc && (
        <DocumentViewerModal
          viewingDoc={viewingDoc}
          viewUrl={viewUrl}
          viewError={viewError}
          isViewerLoading={isViewerLoading}
          isViewerFullscreen={isViewerFullscreen}
          activeTab={activeTab}
          onClose={closeViewer}
          onToggleFullscreen={toggleFullscreen}
          onDownload={handleDownload}
          onMarkRead={handleMarkAsRead}
          onMarkReadFromViewer={handleMarkReadFromViewer}
        />
      )}

      {/* ── Upload modal ── */}
      {showUploadModal && (
        <UploadModal
          selectedDocType={selectedDocType}
          uploadForm={uploadForm}
          isUploading={isUploading}
          uploadError={uploadError}
          uploadSuccess={uploadSuccess}
          onFormChange={setUploadForm}
          onSubmit={handleUploadAndClose}
          onClose={handleCloseUpload}
        />
      )}
    </DashboardLayout>
  );
};

export default DocumentsPage;

