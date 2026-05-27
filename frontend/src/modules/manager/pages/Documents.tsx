import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { documentService } from '../../../services';
import { FileText, Download, Folder, RefreshCw, Archive, ClipboardList, Shield, Calendar, User } from 'lucide-react';
import type { Document } from '../../../types';

type TabType = 'company' | 'personal' | 'policy';

const ManagerDocumentsPage = () => {
  const [activeTab, setActiveTab] = useState<TabType>('company');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
      // Failed to download document
    }
  };

  const getDocumentIcon = (_type: string) => {
    return <FileText className="h-8 w-8 text-purple-500" />;
  };

  const tabs = [
    { key: 'company' as TabType, label: 'Company Documents', icon: Folder, description: 'Official company documents' },
    { key: 'personal' as TabType, label: 'Personal Documents', icon: User, description: 'Your personal files' },
    { key: 'policy' as TabType, label: 'Policies & Guidelines', icon: ClipboardList, description: 'Company policies' },
  ];

  return (
    <DashboardLayout role="manager" title="Documents">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Documents & Files</h1>
            <p className="mt-1 text-purple-100">Access company documents, policies, and your personal files</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-col md:flex-row gap-3 md:gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`group relative overflow-hidden rounded-xl px-6 py-4 transition-all duration-300 ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-lg'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300 hover:shadow-md'
                }`}
              >
                <div className="relative flex items-center gap-3">
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">{tab.label}</p>
                    <p className={`text-xs ${isActive ? 'text-purple-100' : 'text-gray-500'} group-hover:text-gray-600`}>
                      {tab.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Documents Grid */}
        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <RefreshCw className="w-8 h-8 text-purple-600 mx-auto animate-spin mb-3" />
            <p className="text-gray-600 font-medium">Loading documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <Archive className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">No documents available</p>
          </div>
        ) : (
          <>
            {/* Documents Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Documents</p>
                    <p className="text-3xl font-bold text-purple-600 mt-2">{documents.length}</p>
                  </div>
                  <FileText className="h-8 w-8 text-purple-500 opacity-20" />
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Category</p>
                    <p className="text-3xl font-bold text-blue-600 mt-2 capitalize">{activeTab}</p>
                  </div>
                  <Folder className="h-8 w-8 text-blue-500 opacity-20" />
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Last Updated</p>
                    <p className="text-xl font-bold text-green-600 mt-2">
                      {documents.length > 0 
                        ? new Date(documents[0].uploadedAt).toLocaleDateString('en-IN')
                        : 'N/A'
                      }
                    </p>
                  </div>
                  <Calendar className="h-8 w-8 text-green-500 opacity-20" />
                </div>
              </div>
            </div>

            {/* Documents Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {documents.map((doc) => (
                <div 
                  key={doc.id} 
                  className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 p-6"
                >
                  <div className="absolute top-0 right-0 -mt-3 -mr-3 h-16 w-16 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-2xl"></div>
                  
                  <div className="relative flex flex-col h-full">
                    {/* Document Icon */}
                    <div className="p-3 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg w-fit mb-4">
                      {getDocumentIcon(doc.type)}
                    </div>

                    {/* Document Info */}
                    <div className="flex-1 mb-4">
                      <h3 className="font-bold text-gray-900 text-sm line-clamp-2 hover:line-clamp-none">
                        {doc.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
                        <span className="px-2 py-1 bg-gray-100 rounded text-gray-700 font-medium">
                          {doc.type.toUpperCase()}
                        </span>
                        <span className="text-gray-400">•</span>
                        <span>{new Date(doc.uploadedAt).toLocaleDateString('en-IN')}</span>
                      </div>
                    </div>

                    {/* Download Button */}
                    <button 
                      onClick={() => handleDownload(doc)}
                      className="w-full px-4 py-2 bg-gradient-to-r from-purple-50 to-purple-100 text-purple-700 rounded-lg hover:from-purple-100 hover:to-purple-200 transition-all font-semibold text-sm flex items-center justify-center gap-2 group/btn"
                    >
                      <Download className="h-4 w-4 group-hover/btn:translate-y-0.5 transition-transform" />
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Info Cards */}
        {activeTab === 'policy' && (
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl border border-green-200 p-6 flex items-start gap-4">
            <Shield className="h-6 w-6 text-green-700 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-green-900">Important Policy Information</p>
              <p className="text-sm text-green-800 mt-2">
                Please review all company policies carefully. These documents outline essential guidelines and procedures for your role. For any clarifications or questions, please contact HR at{' '}
                <a href="mailto:support@zonixtec.com" className="font-semibold underline hover:text-green-900 transition-colors">
                  support@zonixtec.com
                </a>
              </p>
            </div>
          </div>
        )}

        {activeTab === 'company' && (
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl border border-blue-200 p-6 flex items-start gap-4">
            <Archive className="h-6 w-6 text-blue-700 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-blue-900">Company Documents</p>
              <p className="text-sm text-blue-800 mt-2">
                Access official company documents including organizational policies, procedures, and guidelines. All documents are kept updated to reflect current company standards and regulations.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'personal' && (
          <div className="bg-gradient-to-r from-indigo-50 to-indigo-100 rounded-xl border border-indigo-200 p-6 flex items-start gap-4">
            <User className="h-6 w-6 text-indigo-700 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-indigo-900">Your Personal Documents</p>
              <p className="text-sm text-indigo-800 mt-2">
                Store and access your personal documents securely. This includes certifications, personal identification, and other files relevant to your employment. Keep these documents organized and up to date.
              </p>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ManagerDocumentsPage;
