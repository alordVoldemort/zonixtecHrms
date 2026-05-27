import { TrendingUp } from 'lucide-react';
import { formatCurrency, getGrossSalary } from '../../../../utils/payslipUtils';
import type { PayslipData } from '../../../../utils/payslipUtils';

interface EarningsTableProps {
  payslip: PayslipData;
}

const EarningsTable = ({ payslip }: EarningsTableProps) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4 border-b border-green-100">
      <h3 className="text-lg font-bold text-green-800 flex items-center gap-2">
        <TrendingUp className="w-5 h-5" />
        Earnings
      </h3>
    </div>
    <div className="p-4 sm:p-6 space-y-3">
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Basic Salary (50%)</span>
        <span className="font-semibold text-gray-900">{formatCurrency(payslip.basic_salary)}</span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">HRA (25%)</span>
        <span className="font-semibold text-gray-900">{formatCurrency(payslip.hra)}</span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Telephonic Allowance (0.90%)</span>
        <span className="font-semibold text-gray-900">
          {formatCurrency(payslip.telephonic_allowance ?? 0)}
        </span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Medical Allowance (3.75%)</span>
        <span className="font-semibold text-gray-900">
          {formatCurrency(payslip.medical_allowance ?? 0)}
        </span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Conveyance Allowance (4.80%)</span>
        <span className="font-semibold text-gray-900">
          {formatCurrency(payslip.conveyance_allowance ?? 0)}
        </span>
      </div>
      <div className="flex justify-between py-2 border-b border-gray-100">
        <span className="text-gray-600">Special Allowance (9.55%)</span>
        <span className="font-semibold text-gray-900">
          {formatCurrency(payslip.special_allowance)}
        </span>
      </div>
      <div className="flex justify-between py-3 bg-green-50 rounded-lg px-4 mt-2">
        <span className="font-bold text-green-800">Gross Salary</span>
        <span className="font-bold text-green-800">{formatCurrency(getGrossSalary(payslip))}</span>
      </div>
    </div>
  </div>
);

export default EarningsTable;
