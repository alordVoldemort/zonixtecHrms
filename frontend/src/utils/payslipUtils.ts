import { API_BASE_URL } from '../config/constants';

// ─── Domain Type ─────────────────────────────────────────────────────────────

export interface PayslipData {
  id: number;
  month: number;
  year: number;
  working_days: number;
  present_days: number;
  leave_days: number;
  casual_leaves_used?: number;
  lop_days?: number;
  late_marks?: number;
  late_penalty?: string;
  absent_days?: number;
  half_day_count?: number;
  lop_breakdown?: {
    from_leaves: number;
    from_absent: number;
    from_half_day_req: number;
    from_half_day_att: number;
    from_late_penalty: number;
  };
  annual_ctc?: number;
  basic_salary: number;
  hra: number;
  telephonic_allowance?: number;
  medical_allowance?: number;
  conveyance_allowance?: number;
  special_allowance: number;
  gross_salary: number;
  per_day_salary?: number;
  pf_deduction: number;
  employer_pf?: number;
  professional_tax?: number;
  leave_deduction?: number;
  total_deduction: number;
  net_salary: number;
  status: 'draft' | 'generated' | 'paid';
  generated_at?: string;
  paid_at?: string;
  is_estimated?: boolean;
}

// ─── Dropdown Option Type ─────────────────────────────────────────────────────

export interface SelectOption {
  value: string;
  label: string;
}

// ─── Status Badge Config ──────────────────────────────────────────────────────

export interface StatusBadgeConfig {
  variant: 'warning' | 'info' | 'success';
  label: string;
}

const STATUS_BADGE_MAP: Record<string, StatusBadgeConfig> = {
  draft: { variant: 'warning', label: 'Draft' },
  generated: { variant: 'info', label: 'Generated' },
  paid: { variant: 'success', label: 'Paid' },
};

export function getStatusBadgeConfig(
  status: string,
  isEstimated?: boolean,
): StatusBadgeConfig {
  if (isEstimated) return { variant: 'warning', label: 'Estimated' };
  return STATUS_BADGE_MAP[status] ?? { variant: 'warning', label: 'Pending' };
}

// ─── Month / Year Options ─────────────────────────────────────────────────────

export const MONTHS: SelectOption[] = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export function getYearOptions(baseYear: number): SelectOption[] {
  return Array.from({ length: 5 }, (_, i) => ({
    value: String(baseYear - 2 + i),
    label: String(baseYear - 2 + i),
  }));
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function getMonthName(month: number): string {
  return MONTHS[month - 1]?.label ?? '';
}

// ─── Salary Calculations ──────────────────────────────────────────────────────

export function getGrossSalary(payslip: PayslipData): number {
  if (payslip.gross_salary) return payslip.gross_salary;
  return (
    (payslip.basic_salary ?? 0) +
    (payslip.hra ?? 0) +
    (payslip.telephonic_allowance ?? 0) +
    (payslip.medical_allowance ?? 0) +
    (payslip.conveyance_allowance ?? 0) +
    (payslip.special_allowance ?? 0)
  );
}

export function getTotalDeductions(payslip: PayslipData): number {
  if (payslip.total_deduction) return payslip.total_deduction;
  return (
    (payslip.pf_deduction ?? 0) +
    (payslip.professional_tax ?? 0) +
    (payslip.leave_deduction ?? 0)
  );
}

// ─── Download URL ─────────────────────────────────────────────────────────────

export function buildPayslipDownloadUrl(payslipId: number): string {
  const token = localStorage.getItem('auth_token') ?? '';
  return `${API_BASE_URL}/payroll/${payslipId}/download?token=${token}`;
}

// ─── Number to Words ──────────────────────────────────────────────────────────

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen',
  'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

export function numberToWords(num: number): string {
  if (num === 0) return 'Zero';

  const convert = (n: number): string => {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
    if (n < 1_000) return ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 100_000) return convert(Math.floor(n / 1_000)) + ' Thousand' + (n % 1_000 ? ' ' + convert(n % 1_000) : '');
    if (n < 10_000_000) return convert(Math.floor(n / 100_000)) + ' Lakh' + (n % 100_000 ? ' ' + convert(n % 100_000) : '');
    return convert(Math.floor(n / 10_000_000)) + ' Crore' + (n % 10_000_000 ? ' ' + convert(n % 10_000_000) : '');
  };

  return convert(Math.round(num));
}
