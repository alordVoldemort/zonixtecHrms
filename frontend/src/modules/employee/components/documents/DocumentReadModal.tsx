import { useState, useEffect } from 'react';
import { documentService } from '../../../../services';
import { 
  Eye, 
  EyeOff, 
  Users, 
  CheckCircle2, 
  Clock, 
  TrendingUp,
  X
} from 'lucide-react';

interface ReadStats {
  document: {
    id: number;
    name: string;
    type: string;
    is_policy: number;
  };
  stats: {
    total_users: number;
    read_count: number;
    unread_count: number;
    read_percentage: number;
  };
  reads: Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    read_at: string | null;
    has_read: number;
  }>;
}

interface DocumentReadModalProps {
  documentId: number;
  documentName: string;
  onClose: () => void;
}

export const DocumentReadModal: React.FC<DocumentReadModalProps> = ({ 
  documentId, 
  documentName,
  onClose 
}) => {
  const [stats, setStats] = useState<ReadStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'read' | 'unread'>('all');

  useEffect(() => {
    fetchStats();
  }, [documentId]);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const response = await documentService.getReadStats(documentId);
      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch { /* fetch read stats failed */ } finally {
      setIsLoading(false);
    }
  };

  const filteredReads = stats?.reads.filter(read => {
    if (filter === 'read') return read.has_read === 1;
    if (filter === 'unread') return read.has_read === 0;
    return true;
  }) || [];

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Not read';
    return new Date(dateStr).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Document Read Status</h2>
            <p className="text-sm text-gray-600 mt-1">{documentName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Stats Summary */}
        {stats && (
          <div className="px-6 py-4 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-gray-200">
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">{stats.stats.total_users}</div>
                <div className="text-sm text-gray-600 flex items-center justify-center gap-1">
                  <Users className="h-4 w-4" />
                  Total Employees
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.stats.read_count}</div>
                <div className="text-sm text-gray-600 flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-4 w-4" />
                  Read
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{stats.stats.unread_count}</div>
                <div className="text-sm text-gray-600 flex items-center justify-center gap-1">
                  <Clock className="h-4 w-4" />
                  Unread
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{stats.stats.read_percentage}%</div>
                <div className="text-sm text-gray-600 flex items-center justify-center gap-1">
                  <TrendingUp className="h-4 w-4" />
                  Completion
                </div>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="mt-4">
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-600 transition-all duration-500"
                  style={{ width: `${stats.stats.read_percentage}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="px-6 py-3 border-b border-gray-200 flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              filter === 'all'
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All ({stats?.stats.total_users || 0})
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              filter === 'read'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Eye className="inline h-4 w-4 mr-1" />
            Read ({stats?.stats.read_count || 0})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              filter === 'unread'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <EyeOff className="inline h-4 w-4 mr-1" />
            Unread ({stats?.stats.unread_count || 0})
          </button>
        </div>

        {/* Employee List */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-500">Loading statistics...</p>
            </div>
          ) : filteredReads.length === 0 ? (
            <div className="text-center py-12">
              <EyeOff className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No employees in this category</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredReads.map((read) => (
                <div
                  key={read.id}
                  className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                    read.has_read
                      ? 'border-green-200 bg-green-50'
                      : 'border-orange-200 bg-orange-50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-full ${
                      read.has_read ? 'bg-green-100' : 'bg-orange-100'
                    }`}>
                      {read.has_read ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : (
                        <Clock className="h-5 w-5 text-orange-600" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{read.name}</div>
                      <div className="text-sm text-gray-600">{read.email}</div>
                      <div className="text-xs text-gray-500 capitalize">{read.role.replace('_', ' ')}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    {read.has_read ? (
                      <>
                        <div className="text-sm font-medium text-green-700">Read</div>
                        <div className="text-xs text-gray-600">{formatDate(read.read_at)}</div>
                      </>
                    ) : (
                      <div className="text-sm font-medium text-orange-700">Not Read Yet</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
