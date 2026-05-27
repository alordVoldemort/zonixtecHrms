import { Upload } from 'lucide-react';
import { Modal, Button, Input, Select } from '../../../../components/ui';
import type { TicketFormData } from '../../hooks/useHelp';
import type { TicketCategory } from '../../../../types';
import { TICKET_CATEGORY_OPTIONS } from '../../../../utils/helpUtils';

interface CreateTicketModalProps {
  isOpen: boolean;
  formData: TicketFormData;
  attachment: File | null;
  isSubmitting: boolean;
  error: string | null;
  setFormData: React.Dispatch<React.SetStateAction<TicketFormData>>;
  setAttachment: React.Dispatch<React.SetStateAction<File | null>>;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
}

const CreateTicketModal = ({
  isOpen,
  formData,
  attachment,
  isSubmitting,
  setFormData,
  setAttachment,
  onSubmit,
  onClose,
}: CreateTicketModalProps) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Raise Support Ticket" size="lg">
    <form onSubmit={onSubmit} className="space-y-4">
      <Select
        label="Category"
        value={formData.category}
        onChange={(e) =>
          setFormData((prev) => ({ ...prev, category: e.target.value as TicketCategory }))
        }
        options={TICKET_CATEGORY_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
        placeholder="Select category"
        required
      />

      <Input
        label="Subject"
        value={formData.subject}
        onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
        placeholder="Brief description of your issue"
        maxLength={100}
        required
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          rows={4}
          placeholder="Provide detailed explanation of your issue (min 10 characters)..."
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Attachment (Optional)
        </label>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
            <Upload className="h-4 w-4" />
            <span className="text-sm">Upload File</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
          {attachment && <span className="text-sm text-gray-600">{attachment.name}</span>}
        </div>
        <p className="text-xs text-gray-500 mt-1">JPG, PNG, PDF (max 5MB)</p>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting} className="flex-1 bg-red-600 hover:bg-red-700">
          Raise Ticket
        </Button>
      </div>
    </form>
  </Modal>
);

export default CreateTicketModal;
