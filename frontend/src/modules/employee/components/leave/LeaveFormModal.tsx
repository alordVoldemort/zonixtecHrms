import { Upload } from 'lucide-react';
import { calculateLeaveDays } from '../../../../utils/leaveUtils';
import type { LeaveFormData } from '../../hooks/useLeave';
import type { LeaveType } from '../../../../types';

interface LeaveFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  formData: LeaveFormData;
  setFormData: React.Dispatch<React.SetStateAction<LeaveFormData>>;
  document: File | null;
  setDocument: React.Dispatch<React.SetStateAction<File | null>>;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  isSubmitting: boolean;
  error: string;
  minDateStr: string;
}

const LeaveFormModal = ({
  isOpen,
  onClose,
  formData,
  setFormData,
  document,
  setDocument,
  onSubmit,
  isSubmitting,
  error,
  minDateStr,
}: LeaveFormModalProps) => {
  if (!isOpen) return null;

  const leaveDays = calculateLeaveDays(formData.fromDate, formData.toDate, formData.isHalfDay);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 sticky top-0 bg-white">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Apply Leave</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Leave Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Leave Type</label>
            <select
              value={formData.leaveType}
              onChange={(e) => setFormData({ ...formData, leaveType: e.target.value as LeaveType })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
              required
            >
              <option value="">Select leave type</option>
              <option value="casual">Casual Leave (CL) - 1 per Month, no carry forward</option>
              <option value="sick">Sick Leave (SL) - 12 per year</option>
              <option value="unpaid">Leave Without Pay (LWP)</option>
            </select>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
              <input
                type="date"
                value={formData.fromDate}
                onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                min={formData.leaveType === 'sick' ? undefined : minDateStr}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
              <input
                type="date"
                value={formData.toDate}
                onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                min={formData.leaveType === 'sick' ? undefined : (formData.fromDate || minDateStr)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
                required
              />
            </div>
          </div>

          {/* Half Day */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isHalfDay}
                onChange={(e) => setFormData({ ...formData, isHalfDay: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm font-medium text-gray-700">Apply Half Day</span>
            </label>
            {formData.isHalfDay && (
              <select
                value={formData.halfDayType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    halfDayType: e.target.value as 'first_half' | 'second_half',
                  })
                }
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
              >
                <option value="">Select half</option>
                <option value="first_half">First Half</option>
                <option value="second_half">Second Half</option>
              </select>
            )}
          </div>

          {/* Days summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm">
            <span className="text-gray-700">Total Leave Days: </span>
            <strong className="text-slate-800">{leaveDays}</strong>
          </div>

          {/* Reason Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Reason Category</label>
            <select
              value={formData.reasonCategory}
              onChange={(e) => setFormData({ ...formData, reasonCategory: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
              required
            >
              <option value="">Select reason</option>
              <option value="personal">Personal</option>
              <option value="medical">Medical</option>
              <option value="family">Family</option>
              <option value="travel">Travel</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Reason for Leave</label>
            <textarea
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500"
              rows={3}
              required
              minLength={10}
              maxLength={500}
              placeholder="Please provide a detailed reason (minimum 10 characters)"
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.reason.length}/500 characters (min: 10)
            </p>
          </div>

          {/* Document */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Supporting Document (Optional)
            </label>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <Upload className="w-4 h-4" />
                <span className="text-sm">Upload File</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setDocument(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
              {document && <span className="text-sm text-gray-600">{document.name}</span>}
            </div>
            <p className="text-xs text-gray-500 mt-1">PDF, JPG, PNG (max 5MB)</p>
          </div>

          {/* Acknowledgement */}
          <label className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={formData.acknowledged}
              onChange={(e) => setFormData({ ...formData, acknowledged: e.target.checked })}
              className="w-4 h-4 mt-0.5 rounded border-gray-300"
            />
            <span className="text-sm text-gray-700">
              I acknowledge that I have read the leave policy and declare all information above is
              correct.
            </span>
          </label>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.acknowledged}
              className="flex-1 px-4 py-2.5 bg-slate-700 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium shadow-sm"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LeaveFormModal;
