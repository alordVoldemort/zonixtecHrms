import type { Document } from '../types';

/* ── Date & size formatters ────────────────────────────── */

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return '';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/* ── File extension ────────────────────────────────────── */

export function getFileExt(name: string): string {
  return name.split('.').pop()?.toUpperCase() || 'FILE';
}

/* ── Type label map ────────────────────────────────────── */

const TYPE_LABELS: Record<string, string> = {
  aadhaar_card: 'Aadhaar Card',
  pan_card: 'PAN Card',
  uan_card: 'UAN Card',
  '10th_marksheet': '10th Marksheet',
  '12th_marksheet': '12th Marksheet',
  degree_marksheet: 'Degree Marksheet',
  semester_marksheet: 'Semester Marksheet',
  id_proof: 'ID Proof',
  address_proof: 'Address Proof',
  education_certificate: 'Education Certificate',
  offer_letter: 'Offer Letter',
  appointment_letter: 'Appointment Letter',
  increment_letter: 'Increment Letter',
  experience_letter: 'Experience Letter',
  relieving_letter: 'Relieving Letter',
  salary_slip: 'Salary Slip',
  tax_document: 'Tax Document',
  photograph: 'Photograph',
  signature: 'Signature',
  other: 'Other',
};

export function getTypeLabel(type: string): string {
  return (
    TYPE_LABELS[type] ||
    type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  );
}

/* ── Viewer error message ──────────────────────────────── */

export function getViewerErrorMessage(
  err: unknown,
): string {
  const e = err as { response?: { data?: unknown; status?: number } };
  if (
    e?.response?.data instanceof Blob ||
    e?.response?.status === 404
  ) {
    return 'Document file not found on server. Please contact HR.';
  }
  if (e?.response?.status === 403) {
    return 'You do not have permission to view this document.';
  }
  return 'Unable to load document. Please try downloading instead.';
}

/* ── Filter helper ─────────────────────────────────────── */

export function filterDocuments(
  docs: Document[],
  tab: 'company' | 'personal' | 'policy',
  query: string,
): Document[] {
  if (tab === 'personal') return docs;
  const q = query.toLowerCase();
  return docs.filter(d => d.name.toLowerCase().includes(q));
}
