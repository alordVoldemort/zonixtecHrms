import { useState, useMemo } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import {
  Download,
  RefreshCw,
  FileText,
  Wallet,
  Eye,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { usePayslip } from '../hooks';
import {
  MONTHS,
  getYearOptions,
  getMonthName,
  formatCurrency,
  numberToWords,
} from '../../../utils/payslipUtils';
import PayslipHeader from '../components/payslip/PayslipHeader';
import SalarySummaryCards from '../components/payslip/SalarySummaryCards';
import EarningsTable from '../components/payslip/EarningsTable';
import DeductionsTable from '../components/payslip/DeductionsTable';
import AttendanceSummary from '../components/payslip/AttendanceSummary';
import PayslipHistoryTable from '../components/payslip/PayslipHistoryTable';
import type { UserRole } from '../../../types';

const PayslipPage = () => {
  const { user } = useAuthStore();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const {
    payslips,
    selectedPayslip,
    isLoading,
    isDownloading,
    error,
    handleDownload,
    handleView,
  } = usePayslip(selectedMonth, selectedYear);

  const years = useMemo(() => getYearOptions(selectedYear), [selectedYear]);

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-600 via-teal-700 to-green-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                <Wallet className="w-7 h-7" />
                My Payslips
              </h1>
              <p className="mt-1 text-cyan-100">View and download your monthly salary slips</p>
            </div>
            <div className="hidden md:flex items-center gap-4 text-white/80">
              <div className="text-center">
                <p className="text-2xl font-bold">{payslips.length}</p>
                <p className="text-xs">Total Payslips</p>
              </div>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <XCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Month / Year Selector */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Month</label>
                <select
                  value={String(selectedMonth)}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                >
                  {MONTHS.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
                <select
                  value={String(selectedYear)}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
                >
                  {years.map((year) => (
                    <option key={year.value} value={year.value}>
                      {year.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {selectedPayslip && !selectedPayslip.is_estimated && (
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <button
                  onClick={handleView}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium whitespace-nowrap w-full sm:w-auto"
                >
                  <Eye className="h-4 w-4" />
                  View Salary Slip
                </button>
                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 transition-colors font-medium whitespace-nowrap w-full sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  {isDownloading ? 'Downloading...' : 'Download Payslip'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Main Content */}
        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <RefreshCw className="w-8 h-8 text-cyan-500 mx-auto animate-spin mb-4" />
            <p className="text-gray-500">Loading payslip...</p>
          </div>
        ) : !selectedPayslip ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Payslip Available</h3>
            <p className="text-gray-500">
              No payslip has been generated for {getMonthName(selectedMonth)} {selectedYear}
            </p>
          </div>
        ) : (
          <>
            <PayslipHeader payslip={selectedPayslip} />
            <SalarySummaryCards payslip={selectedPayslip} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <EarningsTable payslip={selectedPayslip} />
              <DeductionsTable payslip={selectedPayslip} />
            </div>

            <AttendanceSummary payslip={selectedPayslip} />

            {/* Net Salary Highlight */}
            <div className="bg-gradient-to-r from-cyan-600 via-teal-600 to-emerald-600 rounded-xl p-4 sm:p-6 text-white shadow-lg">
              <div className="flex flex-col md:flex-row justify-between items-center md:items-start gap-4">
                <div className="flex flex-col items-center md:flex-row md:items-center gap-3 sm:gap-4 w-full md:w-auto">
                  <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm mb-2 md:mb-0">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div className="text-center md:text-left">
                    <p className="text-cyan-100 text-sm">Net Payable Amount</p>
                    <p className="text-2xl sm:text-3xl md:text-4xl font-bold break-words">
                      {formatCurrency(selectedPayslip.net_salary)}
                    </p>
                  </div>
                </div>
                <div className="text-center md:text-right w-full md:w-auto">
                  <p className="text-cyan-100 text-sm">In Words</p>
                  <p className="text-base sm:text-lg font-medium break-words">
                    Rupees {numberToWords(selectedPayslip.net_salary)} Only
                  </p>
                </div>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 text-center">
              <p className="text-sm text-gray-600">
                This is a system-generated payslip. For any discrepancies, please contact HR at{' '}
                <a
                  href="mailto:hr@company.com"
                  className="text-cyan-600 hover:underline font-medium"
                >
                  hr@zonixtec.com
                </a>
              </p>
            </div>
          </>
        )}

        <PayslipHistoryTable
          payslips={payslips}
          onSelect={(month, year) => {
            setSelectedMonth(month);
            setSelectedYear(year);
          }}
        />
      </div>
    </DashboardLayout>
  );
};

export default PayslipPage;