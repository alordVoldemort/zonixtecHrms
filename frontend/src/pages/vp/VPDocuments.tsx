import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout';
import { documentService } from '../../services';
import {
  FileText,
  Download,
  Eye,
  Folder,
  RefreshCw,
  Calendar,
  User,
  File as FileIcon,
  CheckCircle2,
  Circle,
  Shield,
  Building2,
  Search,
  X,
  Maximize2,
  Minimize2,
  Image,
  FolderOpen,
} from 'lucide-react';
import type { Document } from '../../types';

type TabType = 'company' | 'policy';

export const VPDocuments = ({ role = 'vp' }: { role?: string }) => {
  const [activeTab, setActiveTab] = useState<TabType>('company');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [viewUrl, setViewUrl] = useState<string | null>(null);
  const [isViewerFullscreen, setIsViewerFullscreen] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, [activeTab]);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const type = activeTab === 'company' ? 'company' : 'policy';
      const response = await documentService.getDocumentsWithReadStatus(type);
      if (response.success && response.data) {
        setDocuments(response.data);
      } else {
        setDocuments([]);
      }
    } catch (error) {
      setDocuments([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsRead = async (docId: number) => {
    try {
      const response = await documentService.markAsRead(docId);
      if (response.success) {
        setDocuments(prev =>
          prev.map(d => d.id === docId ? { ...d, isRead: 1, readAt: new Date().toISOString() } : d)
        );
      }
    } catch (error) {
      // Failed to mark as read
    }
  };

  const handleViewDocument = useCallback((doc: Document) => {
    setViewingDoc(doc);
    const url = documentService.getViewUrl(doc.id);
    setViewUrl(url);
    if (!doc.isRead) handleMarkAsRead(doc.id);
  }, []);

  const closeViewer = () => {
    setViewingDoc(null);
    setViewUrl(null);
    setIsViewerFullscreen(false);
  };

  const handleDownload = async (doc: Document) => {
    try {
      const blob = await documentService.downloadDocument(doc.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.name;
      a.click();
      window.URL.revokeObjectURL(url);
      if (!doc.isRead) handleMarkAsRead(doc.id);
    } catch {
      alert('Failed to download document');
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return dateStr; }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const kb = bytes / 1024;
    return kb < 1024 ? `${kb.toFixed(0)} KB` : `${(kb / 1024).toFixed(1)} MB`;
  };

  const getFileExt = (name: string) => name.split('.').pop()?.toUpperCase() || 'FILE';
  const getTypeLabel = (type: string) =>
    type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  const filteredDocs = documents.filter(d =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const unreadCount = documents.filter(d => !d.isRead).length;

  const tabs = [
    { key: 'company' as TabType, label: 'Company Documents', icon: Building2, desc: 'Official company documents shared with all employees' },
    { key: 'policy' as TabType, label: 'Policies & Guidelines', icon: Shield, desc: 'Company policies and compliance guidelines' },
  ];

  // Stat values — static classes to avoid Tailwind purge
  const stats = [
    { label: 'Total Documents', value: documents.length, valCls: 'text-indigo-700', bgCls: 'bg-indigo-100', iconCls: 'text-indigo-600', border: 'border-l-indigo-400', icon: FileText },
    { label: 'Unread', value: unreadCount, valCls: 'text-amber-700', bgCls: 'bg-amber-100', iconCls: 'text-amber-600', border: 'border-l-amber-400', icon: Circle },
    { label: 'Read', value: documents.filter(d => d.isRead).length, valCls: 'text-emerald-700', bgCls: 'bg-emerald-100', iconCls: 'text-emerald-600', border: 'border-l-emerald-400', icon: CheckCircle2 },
  ];

  return (
    <DashboardLayout role={role as any} title="Documents">
      <div className="flex flex-col gap-5 md:gap-6">

        {/* ── Hero Header ── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-7 shadow-2xl border border-slate-700/50">
          <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="shrink-0 p-2.5 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl shadow-lg shadow-indigo-500/30 mt-0.5">
                <FolderOpen className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white tracking-tight leading-tight">
                  Company Documents
                </h1>
                <p className="text-slate-400 text-xs sm:text-sm mt-1">
                  Access all documents and policies shared with employees
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {unreadCount > 0 && (
                <div className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-lg">
                  <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse shrink-0" />
                  <span className="text-amber-300 text-xs font-semibold whitespace-nowrap">{unreadCount} Unread</span>
                </div>
              )}
              <button
                onClick={fetchDocuments}
                disabled={isLoading}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/10 px-3 py-1.5 rounded-lg text-white text-xs font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {stats.map(s => {
            const Icon = s.icon;
            return (
              <div key={s.label} className={`bg-white rounded-xl border border-gray-100 border-l-4 ${s.border} shadow-sm hover:shadow-md transition-all duration-200 p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs text-gray-500 font-medium uppercase tracking-wide truncate">{s.label}</p>
                    <p className={`text-2xl sm:text-3xl font-bold mt-1 ${s.valCls}`}>{s.value}</p>
                  </div>
                  <div className={`p-2.5 sm:p-3 ${s.bgCls} rounded-xl shrink-0`}>
                    <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${s.iconCls}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Tabs ── */}
        <div className="grid grid-cols-2 gap-3">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => { setActiveTab(tab.key); setSearchQuery(''); }}
                className={`flex items-center gap-2 sm:gap-3 rounded-xl border-2 p-3 sm:p-4 text-left transition-all ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/30'
                }`}
              >
                <div className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg ${
                  isActive ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs sm:text-sm font-semibold ${isActive ? 'text-indigo-700' : 'text-gray-800'}`}>
                    {tab.label}
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-500 hidden sm:block truncate">{tab.desc}</p>
                </div>
                {isActive && <span className="h-2 w-2 rounded-full bg-indigo-500 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* ── Search ── */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeTab === 'company' ? 'company documents' : 'policies'}…`}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 transition"
          />
        </div>

        {/* ── Document List ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center bg-white rounded-xl border border-gray-100 shadow-sm py-20 gap-3">
            <div className="relative">
              <div className="w-14 h-14 border-4 border-indigo-100 rounded-full" />
              <div className="w-14 h-14 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin absolute top-0 left-0" />
            </div>
            <p className="text-sm text-gray-500">Loading documents…</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-16 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-indigo-50">
              <Folder className="h-10 w-10 text-indigo-300" />
            </div>
            <h3 className="text-base font-semibold text-gray-700">No Documents Found</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
              {searchQuery
                ? 'No documents match your search. Try different keywords.'
                : 'No documents have been uploaded yet.'}
            </p>
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="mt-3 text-xs text-indigo-600 hover:underline">
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDocs.map(doc => {
              const ext = getFileExt(doc.filePath || doc.name);
              const isPdf = ext === 'PDF';
              const isImg = ['JPG', 'JPEG', 'PNG'].includes(ext);

              return (
                <div
                  key={doc.id}
                  className={`group bg-white rounded-xl border-2 p-4 sm:p-5 transition-all hover:shadow-md ${
                    doc.isRead ? 'border-gray-100' : 'border-indigo-200 bg-indigo-50/20'
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-4">
                    {/* File type icon */}
                    <div className={`flex h-11 w-11 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl ${
                      isPdf ? 'bg-red-50 text-red-500' : isImg ? 'bg-purple-50 text-purple-500' : 'bg-blue-50 text-blue-500'
                    }`}>
                      {isPdf
                        ? <FileText className="h-5 w-5 sm:h-7 sm:w-7" />
                        : isImg
                        ? <Image className="h-5 w-5 sm:h-7 sm:w-7" />
                        : <FileIcon className="h-5 w-5 sm:h-7 sm:w-7" />}
                    </div>

                    {/* Info + Actions */}
                    <div className="flex-1 min-w-0">
                      {/* Name + badges */}
                      <div className="flex flex-wrap items-start gap-1.5">
                        <h3 className="font-semibold text-sm sm:text-base text-gray-900 break-words">{doc.name}</h3>
                        {!doc.isRead && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 shrink-0">
                            <Circle className="h-1.5 w-1.5 fill-amber-500 text-amber-500" />
                            New
                          </span>
                        )}
                        {doc.isRead === 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shrink-0">
                            <CheckCircle2 className="h-3 w-3" />
                            Read
                          </span>
                        )}
                      </div>

                      {/* Metadata */}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                        <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          isPdf ? 'bg-red-100 text-red-600' : isImg ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                        }`}>{ext}</span>
                        {doc.fileSize && <span>{formatFileSize(doc.fileSize)}</span>}
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3 shrink-0" />
                          {doc.uploadedByName || '—'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 shrink-0" />
                          {formatDate(doc.uploadedAt)}
                        </span>
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">{getTypeLabel(doc.type)}</span>
                      </div>

                      {/* Action buttons */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {(isPdf || isImg) && (
                          <button
                            onClick={() => handleViewDocument(doc)}
                            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                        )}
                        <button
                          onClick={() => handleDownload(doc)}
                          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                        {!doc.isRead && (
                          <button
                            onClick={() => handleMarkAsRead(doc.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 transition"
                            title="Mark as read"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Footer count ── */}
        {!isLoading && filteredDocs.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
            <FileText className="w-4 h-4" />
            <span>Showing {filteredDocs.length} of {documents.length} documents</span>
          </div>
        )}
      </div>

      {/* ── Document Viewer Modal ── */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-sm">
          {/* Toolbar */}
          <div className="flex items-center justify-between bg-gray-900 px-4 sm:px-6 py-3 text-white shadow-lg">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold">{viewingDoc.name}</h3>
                <p className="text-xs text-gray-400 hidden sm:block">
                  Uploaded by {viewingDoc.uploadedByName} · {formatDate(viewingDoc.uploadedAt)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleDownload(viewingDoc)}
                className="hidden sm:flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20 transition"
              >
                <Download className="h-4 w-4" />Download
              </button>
              <button onClick={() => handleDownload(viewingDoc)} className="sm:hidden rounded-lg bg-white/10 p-2 hover:bg-white/20">
                <Download className="h-4 w-4" />
              </button>
              <button
                onClick={() => setIsViewerFullscreen(!isViewerFullscreen)}
                className="rounded-lg bg-white/10 p-2 hover:bg-white/20 transition"
              >
                {isViewerFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button onClick={closeViewer} className="rounded-lg bg-white/10 p-2 hover:bg-red-500 transition">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {!viewUrl ? (
              <div className="flex h-full items-center justify-center">
                <div className="text-center text-white">
                  <RefreshCw className="mx-auto h-10 w-10 animate-spin text-indigo-400" />
                  <p className="mt-4 text-base">Loading document…</p>
                </div>
              </div>
            ) : viewingDoc.mimeType?.startsWith('image/') || ['JPG', 'JPEG', 'PNG'].includes(getFileExt(viewingDoc.filePath || viewingDoc.name)) ? (
              <div className="flex h-full items-center justify-center bg-black">
                <img src={viewUrl} alt={viewingDoc.name} className="max-h-full max-w-full object-contain" />
              </div>
            ) : (
              <iframe src={viewUrl} title={viewingDoc.name} className="h-full w-full bg-white border-0" />
            )}
          </div>

          {/* Acknowledge bar */}
          {!viewingDoc.isRead && (
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-4 sm:px-6 py-3 text-white">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <p className="text-sm font-medium">You've viewed this document. Mark it as read?</p>
                <button
                  onClick={() => {
                    handleMarkAsRead(viewingDoc.id);
                    setViewingDoc(prev => prev ? { ...prev, isRead: 1 } : null);
                  }}
                  className="flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-indigo-700 shadow hover:bg-indigo-50 transition shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Acknowledge & Mark as Read
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
