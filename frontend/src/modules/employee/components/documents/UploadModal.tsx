import { FileText, Upload, X, CheckCircle2 } from 'lucide-react';
import { formatFileSize, getTypeLabel } from '../../../../utils/documentUtils';
import type { UploadFormState } from '../../hooks/useDocuments';

interface UploadModalProps {
  selectedDocType: string | null;
  uploadForm: UploadFormState;
  isUploading: boolean;
  uploadError: string;
  uploadSuccess: boolean;
  onFormChange: (form: UploadFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const UploadModal = ({
  selectedDocType,
  uploadForm,
  isUploading,
  uploadError,
  uploadSuccess,
  onFormChange,
  onSubmit,
  onClose,
}: UploadModalProps) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
    <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
      {/* Header */}
      <div className={`sticky top-0 flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 z-10 ${
        uploadSuccess
          ? 'bg-gradient-to-r from-green-500 to-emerald-600'
          : 'bg-gradient-to-r from-orange-500 to-amber-600'
      }`}>
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white">
            {uploadSuccess
              ? 'Uploaded Successfully!'
              : `Upload ${selectedDocType ? getTypeLabel(selectedDocType) : 'Document'}`}
          </h2>
          <p className="text-xs text-white/80 mt-0.5">
            {uploadSuccess ? 'Your document has been saved' : 'Choose file to upload'}
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 sm:p-2 hover:bg-white/20 transition"
        >
          <X className="h-5 w-5 text-white" />
        </button>
      </div>

      {uploadSuccess ? (
        /* ── Success state ── */
        <div className="flex flex-col items-center justify-center p-8 sm:p-12 gap-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
          </div>
          <div>
            <p className="text-lg font-bold text-gray-900">Document Uploaded!</p>
            <p className="text-sm text-gray-500 mt-1">
              Your {selectedDocType ? getTypeLabel(selectedDocType).toLowerCase() : 'document'} has been saved.
            </p>
            <p className="text-xs text-gray-400 mt-3">This window will close automatically…</p>
          </div>
        </div>
      ) : (
      <form onSubmit={onSubmit} className="space-y-4 sm:space-y-5 p-4 sm:p-6">
        {/* Doc type badge */}
        {selectedDocType && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex items-start gap-2">
            <FileText className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-orange-900">
                Document Type: {getTypeLabel(selectedDocType)}
              </p>
              <p className="text-orange-700 text-xs mt-0.5">
                This will be saved as your {getTypeLabel(selectedDocType).toLowerCase()}
              </p>
            </div>
          </div>
        )}

        {/* Error */}
        {uploadError && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {uploadError}
          </div>
        )}

        {/* File picker */}
        <div>
          <label className="mb-1 sm:mb-1.5 block text-sm font-medium text-gray-700">File *</label>
          <div className="rounded-lg border-2 border-dashed border-gray-300 p-4 sm:p-6 text-center hover:border-orange-300 transition">
            {uploadForm.file ? (
              <div className="flex items-center justify-center gap-2 sm:gap-3">
                <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-orange-500 shrink-0" />
                <div className="text-left min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                    {uploadForm.file.name}
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-500">
                    {formatFileSize(uploadForm.file.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onFormChange({ ...uploadForm, file: null })}
                  className="rounded p-1 hover:bg-gray-100 shrink-0"
                >
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              </div>
            ) : (
              <label className="cursor-pointer block">
                <Upload className="mx-auto h-8 w-8 sm:h-10 sm:w-10 text-gray-400" />
                <p className="mt-2 text-xs sm:text-sm font-medium text-gray-700">
                  Click to choose a file
                </p>
                <p className="mt-1 text-[10px] sm:text-xs text-gray-500">
                  PDF, DOC, DOCX, JPG, PNG (Max 5 MB)
                </p>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={e =>
                    onFormChange({ ...uploadForm, file: e.target.files?.[0] || null })
                  }
                />
              </label>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 sm:gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-gray-300 py-2.5 text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isUploading || !uploadForm.file}
            className="flex-1 rounded-lg bg-orange-500 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {isUploading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </form>
      )}
    </div>
  </div>
);

export default UploadModal;
