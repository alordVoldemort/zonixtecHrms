import { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { documentService } from '../services';
import {
  FileText,
  Download,
  Folder,
  Upload,
  Search,
  RefreshCw,
  File as FileIcon,
  Shield,
  X,
  Plus,
  Eye,
  BarChart3,
  Calendar,
  CheckCircle2,
  Image,
  Maximize2,
  Minimize2,
  Users,
  ChevronRight,
  ArrowLeft,
  Trash2,
  UserCircle,
} from 'lucide-react';
import type { Document } from '../../../types';
import { DocumentReadModal } from "../../../components/documents/DocumentReadModal";
import { getProfilePhotoUrl } from '../services/profileService';

type TabType = 'employee_docs' | 'policy' | 'personal';

export const HRDocuments: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('employee_docs');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadDocType, setUploadDocType] = useState('other');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showReadStatsModal, setShowReadStatsModal] = useState(false);
  const [selectedDocForStats, setSelectedDocForStats] = useState<Document | null>(null);
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [viewUrl, setViewUrl] = useState<string | null>(null);
  const [isViewerFullscreen, setIsViewerFullscreen] = useState(false);
  const [viewerVisible, setViewerVisible] = useState(false);

  // Employee Documents state
  const [employeesList, setEmployeesList] = useState<any[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [employeeDocs, setEmployeeDocs] = useState<Document[]>([]);
  const [isLoadingEmployeeDocs, setIsLoadingEmployeeDocs] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [isDeletingDoc, setIsDeletingDoc] = useState<number | null>(null);
  const [uploadEmployeeId, setUploadEmployeeId] = useState<string>('');

  // Personal Documents (view employee self-uploaded docs) state
  const [personalEmployeesList, setPersonalEmployeesList] = useState<any[]>([]);
  const [isLoadingPersonalEmployees, setIsLoadingPersonalEmployees] = useState(false);
  const [selectedPersonalEmployee, setSelectedPersonalEmployee] = useState<any | null>(null);
  const [personalEmployeeDocs, setPersonalEmployeeDocs] = useState<Document[]>([]);
  const [isLoadingPersonalDocs, setIsLoadingPersonalDocs] = useState(false);
  const [personalEmployeeSearch, setPersonalEmployeeSearch] = useState('');

  useEffect(() => {
    if (activeTab === 'employee_docs') {
      fetchEmployeesList();
    } else if (activeTab === 'personal') {
      fetchPersonalEmployeesList();
    } else {
      fetchDocuments();
    }
  }, [activeTab]);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const response = await documentService.getPolicies();
      if (response.success && response.data) {
        setDocuments(response.data);
      }
    } catch (error) {
      setError('Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployeesList = async () => {
    setIsLoadingEmployees(true);
    try {
      const response = await documentService.getEmployeesDocumentOverview();
      if (response.success && response.data) {
        setEmployeesList(response.data);
      }
    } catch (err) {
      setError('Failed to load employees list');
    } finally {
      setIsLoadingEmployees(false);
    }
  };

  const fetchEmployeeDocs = async (employeeId: number) => {
    setIsLoadingEmployeeDocs(true);
    try {
      const response = await documentService.getHRDocumentsForEmployee(employeeId);
      if (response.success && response.data) {
        setEmployeeDocs(response.data);
      }
    } catch (err) {
      setError('Failed to load employee documents');
    } finally {
      setIsLoadingEmployeeDocs(false);
    }
  };

  const handleSelectEmployee = (emp: any) => {
    setSelectedEmployee(emp);
    fetchEmployeeDocs(emp.id);
  };

  const fetchPersonalEmployeesList = async () => {
    setIsLoadingPersonalEmployees(true);
    try {
      const response = await documentService.getEmployeesPersonalDocsOverview();
      if (response.success && response.data) {
        setPersonalEmployeesList(response.data);
      }
    } catch (err) {
      setError('Failed to load employees list');
    } finally {
      setIsLoadingPersonalEmployees(false);
    }
  };

  const fetchPersonalEmployeeDocs = async (employeeId: number) => {
    setIsLoadingPersonalDocs(true);
    try {
      const response = await documentService.getPersonalDocsForEmployee(employeeId);
      if (response.success && response.data) {
        setPersonalEmployeeDocs(response.data);
      }
    } catch (err) {
      setError('Failed to load personal documents');
    } finally {
      setIsLoadingPersonalDocs(false);
    }
  };

  const handleSelectPersonalEmployee = (emp: any) => {
    setSelectedPersonalEmployee(emp);
    fetchPersonalEmployeeDocs(emp.id);
  };

  const handleDeleteDocument = async (docId: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    setIsDeletingDoc(docId);
    try {
      const response = await documentService.deleteDocument(docId);
      if (response.success) {
        setEmployeeDocs(prev => prev.filter(d => d.id !== docId));
        setEmployeesList(prev => prev.map(e =>
          e.id === selectedEmployee?.id
            ? { ...e, documentCount: Math.max(0, (parseInt(e.documentCount) || 1) - 1) }
            : e
        ));
        setSuccess('Document deleted successfully');
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch {
      setError('Failed to delete document');
    } finally {
      setIsDeletingDoc(null);
    }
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
    } catch (error) {
      setError('Failed to download document');
    }
  };

  const handleViewDocument = useCallback((doc: Document) => {
    setViewingDoc(doc);
    const url = documentService.getViewUrl(doc.id);
    setViewUrl(url);
    setTimeout(() => setViewerVisible(true), 10);
  }, []);

  const closeViewer = () => {
    setViewerVisible(false);
    setTimeout(() => {
      setViewingDoc(null);
      setViewUrl(null);
      setIsViewerFullscreen(false);
    }, 280);
  };

  const handleUpload = async () => {
    if (!uploadFile || !uploadName) {
      setError('Please provide document name and file');
      return;
    }

    setIsUploading(true);
    setError(null);
    try {
      if (activeTab === 'policy') {
        await documentService.uploadPolicy({
          category: uploadDocType,
          name: uploadName,
          file: uploadFile,
        });
        setSuccess('Policy uploaded successfully and is now visible to all employees');
      } else {
        const targetId = selectedEmployee ? selectedEmployee.id : parseInt(uploadEmployeeId);
        const targetEmp = selectedEmployee || employeesList.find(e => e.id === targetId);
        if (!targetId || !targetEmp) {
          setError('Please select an employee');
          setIsUploading(false);
          return;
        }
        await documentService.uploadEmployeeDocument({
          employeeId: targetId,
          category: uploadDocType,
          name: uploadName,
          file: uploadFile,
        });
        setSuccess(`Document uploaded for ${targetEmp.firstName} ${targetEmp.lastName}`);
        if (selectedEmployee) fetchEmployeeDocs(selectedEmployee.id);
        setEmployeesList(prev => prev.map(e =>
          e.id === targetId
            ? { ...e, documentCount: (parseInt(e.documentCount) || 0) + 1 }
            : e
        ));
      }
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadName('');
      setUploadDocType('other');
      setUploadEmployeeId('');
      if (activeTab === 'policy') fetchDocuments();
      setTimeout(() => setSuccess(null), 5000);
    } catch {
      setError('Failed to upload document. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(0)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  const getFileExt = (name: string) =>
    name.split('.').pop()?.toUpperCase() || 'FILE';

  const getTypeLabel = (type: string) =>
    type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  const filteredDocuments = documents.filter(doc =>
    doc.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const tabs = [
    { key: 'employee_docs' as TabType, label: 'Employee Documents', icon: Users, desc: 'Per-employee HR documents' },
    { key: 'policy' as TabType, label: 'Policies', icon: Shield, desc: 'Company policies & rules' },
    { key: 'personal' as TabType, label: 'Personal', icon: Folder, desc: 'View employee personal uploads' },
  ];

  return (
    <DashboardLayout role="hr_admin" title="Documents">
      <div className="flex flex-col gap-6">

        {/* ── Toast Messages ─────────────────────────────────── */}
        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-5 py-3 text-sm text-green-700 shadow-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="flex-1">{success}</span>
            <button onClick={() => setSuccess(null)} className="rounded p-1 hover:bg-green-100"><X className="h-4 w-4" /></button>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700 shadow-sm">
            <X className="h-5 w-5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button onClick={() => setError(null)} className="rounded p-1 hover:bg-red-100"><X className="h-4 w-4" /></button>
          </div>
        )}

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 p-6 sm:p-8 text-white shadow-xl">
          <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-white/5 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Document Management</h1>
              <p className="mt-1 text-sm sm:text-base text-orange-100 hidden sm:block">Upload and manage company documents, policies &amp; employee files</p>
            </div>
            {activeTab === 'policy' && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-medium transition-all shrink-0"
              >
                <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Upload Document</span>
                <span className="sm:hidden">Upload</span>
              </button>
            )}
            {activeTab === 'employee_docs' && !selectedEmployee && (
              <button
                onClick={() => { setUploadEmployeeId(''); setShowUploadModal(true); }}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-medium transition-all shrink-0"
              >
                <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="hidden sm:inline">Upload Employee Document</span>
                <span className="sm:hidden">Upload</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Tabs ───────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => { setActiveTab(tab.key); setSearchQuery(''); setSelectedEmployee(null); setEmployeeDocs([]); setSelectedPersonalEmployee(null); setPersonalEmployeeDocs([]); }}
                className={`relative flex items-center gap-3 rounded-xl border-2 p-3 sm:p-4 text-left transition-all ${
                  isActive
                    ? 'border-orange-500 bg-orange-50 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-orange-200 hover:bg-orange-50/30'
                }`}
              >
                <div className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg ${
                  isActive ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`text-sm sm:text-base font-semibold ${isActive ? 'text-orange-700' : 'text-gray-800'}`}>{tab.label}</div>
                  <div className="text-xs text-gray-500 truncate hidden sm:block">{tab.desc}</div>
                </div>
                {isActive && <span className="absolute right-3 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-orange-500" />}
              </button>
            );
          })}
        </div>

        {/* ── Employee Documents Tab Content ──────────────── */}
        {activeTab === 'employee_docs' && !selectedEmployee && (
          <>
            <div className="relative">
              <Search className="absolute left-3 sm:left-4 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search employees…"
                value={employeeSearch}
                onChange={e => setEmployeeSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 sm:py-3 pl-10 sm:pl-11 pr-3 sm:pr-4 text-xs sm:text-sm shadow-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200 transition"
              />
            </div>
            {isLoadingEmployees ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-gray-200 bg-white">
                <div className="text-center">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-orange-500" />
                  <p className="mt-3 text-gray-500">Loading employees…</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {employeesList
                  .filter(e => `${e.firstName} ${e.lastName}`.toLowerCase().includes(employeeSearch.toLowerCase()))
                  .map(emp => {
                    const isInactive = emp.status === 'inactive' || emp.status === 'terminated';
                    return (
                      <button
                        key={emp.id}
                        onClick={() => handleSelectEmployee(emp)}
                        className={`relative flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all hover:shadow-md ${
                          isInactive
                            ? 'border-gray-100 bg-gray-50 opacity-60 hover:border-gray-200'
                            : 'border-gray-100 bg-white hover:border-orange-200'
                        }`}
                      >
                        <div className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-bold text-lg overflow-hidden ${
                          isInactive ? 'bg-gray-200 text-gray-400' : 'bg-orange-100 text-orange-600'
                        }`}>
                          {emp.firstName?.charAt(0)}{emp.lastName?.charAt(0)}
                          {emp.profilePhoto && (
                            <img
                              src={getProfilePhotoUrl(emp.profilePhoto)!}
                              alt=""
                              className={`absolute inset-0 h-full w-full object-cover rounded-full ${isInactive ? 'grayscale' : ''}`}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className={`truncate font-semibold text-sm ${ isInactive ? 'text-gray-400' : 'text-gray-900'}`}>{emp.firstName} {emp.lastName}</h3>
                            {isInactive && <span className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase bg-gray-200 text-gray-500">{emp.status}</span>}
                          </div>
                          <p className="text-xs text-gray-400 truncate">{emp.designation || emp.role || 'Employee'}</p>
                          <p className={`text-xs font-medium mt-0.5 ${ isInactive ? 'text-gray-400' : 'text-orange-600'}`}>{parseInt(emp.documentCount) || 0} document{(parseInt(emp.documentCount) || 0) !== 1 ? 's' : ''}</p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-300 shrink-0" />
                      </button>
                    );
                  })}
                {employeesList.filter(e => `${e.firstName} ${e.lastName}`.toLowerCase().includes(employeeSearch.toLowerCase())).length === 0 && (
                  <div className="col-span-full rounded-xl border border-gray-200 bg-white p-12 text-center">
                    <UserCircle className="mx-auto h-12 w-12 text-gray-300" />
                    <p className="mt-3 text-sm text-gray-500">No employees found</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── Selected Employee Documents ────────────────────── */}
        {activeTab === 'employee_docs' && selectedEmployee && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => { setSelectedEmployee(null); setEmployeeDocs([]); }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition"
                >
                  <ArrowLeft className="h-4 w-4 text-gray-600" />
                </button>
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-orange-600 font-bold">
                  {selectedEmployee.firstName?.charAt(0)}{selectedEmployee.lastName?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedEmployee.firstName} {selectedEmployee.lastName}</h3>
                  <p className="text-xs text-gray-500">{selectedEmployee.designation || selectedEmployee.role || 'Employee'} · {selectedEmployee.email}</p>
                </div>
              </div>
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 transition shrink-0"
              >
                <Plus className="h-4 w-4" />
                Upload Document
              </button>
            </div>

            {isLoadingEmployeeDocs ? (
              <div className="flex h-48 items-center justify-center rounded-xl border border-gray-200 bg-white">
                <div className="text-center">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-orange-500" />
                  <p className="mt-3 text-gray-500">Loading documents…</p>
                </div>
              </div>
            ) : employeeDocs.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
                  <Folder className="h-8 w-8 text-orange-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">No Documents Yet</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  No documents have been uploaded for {selectedEmployee.firstName}. Click the button above to upload.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {employeeDocs.map((doc) => {
                  const ext = getFileExt(doc.filePath || doc.name);
                  const isPdf = ext === 'PDF' || doc.mimeType === 'application/pdf';
                  const isImg = ['JPG', 'JPEG', 'PNG', 'WEBP'].includes(ext) || (!!doc.mimeType && doc.mimeType.startsWith('image/'));
                  return (
                    <div
                      key={doc.id}
                      className="group flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border-2 border-gray-100 bg-white p-3 sm:p-4 transition-all hover:shadow-md hover:border-orange-100"
                    >
                      <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl ${
                          isPdf ? 'bg-red-50 text-red-500' : isImg ? 'bg-purple-50 text-purple-500' : 'bg-blue-50 text-blue-500'
                        }`}>
                          {isPdf ? <FileText className="h-6 w-6 sm:h-7 sm:w-7" /> : isImg ? <Image className="h-6 w-6 sm:h-7 sm:w-7" /> : <FileIcon className="h-6 w-6 sm:h-7 sm:w-7" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold text-sm sm:text-base text-gray-900">{doc.name}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs text-gray-500">
                            <span className="inline-flex items-center gap-1">
                              <span className={`inline-block rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase ${
                                isPdf ? 'bg-red-100 text-red-600' : isImg ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                              }`}>{ext}</span>
                              {formatFileSize(doc.fileSize)}
                            </span>
                            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(doc.uploadedAt || '')}</span>
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-medium text-gray-600">{getTypeLabel(doc.type)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:shrink-0 ml-auto">
                        {(isPdf || isImg) && (
                          <button onClick={() => handleViewDocument(doc)} className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 hover:shadow">
                            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline">View</span>
                          </button>
                        )}
                        <button onClick={() => handleDownload(doc)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:border-gray-300">
                          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline">Download</span>
                        </button>
                        <button
                          onClick={() => handleDeleteDocument(doc.id)}
                          disabled={isDeletingDoc === doc.id}
                          className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-red-600 transition hover:bg-red-50 hover:border-red-300 disabled:opacity-50"
                        >
                          {isDeletingDoc === doc.id ? <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" /> : <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── Personal Tab - Employee List ─────────────────── */}
        {activeTab === 'personal' && !selectedPersonalEmployee && (
          <>
            <div className="relative">
              <Search className="absolute left-3 sm:left-4 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search employees…"
                value={personalEmployeeSearch}
                onChange={e => setPersonalEmployeeSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 sm:py-3 pl-10 sm:pl-11 pr-3 sm:pr-4 text-xs sm:text-sm shadow-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200 transition"
              />
            </div>
            {isLoadingPersonalEmployees ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-gray-200 bg-white">
                <div className="text-center">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-orange-500" />
                  <p className="mt-3 text-gray-500">Loading employees…</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {personalEmployeesList
                  .filter(e => `${e.firstName} ${e.lastName}`.toLowerCase().includes(personalEmployeeSearch.toLowerCase()))
                  .map(emp => {
                    const isInactive = emp.status === 'inactive' || emp.status === 'terminated';
                    return (
                      <button
                        key={emp.id}
                        onClick={() => handleSelectPersonalEmployee(emp)}
                        className={`relative flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-all hover:shadow-md ${
                          isInactive
                            ? 'border-gray-100 bg-gray-50 opacity-60 hover:border-gray-200'
                            : 'border-gray-100 bg-white hover:border-orange-200'
                        }`}
                      >
                        <div className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-bold text-lg overflow-hidden ${
                          isInactive ? 'bg-gray-200 text-gray-400' : 'bg-orange-100 text-orange-600'
                        }`}>
                          {emp.firstName?.charAt(0)}{emp.lastName?.charAt(0)}
                          {emp.profilePhoto && (
                            <img
                              src={getProfilePhotoUrl(emp.profilePhoto)!}
                              alt=""
                              className={`absolute inset-0 h-full w-full object-cover rounded-full ${isInactive ? 'grayscale' : ''}`}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className={`truncate font-semibold text-sm ${ isInactive ? 'text-gray-400' : 'text-gray-900'}`}>{emp.firstName} {emp.lastName}</h3>
                            {isInactive && <span className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase bg-gray-200 text-gray-500">{emp.status}</span>}
                          </div>
                          <p className="text-xs text-gray-400 truncate">{emp.designation || emp.role || 'Employee'}</p>
                          <p className={`text-xs font-medium mt-0.5 ${ isInactive ? 'text-gray-400' : 'text-orange-600'}`}>{parseInt(emp.documentCount) || 0} personal doc{(parseInt(emp.documentCount) || 0) !== 1 ? 's' : ''}</p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-gray-300 shrink-0" />
                      </button>
                    );
                  })}
                {personalEmployeesList.filter(e => `${e.firstName} ${e.lastName}`.toLowerCase().includes(personalEmployeeSearch.toLowerCase())).length === 0 && (
                  <div className="col-span-full rounded-xl border border-gray-200 bg-white p-12 text-center">
                    <UserCircle className="mx-auto h-12 w-12 text-gray-300" />
                    <p className="mt-3 text-sm text-gray-500">No employees found</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── Personal Tab - Selected Employee Documents ────── */}
        {activeTab === 'personal' && selectedPersonalEmployee && (
          <>
            <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4">
              <button
                onClick={() => { setSelectedPersonalEmployee(null); setPersonalEmployeeDocs([]); }}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition"
              >
                <ArrowLeft className="h-4 w-4 text-gray-600" />
              </button>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-orange-600 font-bold">
                {selectedPersonalEmployee.firstName?.charAt(0)}{selectedPersonalEmployee.lastName?.charAt(0)}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{selectedPersonalEmployee.firstName} {selectedPersonalEmployee.lastName}</h3>
                <p className="text-xs text-gray-500">{selectedPersonalEmployee.designation || selectedPersonalEmployee.role || 'Employee'} · {selectedPersonalEmployee.email}</p>
              </div>
            </div>

            {isLoadingPersonalDocs ? (
              <div className="flex h-48 items-center justify-center rounded-xl border border-gray-200 bg-white">
                <div className="text-center">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-orange-500" />
                  <p className="mt-3 text-gray-500">Loading documents…</p>
                </div>
              </div>
            ) : personalEmployeeDocs.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50">
                  <Folder className="h-8 w-8 text-orange-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">No Personal Documents</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  {selectedPersonalEmployee.firstName} has not uploaded any personal documents yet.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {personalEmployeeDocs.map((doc) => {
                  const ext = getFileExt(doc.filePath || doc.name);
                  const isPdf = ext === 'PDF' || doc.mimeType === 'application/pdf';
                  const isImg = ['JPG', 'JPEG', 'PNG', 'WEBP'].includes(ext) || (!!doc.mimeType && doc.mimeType.startsWith('image/'));
                  return (
                    <div
                      key={doc.id}
                      className="group flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border-2 border-gray-100 bg-white p-3 sm:p-4 transition-all hover:shadow-md hover:border-orange-100"
                    >
                      <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl ${
                          isPdf ? 'bg-red-50 text-red-500' : isImg ? 'bg-purple-50 text-purple-500' : 'bg-blue-50 text-blue-500'
                        }`}>
                          {isPdf ? <FileText className="h-6 w-6 sm:h-7 sm:w-7" /> : isImg ? <Image className="h-6 w-6 sm:h-7 sm:w-7" /> : <FileIcon className="h-6 w-6 sm:h-7 sm:w-7" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold text-sm sm:text-base text-gray-900">{doc.name}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs text-gray-500">
                            <span className="inline-flex items-center gap-1">
                              <span className={`inline-block rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase ${
                                isPdf ? 'bg-red-100 text-red-600' : isImg ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                              }`}>{ext}</span>
                              {formatFileSize(doc.fileSize)}
                            </span>
                            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(doc.uploadedAt || '')}</span>
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-medium text-gray-600">{getTypeLabel(doc.type)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:shrink-0 ml-auto">
                        {(isPdf || isImg) && (
                          <button onClick={() => handleViewDocument(doc)} className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 hover:shadow">
                            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline">View</span>
                          </button>
                        )}
                        <button onClick={() => handleDownload(doc)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:border-gray-300">
                          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline">Download</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── Search (Policy tab only) ──────────────────────── */}
        {activeTab === 'policy' && (
          <div className="relative">
            <Search className="absolute left-3 sm:left-4 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search documents…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 sm:py-3 pl-10 sm:pl-11 pr-3 sm:pr-4 text-xs sm:text-sm shadow-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200 transition"
            />
          </div>
        )}

        {/* ── Document List (Policy tab only) ────────────────── */}
        {activeTab === 'policy' && (
          <>
            {isLoading ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-gray-200 bg-white">
                <div className="text-center">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-orange-500" />
                  <p className="mt-3 text-gray-500">Loading documents…</p>
                </div>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white p-16 text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-orange-50">
                  <Folder className="h-10 w-10 text-orange-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">No Documents Found</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  {searchQuery ? 'No documents match your search.' : 'No documents available in this category.'}
                </p>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 transition"
                >
                  <Plus className="h-4 w-4" />
                  Upload Document
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDocuments.map((doc) => {
                  const ext = getFileExt(doc.filePath || doc.name);
                  const isPdf = ext === 'PDF' || doc.mimeType === 'application/pdf';
                  const isImg = ['JPG', 'JPEG', 'PNG', 'WEBP'].includes(ext) || (!!doc.mimeType && doc.mimeType.startsWith('image/'));
                  return (
                    <div
                      key={doc.id}
                      className="group flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border-2 border-gray-100 bg-white p-3 sm:p-4 transition-all hover:shadow-md hover:border-orange-100"
                    >
                      <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl ${
                          isPdf ? 'bg-red-50 text-red-500' : isImg ? 'bg-purple-50 text-purple-500' : 'bg-blue-50 text-blue-500'
                        }`}>
                          {isPdf ? <FileText className="h-6 w-6 sm:h-7 sm:w-7" /> : isImg ? <Image className="h-6 w-6 sm:h-7 sm:w-7" /> : <FileIcon className="h-6 w-6 sm:h-7 sm:w-7" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold text-sm sm:text-base text-gray-900">{doc.name}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs text-gray-500">
                            <span className="inline-flex items-center gap-1">
                              <span className={`inline-block rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase ${
                                isPdf ? 'bg-red-100 text-red-600' : isImg ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                              }`}>{ext}</span>
                              {formatFileSize(doc.fileSize)}
                            </span>
                            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(doc.uploadedAt || '')}</span>
                            <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-medium text-gray-600">{getTypeLabel(doc.type)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:shrink-0 ml-auto">
                        {(isPdf || isImg) && (
                          <button onClick={() => handleViewDocument(doc)} className="flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 hover:shadow">
                            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline">View</span>
                          </button>
                        )}
                        <button onClick={() => handleDownload(doc)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:border-gray-300">
                          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline">Download</span>
                        </button>
                        {activeTab === 'policy' && (
                          <button
                            onClick={() => { setSelectedDocForStats(doc); setShowReadStatsModal(true); }}
                            className="rounded-lg border border-gray-200 p-1.5 sm:p-2 text-gray-400 transition hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200"
                            title="View read statistics"
                          >
                            <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── Document Viewer Modal ──────────────────────────── */}
        {viewingDoc && (
          <div className={`fixed inset-0 z-50 flex flex-col transition-all duration-300 ${viewerVisible ? 'bg-black/70 backdrop-blur-sm' : 'bg-black/0'}`}>
            <div className={`flex flex-col h-full transition-all duration-300 ${viewerVisible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
            <div className="flex items-center justify-between bg-gray-900 px-3 sm:px-6 py-2 sm:py-3 text-white shadow-lg">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xs sm:text-sm font-semibold">{viewingDoc.name}</h3>
                  <p className="text-[10px] sm:text-xs text-gray-400 hidden sm:block">
                    {formatDate(viewingDoc.uploadedAt || '')} · {formatFileSize(viewingDoc.fileSize)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                {/* Mobile: Show download icon only */}
                <button
                  onClick={() => handleDownload(viewingDoc)}
                  className="sm:hidden rounded-lg bg-white/10 p-2 hover:bg-white/20 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                {/* Desktop: Show download with label */}
                <button
                  onClick={() => handleDownload(viewingDoc)}
                  className="hidden sm:flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20 transition"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button
                  onClick={() => setIsViewerFullscreen(!isViewerFullscreen)}
                  className="rounded-lg bg-white/10 p-1.5 sm:p-2 hover:bg-white/20 transition"
                >
                  {isViewerFullscreen ? <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                </button>
                <button onClick={closeViewer} className="rounded-lg bg-white/10 p-1.5 sm:p-2 hover:bg-red-500 transition">
                  <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              {!viewUrl ? (
                <div className="flex h-full items-center justify-center">
                  <div className="text-center text-white">
                    <RefreshCw className="mx-auto h-10 w-10 animate-spin text-orange-400" />
                    <p className="mt-4 text-lg">Loading document…</p>
                  </div>
                </div>
              ) : (
                <div className="h-full w-full">
                  {viewingDoc.mimeType?.startsWith('image/') ||
                    ['JPG', 'JPEG', 'PNG', 'WEBP'].includes(getFileExt(viewingDoc.filePath || viewingDoc.name)) ? (
                    <div className="flex h-full items-center justify-center bg-black">
                      <img src={viewUrl} alt={viewingDoc.name} className="max-h-full max-w-full object-contain transition-all duration-500 scale-100" />
                    </div>
                  ) : (
                    <iframe src={viewUrl} title={viewingDoc.name} className="h-full w-full bg-white border-0" />
                  )}
                </div>
              )}
            </div>
            </div>
          </div>
        )}

        {/* ── Upload Modal ───────────────────────────────────── */}
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowUploadModal(false)} />
            <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4">
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Upload {activeTab === 'policy' ? 'Policy' : 'Employee Document'}
                </h2>
                <button onClick={() => setShowUploadModal(false)} className="rounded-lg p-1.5 sm:p-2 hover:bg-gray-100">
                  <X className="h-4 w-4 sm:h-5 sm:w-5 text-gray-500" />
                </button>
              </div>
              <div className="space-y-4 sm:space-y-5 p-4 sm:p-6">
                {/* Employee selector - only when uploading from employee_docs tab without a selected employee */}
                {activeTab === 'employee_docs' && !selectedEmployee && (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">Select Employee *</label>
                    <select
                      value={uploadEmployeeId}
                      onChange={e => setUploadEmployeeId(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                    >
                      <option value="">Choose an employee…</option>
                      {employeesList.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} — {emp.designation || emp.role || 'Employee'}</option>
                      ))}
                    </select>
                  </div>
                )}
                {activeTab === 'employee_docs' && selectedEmployee && (
                  <div className="flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-700">
                    <UserCircle className="h-4 w-4 shrink-0" />
                    Uploading for <strong>{selectedEmployee.firstName} {selectedEmployee.lastName}</strong>
                  </div>
                )}
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Document Name *</label>
                  <input
                    type="text"
                    value={uploadName}
                    onChange={e => setUploadName(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                    placeholder={activeTab === 'policy' ? 'e.g., Leave Policy 2026' : 'e.g., Company Handbook'}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Document Type *</label>
                  <select
                    value={uploadDocType}
                    onChange={e => setUploadDocType(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                  >
                    <option value="other">Other</option>
                    <option value="offer_letter">Offer Letter</option>
                    <option value="appointment_letter">Appointment Letter</option>
                    <option value="increment_letter">Increment Letter</option>
                    <option value="experience_letter">Experience Letter</option>
                    <option value="relieving_letter">Relieving Letter</option>
                    <option value="salary_slip">Salary Slip</option>
                    <option value="tax_document">Tax Document</option>
                    <option value="id_proof">ID Proof</option>
                    <option value="address_proof">Address Proof</option>
                    <option value="education_certificate">Education Certificate</option>
                  </select>
                  {activeTab === 'policy' && (
                    <p className="mt-1 text-xs text-orange-600">⚡ This policy will be visible to all employees</p>
                  )}
                  {activeTab === 'employee_docs' && (
                    <p className="mt-1 text-xs text-orange-600">⚡ This document will only be visible to the selected employee</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">File *</label>
                  <div className="rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-orange-300 transition">
                    {uploadFile ? (
                      <div className="flex items-center justify-center gap-3">
                        <FileText className="h-8 w-8 text-orange-500" />
                        <div className="text-left">
                          <p className="text-sm font-medium text-gray-900">{uploadFile.name}</p>
                          <p className="text-xs text-gray-500">{formatFileSize(uploadFile.size)}</p>
                        </div>
                        <button onClick={() => setUploadFile(null)} className="rounded p-1 hover:bg-gray-100">
                          <X className="h-4 w-4 text-gray-400" />
                        </button>
                      </div>
                    ) : (
                      <label className="cursor-pointer">
                        <Upload className="mx-auto h-10 w-10 text-gray-400" />
                        <p className="mt-2 text-sm text-gray-600">Click to upload or drag and drop</p>
                        <p className="mt-1 text-xs text-gray-400">PDF, DOC, DOCX, JPG, PNG up to 5 MB</p>
                        <input
                          type="file"
                          className="hidden"
                          onChange={e => setUploadFile(e.target.files?.[0] || null)}
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        />
                      </label>
                    )}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowUploadModal(false)}
                    className="flex-1 rounded-lg border border-gray-300 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpload}
                    disabled={!uploadFile || !uploadName || isUploading || (activeTab === 'employee_docs' && !selectedEmployee && !uploadEmployeeId)}
                    className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-orange-500 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 transition"
                  >
                    {isUploading && <RefreshCw className="h-4 w-4 animate-spin" />}
                    {isUploading ? 'Uploading…' : 'Upload'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Read Stats Modal ───────────────────────────────── */}
        {showReadStatsModal && selectedDocForStats && (
          <DocumentReadModal
            documentId={selectedDocForStats.id}
            documentName={selectedDocForStats.name}
            onClose={() => {
              setShowReadStatsModal(false);
              setSelectedDocForStats(null);
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default HRDocuments;
