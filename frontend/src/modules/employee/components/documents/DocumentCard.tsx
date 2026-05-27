import {
  FileText,
  Download,
  User,
  Calendar,
  CheckCircle2,
  Circle,
  Eye,
  File as FileIcon,
  Image,
} from 'lucide-react';
import { formatDate, formatFileSize, getFileExt, getTypeLabel } from '../../../../utils/documentUtils';
import type { Document } from '../../../../types';

interface DocumentCardProps {
  doc: Document;
  activeTab: 'company' | 'personal' | 'policy';
  onView: (doc: Document) => void;
  onDownload: (doc: Document) => void;
  onMarkRead: (id: number) => void;
}

const DocumentCard = ({ doc, activeTab, onView, onDownload, onMarkRead }: DocumentCardProps) => {
  const ext   = getFileExt(doc.filePath || doc.name);
  const isPdf = ext === 'PDF';
  const isImg = ['JPG', 'JPEG', 'PNG'].includes(ext);

  return (
    <div
      className={`group flex flex-col gap-3 rounded-xl border-2 bg-white p-3 sm:p-4 transition-all hover:shadow-md ${
        doc.isRead ? 'border-gray-100' : 'border-orange-200 bg-orange-50/30'
      }`}
    >
      {/* Top row: Icon + Info */}
      <div className="flex items-start gap-3">
        {/* File icon */}
        <div className={`flex h-10 w-10 sm:h-12 sm:w-12 md:h-14 md:w-14 shrink-0 items-center justify-center rounded-xl ${
          isPdf ? 'bg-red-50 text-red-500'
            : isImg ? 'bg-purple-50 text-purple-500'
            : 'bg-blue-50 text-blue-500'
        }`}>
          {isPdf
            ? <FileText className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7" />
            : isImg
            ? <Image className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7" />
            : <FileIcon className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7" />}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start sm:items-center gap-1.5 sm:gap-2 flex-wrap">
            <h3 className="font-semibold text-sm sm:text-base text-gray-900 break-words line-clamp-2 sm:line-clamp-1">
              {doc.name}
            </h3>
            {!doc.isRead && activeTab !== 'personal' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-bold uppercase tracking-wide text-orange-700 animate-pulse shrink-0">
                <Circle className="h-1.5 w-1.5 sm:h-2 sm:w-2 fill-orange-500 text-orange-500" />
                New
              </span>
            )}
            {doc.isRead === 1 && activeTab !== 'personal' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-semibold text-green-700 shrink-0">
                <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                Read
              </span>
            )}
          </div>

          {/* Metadata */}
          <div className="mt-1.5 sm:mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-x-3 md:gap-x-4 text-[10px] sm:text-[11px] md:text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <span className={`inline-block rounded px-1 sm:px-1.5 py-0.5 text-[8px] sm:text-[10px] font-bold uppercase ${
                isPdf ? 'bg-red-100 text-red-600'
                  : isImg ? 'bg-purple-100 text-purple-600'
                  : 'bg-blue-100 text-blue-600'
              }`}>{ext}</span>
              <span>{formatFileSize(doc.fileSize)}</span>
            </span>
            <span className="flex items-center gap-1">
              <User className="h-3 w-3 shrink-0" />
              <span className="truncate max-w-[120px] sm:max-w-[150px] md:max-w-none">
                {doc.uploadedByName || '—'}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" />
              <span>{formatDate(doc.uploadedAt)}</span>
            </span>
            <span className="rounded bg-gray-100 px-1 sm:px-1.5 py-0.5 text-[8px] sm:text-[10px] font-medium text-gray-600 w-fit">
              {getTypeLabel(doc.type)}
            </span>
            {doc.isRead === 1 && doc.readAt && (
              <span className="hidden lg:flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-3 w-3" />
                Read {formatDate(doc.readAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
        {(isPdf || isImg) && (
          <button
            onClick={() => onView(doc)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 hover:shadow"
          >
            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>View</span>
          </button>
        )}
        <button
          onClick={() => onDownload(doc)}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:border-gray-300"
        >
          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>Download</span>
        </button>
        {!doc.isRead && activeTab !== 'personal' && (
          <button
            onClick={() => onMarkRead(doc.id)}
            className="rounded-lg border border-gray-200 p-2 text-gray-400 transition hover:bg-green-50 hover:text-green-600 hover:border-green-200"
            title="Mark as read"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default DocumentCard;
