import { TrendingUp, ArrowDownRight, IndianRupee } from 'lucide-react';
import { formatCurrency, getGrossSalary, getTotalDeductions } from '../../../../utils/payslipUtils';
import type { PayslipData } from '../../../../utils/payslipUtils';

interface SalarySummaryCardsProps {
  payslip: PayslipData;
}

const SalarySummaryCards = ({ payslip }: SalarySummaryCardsProps) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
    {/* Gross Salary */}
    <div className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white p-6 shadow-md">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-white/10 blur-xl"></div>
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-green-100 text-sm font-medium">Gross Salary</p>
          <p className="text-3xl font-bold mt-2">{formatCurrency(getGrossSalary(payslip))}</p>
        </div>
        <TrendingUp className="h-8 w-8 text-green-200" />
      </div>
    </div>

    {/* Total Deductions */}
    <div className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white p-6 shadow-md">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-white/10 blur-xl"></div>
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-red-100 text-sm font-medium">Total Deductions</p>
          <p className="text-3xl font-bold mt-2">{formatCurrency(getTotalDeductions(payslip))}</p>
        </div>
        <ArrowDownRight className="h-8 w-8 text-red-200" />
      </div>
    </div>

    {/* Net Pay */}
    <div className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-6 shadow-md">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-white/10 blur-xl"></div>
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-blue-100 text-sm font-medium">Net Pay (Take Home)</p>
          <p className="text-3xl font-bold mt-2">{formatCurrency(payslip.net_salary)}</p>
        </div>
        <IndianRupee className="h-8 w-8 text-blue-200" />
      </div>
    </div>
  </div>
);

export default SalarySummaryCards;
