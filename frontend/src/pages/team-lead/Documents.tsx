import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { documentService } from '../../services';
import { FileText, Download, Folder, RefreshCw, File, Calendar, User, Upload } from 'lucide-react';
import type { Document } from '../../types';

type TabType = 'company' | 'personal' | 'policy';

const TeamLeadDocumentsPage = () => {
  const [activeTab, setActiveTab] = useState<TabType>('company');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    name: '',
    category: 'id_proof' as const,
    file: null as File | null,
  });

  useEffect(() => {
    fetchDocuments();
  }, [activeTab]);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      let response;
      if (activeTab === 'company') {
        response = await documentService.getCompanyDocuments();
      } else if (activeTab === 'policy') {
        response = await documentService.getPolicies();
      } else {
        response = await documentService.getMyDocuments();
      }

      if (response.success && response.data) {
        setDocuments(response.data);
      }
    } catch (error) {
      // Failed to fetch documents
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.file || !uploadForm.name) return;

    setIsUploading(true);
    try {
      const response = await documentService.uploadDocument({
        category: uploadForm.category,
        name: uploadForm.name,
        file: uploadForm.file,
      });

      if (response.success) {
        setShowUploadModal(false);
        setUploadForm({ name: '', category: 'id_proof', file: null });
        fetchDocuments();
      }
    } catch (error) {
      alert('Failed to upload document. Please try again.');
    } finally {
      setIsUploading(false);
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
      alert('Failed to download document. Please try again.');
    }
  };

  const getDocumentIcon = (type: string) => {
    const iconClass = 'h-8 w-8';
    switch (type) {
      case 'offer_letter':
      case 'appointment_letter':
        return <FileText className={`${iconClass} text-blue-500`} />;
      case 'salary_slip':
        return <FileText className={`${iconClass} text-green-500`} />;
      case 'id_proof':
      case 'address_proof':
        return <File className={`${iconClass} text-purple-500`} />;
      case 'education_certificate':
        return <FileText className={`${iconClass} text-indigo-500`} />;
      default:
        return <FileText className={`${iconClass} text-gray-500`} />;
    }
  };

  const formatDocumentType = (type: string) => {
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const tabs = [
    { key: 'company' as TabType, label: 'Company Documents', icon: Folder },
    { key: 'personal' as TabType, label: 'My Documents', icon: FileText },
    { key: 'policy' as TabType, label: 'Policies & Guidelines', icon: File },
  ];

  const documentCategories = [
    { value: 'id_proof', label: 'ID Proof' },
    { value: 'address_proof', label: 'Address Proof' },
    { value: 'education_certificate', label: 'Education Certificate' },
    { value: 'tax_document', label: 'Tax Document' },
    { value: 'other', label: 'Other' },
  ];

  return (
    <DashboardLayout role="team_lead" title="Documents">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-amber-700 to-orange-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Documents</h1>
              <p className="mt-1 text-amber-100">Access company documents, policies, and your personal files</p>
            </div>
            {activeTab === 'personal' && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white text-amber-600 rounded-lg hover:bg-amber-50 transition-colors font-medium"
              >
                <Upload className="h-4 w-4" />
                Upload Document
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Documents Grid */}
        {isLoading ? (
          <div className="bg-white rounded-lg border border-gray-100 p-8 text-center">
            <RefreshCw className="w-8 h-8 text-gray-400 mx-auto animate-spin mb-3" />
            <p className="text-gray-500">Loading documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-100 p-12 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 font-medium mb-1">No documents available</p>
            <p className="text-sm text-gray-500">
              {activeTab === 'personal' 
                ? 'Upload your first document using the button above'
                : 'Documents will appear here when uploaded by HR'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <div 
                key={doc.id} 
                className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm hover:shadow-md hover:border-amber-300 transition-all group"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="p-3 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg flex-shrink-0 group-hover:from-amber-100 group-hover:to-orange-100 transition-colors">
                    {getDocumentIcon(doc.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate mb-1">{doc.name}</h3>
                    <p className="text-xs font-medium text-amber-600 uppercase tracking-wide">
                      {formatDocumentType(doc.type)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 mb-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="h-3.5 w-3.5 text-gray-400" />
                    <span className="text-xs">
                      {new Date(doc.uploadedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  {doc.uploadedByName && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <User className="h-3.5 w-3.5 text-gray-400" />
                      <span className="text-xs">Uploaded by {doc.uploadedByName}</span>
                    </div>
                  )}
                  {doc.fileSize && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <File className="h-3.5 w-3.5 text-gray-400" />
                      <span className="text-xs">{formatFileSize(doc.fileSize)}</span>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => handleDownload(doc)}
                  className="w-full px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-lg hover:from-amber-600 hover:to-amber-700 transition-all text-sm font-medium flex items-center justify-center gap-2 shadow-sm"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Info Card for Policy Tab */}
        {activeTab === 'policy' && (
          <div className="bg-amber-50 rounded-lg border border-amber-200 p-4 flex items-start gap-3">
            <FileText className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800">Important</p>
              <p className="text-sm text-amber-700 mt-1">
                Please read all company policies carefully. For any clarifications, contact HR.
              </p>
            </div>
          </div>
        )}

        {/* Stats Card */}
        {!isLoading && documents.length > 0 && (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900">Total Documents</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{documents.length}</p>
              </div>
              <Folder className="h-12 w-12 text-blue-300" />
            </div>
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Upload Document</h2>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Name *
                </label>
                <input
                  type="text"
                  value={uploadForm.name}
                  onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  placeholder="e.g., Aadhar Card"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Category *
                </label>
                <select
                  value={uploadForm.category}
                  onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  required
                >
                  {documentCategories.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Choose File *
                </label>
                <input
                  type="file"
                  onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Accepted formats: PDF, JPG, PNG, DOC, DOCX (Max 5MB)
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadForm({ name: '', category: 'id_proof', file: null });
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  disabled={isUploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-lg hover:from-amber-600 hover:to-amber-700 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isUploading}
                >
                  {isUploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default TeamLeadDocumentsPage;
