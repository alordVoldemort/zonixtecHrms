import { ArrowDownRight } from 'lucide-react';
import { formatCurrency, getTotalDeductions } from '../../../../utils/payslipUtils';
import type { PayslipData } from '../../../../utils/payslipUtils';

interface DeductionsTableProps {
  payslip: PayslipData;
}

const DeductionsTable = ({ payslip }: DeductionsTableProps) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
    <div className="bg-gradient-to-r from-red-50 to-rose-50 px-6 py-4 border-b border-red-100">
      <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
        <ArrowDownRight className="w-5 h-5" />
        Deductions
      </h3>
    </div>
    <div className="p-4 sm:p-6 space-y-3">
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Employee PF (6% of Basic)</span>
        <span className="font-semibold text-red-600">
          -{formatCurrency(payslip.pf_deduction)}
        </span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-500 text-sm">
          Employer PF (6% of Basic){' '}
          <span className="text-gray-400 text-xs">(Employer Contribution)</span>
        </span>
        <span className="text-gray-500 text-sm">
          {formatCurrency(payslip.employer_pf ?? 0)}
        </span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Professional Tax</span>
        <span className="font-semibold text-red-600">
          -{formatCurrency(payslip.professional_tax ?? 0)}
        </span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Leave Deduction (LOP)</span>
        <span className="font-semibold text-red-600">
          -{formatCurrency(payslip.leave_deduction ?? 0)}
        </span>
      </div>
      <div className="flex justify-between py-3 bg-red-50 rounded-lg px-4 mt-2">
        <span className="font-bold text-red-800">Total Deductions</span>
        <span className="font-bold text-red-800">
          -{formatCurrency(getTotalDeductions(payslip))}
        </span>
      </div>
    </div>
  </div>
);

export default DeductionsTable;
