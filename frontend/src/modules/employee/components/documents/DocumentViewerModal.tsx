import {
  FileText,
  Download,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  X,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { formatDate, getFileExt } from '../../../../utils/documentUtils';
import type { Document } from '../../../../types';

interface DocumentViewerModalProps {
  viewingDoc: Document;
  viewUrl: string | null;
  viewError: string | null;
  isViewerLoading: boolean;
  isViewerFullscreen: boolean;
  activeTab: 'company' | 'personal' | 'policy';
  onClose: () => void;
  onToggleFullscreen: () => void;
  onDownload: (doc: Document) => void;
  onMarkRead: (id: number) => void;
  onMarkReadFromViewer: () => void;
}

const DocumentViewerModal = ({
  viewingDoc,
  viewUrl,
  viewError,
  isViewerLoading,
  isViewerFullscreen,
  activeTab,
  onClose,
  onToggleFullscreen,
  onDownload,
  onMarkRead: _onMarkRead,
  onMarkReadFromViewer,
}: DocumentViewerModalProps) => {
  const ext   = getFileExt(viewingDoc.filePath || viewingDoc.name);
  const isImg =
    viewingDoc.mimeType?.startsWith('image/') ||
    ['JPG', 'JPEG', 'PNG'].includes(ext);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-sm">
      {/* Top bar */}
      <div className="flex items-center justify-between bg-gray-900 px-3 sm:px-6 py-2 sm:py-3 text-white shadow-lg">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
          <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 shrink-0">
            <FileText className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-xs sm:text-sm font-semibold">{viewingDoc.name}</h3>
            <p className="text-[10px] sm:text-xs text-gray-400 hidden sm:block">
              Uploaded by {viewingDoc.uploadedByName} · {formatDate(viewingDoc.uploadedAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Download — desktop */}
          <button
            onClick={() => onDownload(viewingDoc)}
            className="hidden sm:flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20 transition"
          >
            <Download className="h-4 w-4" />
            Download
          </button>
          {/* Download — mobile */}
          <button
            onClick={() => onDownload(viewingDoc)}
            className="sm:hidden rounded-lg bg-white/10 p-2 hover:bg-white/20 transition"
            title="Download"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={onToggleFullscreen}
            className="rounded-lg bg-white/10 p-1.5 sm:p-2 hover:bg-white/20 transition"
            title={isViewerFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isViewerFullscreen
              ? <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              : <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-white/10 p-1.5 sm:p-2 hover:bg-red-500 transition"
          >
            <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {isViewerLoading ? (
          <div className="flex h-full items-center justify-center">
            <div className="text-center text-white">
              <RefreshCw className="mx-auto h-10 w-10 animate-spin text-orange-400" />
              <p className="mt-4 text-lg">Loading document…</p>
            </div>
          </div>
        ) : viewError ? (
          <div className="flex h-full items-center justify-center p-8">
            <div className="text-center max-w-sm">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <AlertCircle className="h-8 w-8 text-red-500" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Preview Unavailable</h3>
              <p className="text-sm text-gray-300 mb-6">{viewError}</p>
              <button
                onClick={() => onDownload(viewingDoc)}
                className="flex items-center gap-2 mx-auto rounded-lg bg-orange-500 hover:bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition"
              >
                <Download className="h-4 w-4" />
                Download Instead
              </button>
            </div>
          </div>
        ) : viewUrl ? (
          <div className="h-full w-full">
            {isImg ? (
              <div className="flex h-full items-center justify-center bg-black">
                <img
                  src={viewUrl}
                  alt={viewingDoc.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <object
                data={viewUrl}
                type="application/pdf"
                className="h-full w-full"
              >
                <div className="flex h-full items-center justify-center p-8">
                  <div className="text-center">
                    <p className="text-white mb-4">Your browser cannot display this PDF inline.</p>
                    <button
                      onClick={() => onDownload(viewingDoc)}
                      className="flex items-center gap-2 mx-auto rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      <Download className="h-4 w-4" /> Download PDF
                    </button>
                  </div>
                </div>
              </object>
            )}
          </div>
        ) : null}
      </div>

      {/* Read acknowledgment bar */}
      {!viewingDoc.isRead && activeTab !== 'personal' && (
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-4 sm:px-6 py-3 text-white">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:justify-between">
            <p className="text-xs sm:text-sm font-medium">
              You have viewed this document. Would you like to mark it as read?
            </p>
            <button
              onClick={onMarkReadFromViewer}
              className="flex items-center justify-center gap-2 rounded-lg bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-orange-600 shadow hover:bg-orange-50 transition shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Acknowledge &amp; Mark as Read</span>
              <span className="sm:hidden">Mark as Read</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentViewerModal;
