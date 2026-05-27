import { useState, useCallback, useEffect, useRef } from 'react';
import { documentService } from '../services';
import { getErrorMessage } from "../../../utils/errorHandler";
import { getViewerErrorMessage } from '../../../utils/documentUtils';
import type { Document } from '../../../types';

export type TabType = 'company' | 'personal' | 'policy';

export interface UploadFormState {
  name: string;
  category: string;
  file: File | null;
}

export interface UseDocumentsReturn {
  /* data */
  documents: Document[];
  isLoading: boolean;
  isUploading: boolean;
  fetchError: string;
  uploadError: string;
  downloadError: string;
  /* viewer */
  viewingDoc: Document | null;
  viewUrl: string | null;
  viewError: string | null;
  isViewerLoading: boolean;
  isViewerFullscreen: boolean;
  /* form */
  uploadForm: UploadFormState;
  /* actions */
  fetchDocuments: (tab: TabType) => Promise<void>;
  handleMarkAsRead: (docId: number) => Promise<void>;
  handleViewDocument: (doc: Document) => Promise<void>;
  closeViewer: () => void;
  toggleFullscreen: () => void;
  handleDownload: (doc: Document) => Promise<void>;
  handleUpload: (e: React.FormEvent) => Promise<boolean>;
  setUploadForm: React.Dispatch<React.SetStateAction<UploadFormState>>;
  resetUpload: () => void;
  /* derived */
  unreadCount: number;
}

const DEFAULT_FORM: UploadFormState = { name: '', category: 'id_proof', file: null };

export function useDocuments(activeTab: TabType): UseDocumentsReturn {
  const [documents, setDocuments]         = useState<Document[]>([]);
  const [isLoading, setIsLoading]         = useState(true);
  const [isUploading, setIsUploading]     = useState(false);
  const [fetchError, setFetchError]       = useState('');
  const [uploadError, setUploadError]     = useState('');
  const [downloadError, setDownloadError] = useState('');

  // viewer
  const [viewingDoc, setViewingDoc]               = useState<Document | null>(null);
  const [viewUrl, setViewUrl]                     = useState<string | null>(null);
  const [viewError, setViewError]                 = useState<string | null>(null);
  const [isViewerLoading, setIsViewerLoading]     = useState(false);
  const [isViewerFullscreen, setIsViewerFullscreen] = useState(false);

  // form
  const [uploadForm, setUploadForm] = useState<UploadFormState>(DEFAULT_FORM);

  // URL cleanup ref
  const viewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (viewUrlRef.current) window.URL.revokeObjectURL(viewUrlRef.current);
    };
  }, []);

  /* ── fetch ──────────────────────────────────────────── */

  const fetchDocuments = useCallback(async (tab: TabType) => {
    setIsLoading(true);
    setFetchError('');
    try {
      const response = await documentService.getDocumentsWithReadStatus(tab);
      setDocuments(response.data ?? []);
    } catch (err: unknown) {
      setFetchError(getErrorMessage(err, 'Failed to load documents'));
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments(activeTab);
  }, [activeTab, fetchDocuments]);

  /* ── mark as read ───────────────────────────────────── */

  const handleMarkAsRead = useCallback(async (docId: number) => {
    try {
      const response = await documentService.markAsRead(docId);
      if (response.success) {
        setDocuments(prev =>
          prev.map(d =>
            d.id === docId ? { ...d, isRead: 1, readAt: new Date().toISOString() } : d,
          ),
        );
      }
    } catch (err: unknown) {
      console.error('Mark as read failed:', getErrorMessage(err));
    }
  }, []);

  /* ── viewer ─────────────────────────────────────────── */

  const handleViewDocument = useCallback(
    async (doc: Document) => {
      setViewingDoc(doc);
      setViewUrl(null);
      setViewError(null);
      setIsViewerLoading(true);
      try {
        const blob = await documentService.viewDocument(doc.id);
        const url = window.URL.createObjectURL(blob);
        viewUrlRef.current = url;
        setViewUrl(url);
        if (!doc.isRead) handleMarkAsRead(doc.id);
      } catch (err: unknown) {
        setViewError(getViewerErrorMessage(err));
      } finally {
        setIsViewerLoading(false);
      }
    },
    [handleMarkAsRead],
  );

  const closeViewer = useCallback(() => {
    if (viewUrlRef.current) {
      window.URL.revokeObjectURL(viewUrlRef.current);
      viewUrlRef.current = null;
    }
    setViewingDoc(null);
    setViewUrl(null);
    setViewError(null);
    setIsViewerLoading(false);
    setIsViewerFullscreen(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    setIsViewerFullscreen(v => !v);
  }, []);

  /* ── download ───────────────────────────────────────── */

  const handleDownload = useCallback(
    async (doc: Document) => {
      setDownloadError('');
      try {
        const blob = await documentService.downloadDocument(doc.id);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.name;
        a.click();
        window.URL.revokeObjectURL(url);
        if (!doc.isRead) handleMarkAsRead(doc.id);
      } catch (err: unknown) {
        setDownloadError(getErrorMessage(err, 'Failed to download document'));
      }
    },
    [handleMarkAsRead],
  );

  /* ── upload ─────────────────────────────────────────── */

  const handleUpload = useCallback(
    async (e: React.FormEvent): Promise<boolean> => {
      e.preventDefault();
      if (!uploadForm.file || !uploadForm.name) return false;
      setIsUploading(true);
      setUploadError('');
      try {
        const response = await documentService.uploadDocument({
          category: uploadForm.category,
          name: uploadForm.name,
          file: uploadForm.file,
        });
        if (response.success) {
          setUploadForm(DEFAULT_FORM);
          await fetchDocuments(activeTab);
          return true;
        }
        return false;
      } catch (err: unknown) {
        setUploadError(getErrorMessage(err, 'Failed to upload document'));
        return false;
      } finally {
        setIsUploading(false);
      }
    },
    [uploadForm, activeTab, fetchDocuments],
  );

  const resetUpload = useCallback(() => {
    setUploadForm(DEFAULT_FORM);
    setUploadError('');
  }, []);

  /* ── derived ────────────────────────────────────────── */

  const unreadCount = documents.filter(d => !d.isRead).length;

  return {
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
    fetchDocuments,
    handleMarkAsRead,
    handleViewDocument,
    closeViewer,
    toggleFullscreen,
    handleDownload,
    handleUpload,
    setUploadForm,
    resetUpload,
    unreadCount,
  };
}
