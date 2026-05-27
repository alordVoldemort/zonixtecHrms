import { Badge } from '../../../../components/ui';
import {
  formatCurrency,
  getMonthName,
  getStatusBadgeConfig,
} from '../../../../utils/payslipUtils';
import type { PayslipData } from '../../../../utils/payslipUtils';

interface PayslipHistoryTableProps {
  payslips: PayslipData[];
  onSelect: (month: number, year: number) => void;
}

const PayslipHistoryTable = ({ payslips, onSelect }: PayslipHistoryTableProps) => {
  if (payslips.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-gray-100">
        <h3 className="text-lg font-bold text-gray-900">Payslip History</h3>
      </div>
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                Month
              </th>
              <th className="px-4 sm:px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                Gross
              </th>
              <th className="px-4 sm:px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                Net Salary
              </th>
              <th className="px-4 sm:px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                Status
              </th>
              <th className="px-4 sm:px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payslips.map((payslip) => {
              const { variant, label } = getStatusBadgeConfig(payslip.status);
              return (
                <tr key={payslip.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 sm:px-6 py-4 font-medium text-gray-900">
                    {getMonthName(payslip.month)} {payslip.year}
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-right text-gray-600">
                    {formatCurrency(payslip.gross_salary)}
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-right font-semibold text-green-600">
                    {formatCurrency(payslip.net_salary)}
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-center">
                    <Badge variant={variant}>{label}</Badge>
                  </td>
                  <td className="px-4 sm:px-6 py-4 text-center">
                    <button
                      onClick={() => onSelect(payslip.month, payslip.year)}
                      className="text-cyan-600 hover:text-cyan-800 font-medium text-sm"
                    >
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PayslipHistoryTable;
