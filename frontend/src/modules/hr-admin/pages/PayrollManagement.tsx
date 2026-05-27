import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { DashboardLayout } from '../../../components/layout';
import { Badge } from '../../../components/ui';
import { getProfilePhotoUrl } from '../services/profileService';
import api from '../../../services/api';
import { 
  Download,
  FileText,
  Eye,
  Search,
  RefreshCw,
  XCircle,
  TrendingUp,
  ArrowUpRight,
  CheckCircle2,
  Banknote,
  Edit3,
  Save,
  Mail,
  Settings,
  Wallet,
  CreditCard,
  PiggyBank,
  AlertTriangle,
  Lock,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';

interface PayrollRecord {
  id: number;
  user_id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department_name: string;
  designation: string;
  month: number;
  year: number;
  annual_ctc: number;
  basic_salary: number;
  hra: number;
  telephonic_allowance: number;
  medical_allowance: number;
  conveyance_allowance: number;
  special_allowance: number;
  gross_salary: number;
  per_day_salary: number;
  pf_deduction: number;
  employer_pf: number;
  professional_tax: number;
  leave_deduction: number;
  net_salary: number;
  working_days: number;
  present_days: number;
  leave_days: number;
  casual_leaves_used: number;
  lop_days: number;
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
  status: 'pending' | 'generated' | 'sent';
  generated_at?: string;
  sent_at?: string;
  profile_photo?: string;
}

interface SalaryStructure {
  user_id: number;
  annual_ctc: number;
}

interface Department {
  id: number;
  name: string;
}

interface PayrollStats {
  total_employees: number;
  total_payout: number;
  pending_count: number;
  generated_count: number;
  sent_count: number;
}

// ── Payroll access password ──────────────────────────────────────────────────
const PAYROLL_PASSWORD = 'Payroll@2025';

export const PayrollManagement: React.FC = () => {
  const [unlocked, setUnlocked] = useState(false);
  const [pwInput, setPwInput] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwVisible, setPwVisible] = useState(false);

  const [payrolls, setPayrolls] = useState<PayrollRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [stats, setStats] = useState<PayrollStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Modal states
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSalaryModal, setShowSalaryModal] = useState(false);
  
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollRecord | null>(null);
  const [editingPayroll, setEditingPayroll] = useState<Partial<PayrollRecord>>({});
  const [salaryStructure, setSalaryStructure] = useState<SalaryStructure>({
    user_id: 0,
    annual_ctc: 0
  });
  
  const [selectedMonth, setSelectedMonth] = useState(() => {
    // Default to the last completed month (current month payroll can't be generated yet)
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
  });

  // The latest month that payroll can be generated for (must be a completed month)
  const maxPayrollMonth = (() => {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
  })();

  // True when the selected month is the current month or later (payroll blocked)
  const isFutureOrCurrentMonth = (() => {
    const now = new Date();
    const [selYear, selMon] = selectedMonth.split('-').map(Number);
    return selYear > now.getFullYear() || (selYear === now.getFullYear() && selMon >= now.getMonth() + 1);
  })();
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sendingEmail, setSendingEmail] = useState<number | null>(null);

  useEffect(() => {
    fetchPayrollData();
  }, [selectedMonth]);

  const fetchPayrollData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      
      const [payrollRes, departmentsRes] = await Promise.all([
        api.get('/payroll', { params: { month, year } }).catch(() => {
          return { data: { success: false, data: { data: [] } } };
        }),
        api.get('/departments').catch(() => ({ data: { success: false, data: [] } }))
      ]);
      
      const payrollData = payrollRes.data?.data?.data || payrollRes.data?.data || [];
      const deptData = departmentsRes.data?.data || [];
      
      setPayrolls(Array.isArray(payrollData) ? payrollData : []);
      setDepartments(Array.isArray(deptData) ? deptData : []);

      const records = Array.isArray(payrollData) ? payrollData : [];
      setStats({
        total_employees: records.length,
        total_payout: records.reduce((sum: number, p: PayrollRecord) => sum + (p.net_salary || 0), 0),
        pending_count: records.filter((p: PayrollRecord) => p.status === 'pending').length,
        generated_count: records.filter((p: PayrollRecord) => p.status === 'generated').length,
        sent_count: records.filter((p: PayrollRecord) => p.status === 'sent').length
      });

    } catch {
      setError('Failed to load payroll data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePayroll = async (payroll: PayrollRecord) => {
    const isRegenerate = payroll.status === 'generated' || payroll.status === 'sent';
    setIsProcessing(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const res = await api.post('/payroll/generate', { 
        user_id: payroll.user_id, 
        month, 
        year 
      });
      const data = res.data?.data || {};
      const emailSent = data.email_sent;
      const employeeEmail = data.employee_email;
      const action = isRegenerate ? 'Payslip regenerated' : 'Payslip generated';
      
      if (emailSent) {
        setSuccess(`${action} and sent to ${employeeEmail} for ${payroll.first_name} ${payroll.last_name}`);
      } else {
        setSuccess(`${action} for ${payroll.first_name} ${payroll.last_name} (email could not be sent)`);
      }
      fetchPayrollData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to generate payroll');
    } finally {
      setIsProcessing(false);
    }
    setTimeout(() => { setSuccess(null); setError(null); }, 5000);
  };

  const handleSendPayslip = async (payroll: PayrollRecord) => {
    setSendingEmail(payroll.id);
    try {
      await api.post(`/payroll/${payroll.id}/send`);
      setSuccess(`Payslip sent to ${payroll.email}`);
      fetchPayrollData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to send payslip');
    } finally {
      setSendingEmail(null);
    }
    setTimeout(() => { setSuccess(null); setError(null); }, 3000);
  };

  const exportToExcel = () => {
    const rows = filteredPayrolls.map(p => ({
      'Employee ID':            p.employee_id,
      'First Name':             p.first_name,
      'Last Name':              p.last_name,
      'Email':                  p.email,
      'Department':             p.department_name || '',
      'Designation':            p.designation || '',
      'Month':                  p.month,
      'Year':                   p.year,
      'Status':                 p.status,
      'Annual CTC':             p.annual_ctc,
      'Basic Salary':           p.basic_salary,
      'HRA':                    p.hra,
      'Telephonic Allowance':   p.telephonic_allowance,
      'Medical Allowance':      p.medical_allowance,
      'Conveyance Allowance':   p.conveyance_allowance,
      'Special Allowance':      p.special_allowance,
      'Gross Salary':           p.gross_salary,
      'Per Day Salary':         p.per_day_salary,
      'PF Deduction (Employee)':p.pf_deduction,
      'PF Contribution (Employer)': p.employer_pf,
      'Professional Tax':       p.professional_tax,
      'Leave Deduction':        p.leave_deduction,
      'Net Salary':             p.net_salary,
      'Working Days':           p.working_days,
      'Present Days':           p.present_days,
      'Leave Days':             p.leave_days,
      'Casual Leaves Used':     p.casual_leaves_used,
      'LOP Days':               p.lop_days,
      'Late Marks':             p.late_marks ?? 0,
      'Late Penalty':           p.late_penalty ?? '',
      'Absent Days':            p.absent_days ?? 0,
      'Half Day Count':         p.half_day_count ?? 0,
      'Generated At':           p.generated_at || '',
      'Sent At':                p.sent_at || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);

    // Auto-width columns
    const colWidths = Object.keys(rows[0] || {}).map(key => ({
      wch: Math.max(key.length, ...rows.map(r => String(r[key as keyof typeof r] ?? '').length)) + 2,
    }));
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Payroll');

    const monthName = getMonthName(parseInt(selectedMonth.split('-')[1]));
    const year = selectedMonth.split('-')[0];
    XLSX.writeFile(wb, `Payroll_${monthName}_${year}.xlsx`);
  };

  const handleBulkGenerate = async () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    setIsProcessing(true);
    try {
      const res = await api.post('/payroll/bulk-generate', { month, year });
      const data = res.data?.data || {};
      const generated = data.generated || 0;
      const skipped = data.skipped || 0;
      const emailsSent = data.emails_sent || 0;
      
      setSuccess(`Generated ${generated} payslips, sent ${emailsSent} emails, skipped ${skipped}`);
      fetchPayrollData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to generate payrolls');
    } finally {
      setIsProcessing(false);
    }
    setTimeout(() => { setSuccess(null); setError(null); }, 5000);
  };

  const handleBulkSend = async () => {
    const [year, month] = selectedMonth.split('-').map(Number);
    setIsProcessing(true);
    try {
      await api.post('/payroll/bulk-send', { month, year });
      setSuccess('All payslips sent successfully');
      fetchPayrollData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to send payslips');
    } finally {
      setIsProcessing(false);
    }
    setTimeout(() => { setSuccess(null); setError(null); }, 3000);
  };

  const handleEditPayroll = (payroll: PayrollRecord) => {
    setEditingPayroll({
      ...payroll,
      special_allowance: payroll.special_allowance || 0
    });
    setShowEditModal(true);
  };

  // Recalculate salary components whenever CTC changes in the edit modal
  const PAYROLL_WORKING_DAYS = 24; // must match backend constant

  const recalcFromCtc = (ctc: number, current: Partial<PayrollRecord>): Partial<PayrollRecord> => {
    const monthly  = ctc / 12;
    const basic    = Math.round(monthly * 0.50   * 100) / 100;
    const hra      = Math.round(monthly * 0.25   * 100) / 100;
    const tel      = Math.round(monthly * 0.0090 * 100) / 100;
    const med      = Math.round(monthly * 0.0375 * 100) / 100;
    const conv     = Math.round(monthly * 0.0480 * 100) / 100;
    const special  = Math.round(monthly * 0.0955 * 100) / 100;
    const gross    = basic + hra + tel + med + conv + special;
    const pf       = Math.round(basic * 0.12 * 100) / 100;
    const perDay   = gross / PAYROLL_WORKING_DAYS;
    const lopDays  = current.lop_days ?? 0;
    const lopDeduction = Math.round(lopDays * perDay * 100) / 100;
    return {
      annual_ctc: ctc, basic_salary: basic, hra,
      telephonic_allowance: tel, medical_allowance: med,
      conveyance_allowance: conv, special_allowance: special,
      pf_deduction: pf, per_day_salary: Math.round(perDay * 100) / 100,
      leave_deduction: lopDeduction,
    };
  };

  const handleUpdatePayroll = async () => {
    if (!editingPayroll.user_id) return;

    setIsProcessing(true);
    try {
      const isPending = editingPayroll.status === 'pending';

      if (isPending) {
        // No payslip row exists yet — only update the employee salary structure.
        // Next payroll generation will pick up the new CTC automatically.
        await api.post('/employees/salary', {
          user_id:      editingPayroll.user_id,
          annual_ctc:   editingPayroll.annual_ctc,
          effective_from: new Date().toISOString().split('T')[0],
        });
      } else {
        // Payslip already exists — update it (backend also persists to user_salary)
        await api.put(`/payroll/${editingPayroll.id}`, {
          annual_ctc:            editingPayroll.annual_ctc,
          basic_salary:          editingPayroll.basic_salary,
          hra:                   editingPayroll.hra,
          telephonic_allowance:  editingPayroll.telephonic_allowance,
          medical_allowance:     editingPayroll.medical_allowance,
          conveyance_allowance:  editingPayroll.conveyance_allowance,
          special_allowance:     editingPayroll.special_allowance,
          pf_deduction:          editingPayroll.pf_deduction,
          professional_tax:      editingPayroll.professional_tax,
          leave_deduction:       editingPayroll.leave_deduction,
        });
      }
      
      setSuccess('Payroll updated successfully');
      setShowEditModal(false);
      fetchPayrollData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to update payroll');
    } finally {
      setIsProcessing(false);
    }
    setTimeout(() => { setSuccess(null); setError(null); }, 3000);
  };

  const handleSetSalaryStructure = async (payroll: PayrollRecord) => {
    // Fetch existing salary structure
    try {
      const res = await api.get(`/employees/${payroll.user_id}`);
      const employee = res.data?.data;
      const salary = employee?.salary?.[0] || {};
      
      setSalaryStructure({
        user_id: payroll.user_id,
        annual_ctc: salary.annual_ctc || 0
      });
      setSelectedPayroll(payroll);
      setShowSalaryModal(true);
    } catch {
      setError('Failed to fetch salary structure');
    }
  };

  const handleSaveSalaryStructure = async () => {
    setIsProcessing(true);
    try {
      await api.post('/employees/salary', {
        user_id: salaryStructure.user_id,
        annual_ctc: salaryStructure.annual_ctc,
        effective_from: new Date().toISOString().split('T')[0]
      });
      
      setSuccess('Salary structure saved successfully');
      setShowSalaryModal(false);
      fetchPayrollData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setError(error.response?.data?.message || 'Failed to save salary structure');
    } finally {
      setIsProcessing(false);
    }
    setTimeout(() => { setSuccess(null); setError(null); }, 3000);
  };

  const handleViewPayroll = (payroll: PayrollRecord) => {
    setSelectedPayroll(payroll);
    setShowViewModal(true);
  };

  const handleDownloadPDF = async (payroll: PayrollRecord) => {
    try {
      // Open payslip in new window for print/download
      const baseUrl = import.meta.env.VITE_API_URL || 'https://team.zonixtec.com/backend/api';
      const token = localStorage.getItem('auth_token');
      window.open(`${baseUrl}/payroll/${payroll.id}/download?token=${token}`, '_blank');
    } catch {
      setError('Failed to download payslip');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const getMonthName = (month: number) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1] || '';
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'warning' | 'info' | 'success', label: string }> = {
      pending: { variant: 'warning', label: 'Pending' },
      generated: { variant: 'info', label: 'Generated' },
      sent: { variant: 'success', label: 'Sent' }
    };
    const { variant, label } = config[status] || { variant: 'warning', label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  const calculateGross = (payroll: Partial<PayrollRecord>) => {
    return payroll.gross_salary ||
           ((payroll.basic_salary || 0) + 
           (payroll.hra || 0) + 
           (payroll.telephonic_allowance || 0) +
           (payroll.medical_allowance || 0) +
           (payroll.conveyance_allowance || 0) +
           (payroll.special_allowance || 0));
  };

  const calculateDeductions = (payroll: Partial<PayrollRecord>) => {
    return (payroll.pf_deduction || 0) + 
           (payroll.professional_tax || 0) +
           (payroll.leave_deduction || 0);
  };

  // CTC breakdown helpers
  const ctcBreakdown = (annualCTC: number) => {
    const m = Math.round(annualCTC / 12 * 100) / 100;
    const basic = Math.round(m * 0.50 * 100) / 100;
    const hra = Math.round(m * 0.25 * 100) / 100;
    const telephonic = Math.round(m * 0.0090 * 100) / 100;
    const medical = Math.round(m * 0.0375 * 100) / 100;
    const conveyance = Math.round(m * 0.0480 * 100) / 100;
    const special = Math.round(m * 0.0955 * 100) / 100;
    const gross = Math.round((basic + hra + telephonic + medical + conveyance + special) * 100) / 100;
    const pfContribution = Math.round(basic * 0.12 * 100) / 100; // 12% of Basic Salary (employee)
    const profTax = Math.round((2500 / 12) * 100) / 100;
    const net = Math.round((gross - pfContribution - profTax) * 100) / 100;
    return { basic, hra, telephonic, medical, conveyance, special, gross, pfContribution, profTax, net };
  };

  const filteredPayrolls = payrolls.filter(payroll => {
    const matchesSearch = 
      `${payroll.first_name} ${payroll.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payroll.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDepartment = selectedDepartment === 'all' || payroll.department_name === selectedDepartment;
    const matchesStatus = statusFilter === 'all' || payroll.status === statusFilter;
    
    return matchesSearch && matchesDepartment && matchesStatus;
  });

  if (isLoading) {
    return (
      <DashboardLayout role="hr_admin" title="Payroll Management">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-gray-500">Loading payroll data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // ── Password Gate ────────────────────────────────────────────────────────
  if (!unlocked) {
    const handleUnlock = (e: React.FormEvent) => {
      e.preventDefault();
      if (pwInput === PAYROLL_PASSWORD) {
        setUnlocked(true);
        setPwError('');
      } else {
        setPwError('Incorrect password. Please try again.');
        setPwInput('');
      }
    };

    return (
      <DashboardLayout role="hr_admin" title="Payroll Management">
        <div className="min-h-[70vh] flex items-center justify-center p-4">
          <div className="w-full max-w-sm">
            {/* Lock card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 px-6 pt-8 pb-10 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 -mt-6 -mr-6 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
                <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
                <div className="relative inline-flex items-center justify-center w-16 h-16 bg-white/15 rounded-2xl mb-4">
                  <Lock className="w-8 h-8 text-white" />
                </div>
                <h1 className="text-xl font-bold text-white">Payroll Management</h1>
                <p className="mt-1 text-sm text-emerald-100">This section is password protected</p>
              </div>

              {/* Form */}
              <form onSubmit={handleUnlock} className="px-6 py-7 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Enter Access Password
                  </label>
                  <div className="relative">
                    <input
                      type={pwVisible ? 'text' : 'password'}
                      value={pwInput}
                      onChange={e => { setPwInput(e.target.value); setPwError(''); }}
                      placeholder="Enter password..."
                      autoFocus
                      className={`w-full pl-4 pr-10 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors ${
                        pwError ? 'border-red-400 bg-red-50' : 'border-gray-300'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setPwVisible(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      tabIndex={-1}
                    >
                      {pwVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {pwError && (
                    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      {pwError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!pwInput}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Unlock Payroll
                </button>
              </form>
            </div>

            <p className="text-center text-xs text-gray-400 mt-4">
              Contact your system administrator if you have forgotten the password.
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="hr_admin" title="Payroll Management">
      <div className="flex flex-col gap-5">

        {/* Toast messages */}
        {success && (
          <div className="flex items-center gap-2 px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />{success}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            <XCircle className="w-4 h-4 flex-shrink-0" />{error}
          </div>
        )}

        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 p-5 sm:p-6 text-white">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-6 -ml-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                <Wallet className="w-6 h-6 flex-shrink-0" />
                Payroll Management
              </h1>
              <p className="mt-1 text-sm text-emerald-100">
                {getMonthName(parseInt(selectedMonth.split('-')[1]))} {selectedMonth.split('-')[0]}
                {isFutureOrCurrentMonth && (
                  <span className="ml-2 inline-flex items-center gap-1 text-amber-200 text-xs">
                    <AlertTriangle className="w-3 h-3" /> Cannot generate for current month
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={exportToExcel}
                disabled={filteredPayrolls.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 rounded-xl text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Export Excel
              </button>
              <button
                onClick={handleBulkGenerate}
                disabled={isProcessing || !stats?.pending_count || isFutureOrCurrentMonth}
                className="flex items-center gap-2 px-4 py-2 bg-white/15 hover:bg-white/25 rounded-xl text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                Generate All ({stats?.pending_count || 0})
              </button>
              <button
                onClick={handleBulkSend}
                disabled={isProcessing || !stats?.generated_count}
                className="flex items-center gap-2 px-4 py-2 bg-white text-emerald-700 hover:bg-emerald-50 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                Send All ({stats?.generated_count || 0})
              </button>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Payout',  value: formatCurrency(stats?.total_payout || 0), color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Employees',     value: String(stats?.total_employees || 0),       color: 'text-blue-600',   bg: 'bg-blue-50'    },
            { label: 'Pending',       value: String(stats?.pending_count || 0),          color: 'text-amber-600',  bg: 'bg-amber-50'   },
            { label: 'Sent',          value: String(stats?.sent_count || 0),             color: 'text-green-600',  bg: 'bg-green-50'   },
          ].map(c => (
            <div key={c.label} className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="text-xs text-gray-500 font-medium">{c.label}</p>
              <p className={`text-2xl font-bold mt-0.5 ${c.color}`}>{c.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search employee..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <input
            type="month"
            value={selectedMonth}
            max={maxPayrollMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <select
            value={selectedDepartment}
            onChange={e => setSelectedDepartment(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="generated">Generated</option>
            <option value="sent">Sent</option>
          </select>
          <button onClick={fetchPayrollData} className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>

        {/* Employee Cards */}
        {filteredPayrolls.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center py-20 text-center px-4">
            <Banknote className="w-12 h-12 text-gray-200 mb-3" />
            <p className="text-gray-500 font-medium">No records found</p>
            <p className="text-gray-400 text-sm mt-1">Try changing the month or filters above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {filteredPayrolls.map(payroll => {
              const hasSalary = payroll.basic_salary > 0;
              const totalDeductions = (payroll.pf_deduction || 0) + (payroll.professional_tax || 0) + (payroll.leave_deduction || 0);
              const statusConfig = {
                pending:   { label: 'Pending',   bg: 'bg-amber-50',   text: 'text-amber-600',  border: 'border-amber-200'  },
                generated: { label: 'Generated', bg: 'bg-blue-50',    text: 'text-blue-600',   border: 'border-blue-200'   },
                sent:      { label: 'Sent',       bg: 'bg-green-50',   text: 'text-green-600',  border: 'border-green-200'  },
              };
              const sc = hasSalary ? statusConfig[payroll.status] : statusConfig.pending;

              return (
                <div key={`${payroll.user_id}-${payroll.id || 'pending'}`}
                  className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow p-4 flex flex-col gap-3">

                  {/* Top row: avatar + name + status */}
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm overflow-hidden flex-shrink-0 ${hasSalary ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : 'bg-gray-300'}`}>
                      {payroll.profile_photo
                        ? <img src={getProfilePhotoUrl(payroll.profile_photo)!} className="w-full h-full object-cover" alt="" />
                        : <>{payroll.first_name?.[0]}{payroll.last_name?.[0]}</>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 truncate">{payroll.first_name} {payroll.last_name}</div>
                      <div className="text-xs text-gray-400">{payroll.employee_id} &nbsp;·&nbsp; {payroll.department_name || 'No dept'}</div>
                    </div>
                    {hasSalary ? (
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${sc.bg} ${sc.text} ${sc.border} whitespace-nowrap`}>
                        {sc.label}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full border bg-gray-50 text-gray-400 border-gray-200 whitespace-nowrap">
                        No Salary
                      </span>
                    )}
                  </div>

                  {/* Salary row */}
                  {hasSalary ? (
                    <div className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2.5">
                      <div>
                        <div className="text-[10px] text-gray-400 uppercase tracking-wide">Net Salary</div>
                        <div className="text-lg font-bold text-gray-900">{formatCurrency(payroll.net_salary)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-gray-400 uppercase tracking-wide">Gross</div>
                        <div className="text-sm font-medium text-gray-600">{formatCurrency(payroll.gross_salary)}</div>
                        {totalDeductions > 0 && (
                          <div className="text-xs text-red-400">- {formatCurrency(totalDeductions)}</div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-amber-50 rounded-lg px-3 py-2.5 text-amber-600 text-sm">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      Salary not configured
                    </div>
                  )}

                  {/* Attendance pills (only if issues) */}
                  {hasSalary && ((payroll.lop_days || 0) > 0 || (payroll.late_marks || 0) > 0) && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {(payroll.lop_days || 0) > 0 && (
                        <span className="text-xs px-2 py-1 bg-red-50 text-red-600 rounded-full font-medium">
                          {payroll.lop_days}d LOP
                        </span>
                      )}
                      {(payroll.late_marks || 0) > 0 && (
                        <span className="text-xs px-2 py-1 bg-orange-50 text-orange-600 rounded-full font-medium">
                          {payroll.late_marks} Late marks
                        </span>
                      )}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 pt-1 border-t border-gray-50 mt-auto">
                    {!hasSalary ? (
                      <button
                        onClick={() => handleSetSalaryStructure(payroll)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors"
                      >
                        <Settings className="w-4 h-4" /> Set Salary
                      </button>
                    ) : (
                      <>
                        {/* Primary action */}
                        {payroll.status === 'pending' && (
                          <button
                            onClick={() => handleGeneratePayroll(payroll)}
                            disabled={isProcessing || isFutureOrCurrentMonth}
                            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors disabled:opacity-50"
                          >
                            {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                            Generate
                          </button>
                        )}
                        {payroll.status === 'generated' && (
                          <button
                            onClick={() => handleSendPayslip(payroll)}
                            disabled={sendingEmail === payroll.id}
                            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50"
                          >
                            {sendingEmail === payroll.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                            Send Email
                          </button>
                        )}
                        {payroll.status === 'sent' && (
                          <button
                            onClick={() => handleDownloadPDF(payroll)}
                            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 transition-colors"
                          >
                            <Download className="w-4 h-4" /> Download
                          </button>
                        )}

                        {/* Secondary: view + edit */}
                        {payroll.status !== 'pending' && (
                          <button
                            onClick={() => handleViewPayroll(payroll)}
                            title="View payslip"
                            className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleEditPayroll(payroll)}
                          title="Edit payroll"
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {payroll.status !== 'pending' && (
                          <button
                            onClick={() => handleGeneratePayroll(payroll)}
                            disabled={isProcessing || isFutureOrCurrentMonth}
                            title="Regenerate"
                            className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors disabled:opacity-50"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredPayrolls.length > 0 && (
          <p className="text-xs text-gray-400 text-right">
            Showing {filteredPayrolls.length} of {payrolls.length} employees
          </p>
        )}



        {/* ═══════════════════════════════════════════════════════════════
             VIEW PAYSLIP MODAL
        ═══════════════════════════════════════════════════════════════ */}
        {showViewModal && selectedPayroll && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowViewModal(false)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">

              {/* Header */}
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-5 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-white font-bold text-lg overflow-hidden flex-shrink-0">
                    {selectedPayroll.profile_photo
                      ? <img src={getProfilePhotoUrl(selectedPayroll.profile_photo)!} className="w-full h-full object-cover" />
                      : <>{selectedPayroll.first_name?.[0]}{selectedPayroll.last_name?.[0]}</>}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white leading-tight">{selectedPayroll.first_name} {selectedPayroll.last_name}</h2>
                    <p className="text-emerald-100 text-xs mt-0.5">{selectedPayroll.employee_id} &nbsp;·&nbsp; {selectedPayroll.department_name} &nbsp;·&nbsp; {getMonthName(selectedPayroll.month)} {selectedPayroll.year}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(selectedPayroll.status)}
                  <button onClick={() => setShowViewModal(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white">
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Body */}
              <div className="overflow-y-auto flex-1 p-6 space-y-5">

                {/* Attendance summary */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Attendance Summary</p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {[
                      { label: 'Working Days',  value: selectedPayroll.working_days || 24,  color: 'text-gray-800' },
                      { label: 'Present',       value: selectedPayroll.present_days  || 0,   color: 'text-emerald-600' },
                      { label: 'Leave',         value: selectedPayroll.leave_days    || 0,   color: 'text-blue-600' },
                      { label: 'LOP Days',      value: selectedPayroll.lop_days      || 0,   color: 'text-red-600' },
                      { label: 'Late Marks',    value: selectedPayroll.late_marks    || 0,   color: 'text-orange-600' },
                      { label: 'Absent',        value: selectedPayroll.absent_days   || 0,   color: 'text-rose-600' },
                    ].map(s => (
                      <div key={s.label} className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                        <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                        <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* LOP breakdown */}
                {(selectedPayroll.lop_days || 0) > 0 && selectedPayroll.lop_breakdown && (
                  <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                    <p className="text-xs font-semibold text-red-700 uppercase tracking-wider mb-3">LOP Breakdown</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {([
                        ['Absent (no leave)',  selectedPayroll.lop_breakdown.from_absent],
                        ['Leave (no balance)', selectedPayroll.lop_breakdown.from_leaves],
                        ['Late penalty',       selectedPayroll.lop_breakdown.from_late_penalty],
                        ['Half-day (late)',    selectedPayroll.lop_breakdown.from_half_day_att],
                        ['Half-day request',  selectedPayroll.lop_breakdown.from_half_day_req],
                      ] as [string, number][]).filter(([, v]) => v > 0).map(([label, val]) => (
                        <div key={label} className="flex justify-between bg-white rounded-lg px-3 py-2 text-sm border border-red-100">
                          <span className="text-gray-600">{label}</span>
                          <span className="font-semibold text-red-600">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Earnings & Deductions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Earnings */}
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="bg-emerald-50 px-4 py-3 border-b border-emerald-100">
                      <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5" /> Earnings
                      </p>
                    </div>
                    <div className="px-4 py-3 space-y-2.5">
                      {[
                        ['Basic (50%)',         selectedPayroll.basic_salary],
                        ['HRA (25%)',           selectedPayroll.hra],
                        ['Telephonic (0.90%)',  selectedPayroll.telephonic_allowance || 0],
                        ['Medical (3.75%)',     selectedPayroll.medical_allowance    || 0],
                        ['Conveyance (4.80%)', selectedPayroll.conveyance_allowance  || 0],
                        ['Special (9.55%)',    selectedPayroll.special_allowance     || 0],
                      ].map(([label, val]) => (
                        <div key={label as string} className="flex justify-between text-sm">
                          <span className="text-gray-500">{label as string}</span>
                          <span className="font-medium text-gray-800">{formatCurrency(val as number)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between text-sm font-bold pt-2.5 mt-1 border-t border-gray-100 text-emerald-700">
                        <span>Gross Salary</span>
                        <span>{formatCurrency(selectedPayroll.gross_salary)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Deductions */}
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="bg-red-50 px-4 py-3 border-b border-red-100">
                      <p className="text-xs font-semibold text-red-700 uppercase tracking-wider flex items-center gap-1.5">
                        <ArrowUpRight className="w-3.5 h-3.5 rotate-180" /> Deductions
                      </p>
                    </div>
                    <div className="px-4 py-3 space-y-2.5">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">PF (12% of Basic)</span>
                        <span className="font-medium text-red-600">{formatCurrency(selectedPayroll.pf_deduction)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Professional Tax</span>
                        <span className="font-medium text-red-600">{formatCurrency(selectedPayroll.professional_tax || 0)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500 flex flex-col gap-0.5">
                          <span>LOP Deduction</span>
                          {(selectedPayroll.lop_days || 0) > 0 && selectedPayroll.per_day_salary ? (
                            <span className="text-[10px] text-gray-400">{selectedPayroll.lop_days}d &times; {formatCurrency(selectedPayroll.per_day_salary || 0)}</span>
                          ) : null}
                        </span>
                        <span className="font-medium text-red-600">{formatCurrency(selectedPayroll.leave_deduction || 0)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold pt-2.5 mt-1 border-t border-gray-100 text-red-700">
                        <span>Total Deductions</span>
                        <span>{formatCurrency(calculateDeductions(selectedPayroll))}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Net Salary */}
                <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-xl p-5 flex flex-wrap justify-between items-center gap-3 text-white">
                  <div>
                    <p className="text-emerald-200 text-xs uppercase tracking-wider">Net Payable Salary</p>
                    <p className="text-3xl font-bold mt-1">{formatCurrency(selectedPayroll.net_salary)}</p>
                    <p className="text-emerald-100 text-xs mt-1">Rupees {numberToWords(selectedPayroll.net_salary)} Only</p>
                  </div>
                  <div className="text-right">
                    <p className="text-emerald-200 text-xs uppercase tracking-wider">Annual CTC</p>
                    <p className="text-lg font-semibold mt-1">{formatCurrency(selectedPayroll.annual_ctc || 0)}</p>
                  </div>
                </div>
              </div>

              {/* Footer actions */}
              <div className="flex-shrink-0 bg-gray-50 border-t border-gray-100 px-6 py-4 flex flex-wrap justify-end gap-2">
                <button onClick={() => setShowViewModal(false)}
                  className="px-4 py-2 text-sm text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                  Close
                </button>
                {selectedPayroll.status === 'generated' && (
                  <button onClick={() => { handleSendPayslip(selectedPayroll); setShowViewModal(false); }}
                    className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2">
                    <Mail className="w-4 h-4" /> Send Email
                  </button>
                )}
                <button
                  onClick={() => { const base = import.meta.env.VITE_API_URL || 'https://team.zonixtec.com/backend/api'; const tok = localStorage.getItem('auth_token'); window.open(`${base}/payroll/${selectedPayroll.id}/download?token=${tok}`, '_blank'); }}
                  className="px-4 py-2 text-sm bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-colors flex items-center gap-2">
                  <Eye className="w-4 h-4" /> View Slip
                </button>
                <button onClick={() => handleDownloadPDF(selectedPayroll)}
                  className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-2">
                  <Download className="w-4 h-4" /> Download PDF
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
             EDIT PAYROLL MODAL
        ═══════════════════════════════════════════════════════════════ */}
        {showEditModal && editingPayroll && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">

              {/* Header */}
              <div className="bg-gradient-to-r from-slate-700 to-slate-800 px-6 py-5 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0">
                    {editingPayroll.profile_photo
                      ? <img src={getProfilePhotoUrl(editingPayroll.profile_photo)!} className="w-full h-full object-cover" />
                      : <>{editingPayroll.first_name?.[0]}{editingPayroll.last_name?.[0]}</>}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Edit Payroll</h2>
                    <p className="text-slate-300 text-xs mt-0.5">{editingPayroll.first_name} {editingPayroll.last_name} &nbsp;·&nbsp; {editingPayroll.employee_id}</p>
                  </div>
                </div>
                <button onClick={() => setShowEditModal(false)} className="p-1.5 hover:bg-white/15 rounded-lg transition-colors text-white">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="overflow-y-auto flex-1 p-6 space-y-5">

                {/* Annual CTC */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-wider mb-2">Annual CTC (Cost to Company)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-600 font-semibold text-sm">Rs.</span>
                    <input type="number" min="0" step="1000"
                      value={editingPayroll.annual_ctc || ''}
                      onChange={(e) => { const ctc = parseFloat(e.target.value) || 0; setEditingPayroll(prev => ({ ...prev, ...recalcFromCtc(ctc, prev) })); }}
                      className="flex-1 px-3 py-2.5 border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-lg font-bold text-emerald-900 bg-white"
                      placeholder="e.g. 600000" />
                  </div>
                  {(editingPayroll.annual_ctc ?? 0) > 0 && (
                    <p className="text-xs text-emerald-600 mt-2">
                      Monthly gross &asymp; <strong>{formatCurrency((editingPayroll.annual_ctc ?? 0) / 12)}</strong>
                      &nbsp;&middot;&nbsp; All components are auto-calculated &middot; Saves to employee salary record
                    </p>
                  )}
                </div>

                {/* Earnings */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <PiggyBank className="w-3.5 h-3.5 text-emerald-500" /> Earnings
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      ['Basic (50%)',         'basic_salary'],
                      ['HRA (25%)',           'hra'],
                      ['Telephonic (0.90%)',  'telephonic_allowance'],
                      ['Medical (3.75%)',     'medical_allowance'],
                      ['Conveyance (4.80%)', 'conveyance_allowance'],
                      ['Special (9.55%)',    'special_allowance'],
                    ] as [string, keyof typeof editingPayroll][]).map(([label, field]) => (
                      <div key={field}>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                        <input type="number"
                          value={(editingPayroll[field] as number) || ''}
                          onChange={(e) => setEditingPayroll({ ...editingPayroll, [field]: parseFloat(e.target.value) || 0 })}
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-gray-50 focus:bg-white transition-colors" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-between items-center bg-emerald-50 border border-emerald-100 rounded-lg px-4 py-2.5">
                    <span className="text-sm font-semibold text-emerald-800">Gross Salary</span>
                    <span className="text-base font-bold text-emerald-700">{formatCurrency(calculateGross(editingPayroll))}</span>
                  </div>
                </div>

                {/* Deductions */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-red-500" /> Deductions
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      ['PF (12% of Basic)',  'pf_deduction'],
                      ['Professional Tax',  'professional_tax'],
                      ['LOP Deduction',     'leave_deduction'],
                    ] as [string, keyof typeof editingPayroll][]).map(([label, field]) => (
                      <div key={field}>
                        <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                        <input type="number"
                          value={(editingPayroll[field] as number) || ''}
                          onChange={(e) => setEditingPayroll({ ...editingPayroll, [field]: parseFloat(e.target.value) || 0 })}
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-400 focus:border-red-400 bg-gray-50 focus:bg-white transition-colors" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-between items-center bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
                    <span className="text-sm font-semibold text-red-800">Total Deductions</span>
                    <span className="text-base font-bold text-red-700">{formatCurrency(calculateDeductions(editingPayroll))}</span>
                  </div>
                </div>

                {/* Net salary preview */}
                <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-xl px-5 py-4 flex justify-between items-center text-white">
                  <p className="text-emerald-100 text-sm font-medium">Net Salary</p>
                  <p className="text-2xl font-bold">{formatCurrency(calculateGross(editingPayroll) - calculateDeductions(editingPayroll))}</p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex-shrink-0 bg-gray-50 border-t border-gray-100 px-6 py-4 flex justify-end gap-2">
                <button onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-sm text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                  Cancel
                </button>
                <button onClick={handleUpdatePayroll} disabled={isProcessing}
                  className="px-5 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50">
                  {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
             SET SALARY STRUCTURE MODAL
        ═══════════════════════════════════════════════════════════════ */}
        {showSalaryModal && selectedPayroll && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSalaryModal(false)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">

              {/* Header */}
              <div className="bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-5 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0">
                    {selectedPayroll.profile_photo
                      ? <img src={getProfilePhotoUrl(selectedPayroll.profile_photo)!} className="w-full h-full object-cover" />
                      : <>{selectedPayroll.first_name?.[0]}{selectedPayroll.last_name?.[0]}</>}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Set Salary Structure</h2>
                    <p className="text-orange-100 text-xs mt-0.5">{selectedPayroll.first_name} {selectedPayroll.last_name} &nbsp;·&nbsp; {selectedPayroll.employee_id}</p>
                  </div>
                </div>
                <button onClick={() => setShowSalaryModal(false)} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="overflow-y-auto flex-1 p-6 space-y-5">

                {/* CTC input */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Annual CTC (Cost to Company) *</label>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 font-medium text-sm">Rs.</span>
                    <input type="number" min="0" step="1000"
                      value={salaryStructure.annual_ctc || ''}
                      onChange={(e) => setSalaryStructure({ ...salaryStructure, annual_ctc: parseFloat(e.target.value) || 0 })}
                      placeholder="e.g. 600000"
                      className="flex-1 px-4 py-3 text-xl font-bold border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-gray-50 focus:bg-white transition-colors" />
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5">All salary components are auto-calculated from CTC. Working days fixed at 24/month.</p>
                </div>

                {/* Live breakdown */}
                {salaryStructure.annual_ctc > 0 && (() => {
                  const bd = ctcBreakdown(salaryStructure.annual_ctc);
                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        {/* Earnings */}
                        <div className="border border-gray-100 rounded-xl overflow-hidden">
                          <div className="bg-emerald-50 px-4 py-2.5 border-b border-emerald-100">
                            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Earnings / Month</p>
                          </div>
                          <div className="px-4 py-3 space-y-2">
                            {([
                              ['Basic (50%)',        bd.basic],
                              ['HRA (25%)',          bd.hra],
                              ['Telephonic (0.90%)', bd.telephonic],
                              ['Medical (3.75%)',    bd.medical],
                              ['Conveyance (4.80%)', bd.conveyance],
                              ['Special (9.55%)',   bd.special],
                            ] as [string, number][]).map(([label, val]) => (
                              <div key={label} className="flex justify-between text-xs">
                                <span className="text-gray-500">{label}</span>
                                <span className="font-medium text-gray-800">{formatCurrency(val)}</span>
                              </div>
                            ))}
                            <div className="flex justify-between text-xs font-bold pt-2 border-t border-gray-100 text-emerald-700">
                              <span>Gross</span>
                              <span>{formatCurrency(bd.gross)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Deductions */}
                        <div className="border border-gray-100 rounded-xl overflow-hidden">
                          <div className="bg-red-50 px-4 py-2.5 border-b border-red-100">
                            <p className="text-xs font-semibold text-red-700 uppercase tracking-wider">Deductions / Month</p>
                          </div>
                          <div className="px-4 py-3 space-y-2">
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">PF Employee (12% Basic)</span>
                              <span className="font-medium text-red-600">-{formatCurrency(bd.pfContribution)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Professional Tax</span>
                              <span className="font-medium text-red-600">-{formatCurrency(bd.profTax)}</span>
                            </div>
                            <div className="flex justify-between text-xs text-gray-400 italic">
                              <span>LOP Deduction</span>
                              <span>At payslip time</span>
                            </div>
                            <div className="flex justify-between text-xs font-bold pt-2 border-t border-gray-100 text-red-700">
                              <span>Est. Deductions</span>
                              <span>-{formatCurrency(bd.pfContribution + bd.profTax)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Net salary */}
                      <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-xl px-5 py-4 flex justify-between items-center text-white">
                        <div>
                          <p className="text-orange-100 text-xs uppercase tracking-wider">Est. Net Salary / Month</p>
                          <p className="text-2xl font-bold mt-0.5">{formatCurrency(bd.net)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-orange-100 text-xs uppercase tracking-wider">Per Day (Gross/24)</p>
                          <p className="text-lg font-semibold mt-0.5">{formatCurrency(Math.round(bd.gross / 24 * 100) / 100)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Footer */}
              <div className="flex-shrink-0 bg-gray-50 border-t border-gray-100 px-6 py-4 flex justify-end gap-2">
                <button onClick={() => setShowSalaryModal(false)}
                  className="px-4 py-2 text-sm text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                  Cancel
                </button>
                <button onClick={handleSaveSalaryStructure} disabled={isProcessing || salaryStructure.annual_ctc <= 0}
                  className="px-5 py-2 text-sm bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50">
                  {isProcessing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Salary Structure
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

// Helper function to convert number to words
function numberToWords(num: number): string {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
                'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  if (num === 0) return 'Zero';
  
  const numToWords = (n: number): string => {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + numToWords(n % 100) : '');
    if (n < 100000) return numToWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + numToWords(n % 1000) : '');
    if (n < 10000000) return numToWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + numToWords(n % 100000) : '');
    return numToWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + numToWords(n % 10000000) : '');
  };
  
  return numToWords(Math.round(num));
}

export default PayrollManagement;
