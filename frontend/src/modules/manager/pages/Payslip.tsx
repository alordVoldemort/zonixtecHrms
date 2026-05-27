import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { payrollService } from '../../../services';
import { Download, Calendar, DollarSign, Minus, Plus, RefreshCw, FileText } from 'lucide-react';
import type { Payslip } from '../../../types';

const ManagerPayslipPage = () => {
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    fetchPayslips();
  }, [selectedYear]);

  useEffect(() => {
    const payslip = payslips.find(
      (p) => p.month === selectedMonth && p.year === selectedYear
    );
    setSelectedPayslip(payslip || null);
  }, [selectedMonth, selectedYear, payslips]);

  const fetchPayslips = async () => {
    setIsLoading(true);
    try {
      const response = await payrollService.getMyPayslips(selectedYear);
      if (response.success && response.data) {
        setPayslips(response.data);
      }
    } catch (error) {
      // Failed to fetch payslips
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedPayslip) return;

    setIsDownloading(true);
    try {
      const blob = await payrollService.downloadPayslip(selectedMonth, selectedYear);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `manager_payslip_${selectedMonth}_${selectedYear}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      // Failed to download payslip
    } finally {
      setIsDownloading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const months = [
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

  const years = Array.from({ length: 5 }, (_, i) => ({
    value: String(selectedYear - 2 + i),
    label: String(selectedYear - 2 + i),
  }));

  return (
    <DashboardLayout role="manager" title="Payslip">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-600 via-amber-700 to-orange-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">Payslip</h1>
            <p className="mt-1 text-amber-100">View and download your monthly payslips</p>
          </div>
        </div>

        {/* Month/Year Selector */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-600" />
            Select Payslip
          </h2>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-end gap-4 flex-1">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Month</label>
                <select
                  value={String(selectedMonth)}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white font-medium"
                >
                  {months.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Year</label>
                <select
                  value={String(selectedYear)}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 bg-white font-medium"
                >
                  {years.map((year) => (
                    <option key={year.value} value={year.value}>
                      {year.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {selectedPayslip && (
              <button 
                onClick={handleDownload}
                disabled={isDownloading}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 disabled:opacity-50 transition-all font-semibold whitespace-nowrap shadow-sm hover:shadow-md"
              >
                <Download className="h-4 w-4" />
                {isDownloading ? 'Downloading...' : 'Download Payslip'}
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <RefreshCw className="w-8 h-8 text-amber-600 mx-auto animate-spin mb-3" />
            <p className="text-gray-500 font-medium">Loading payslip...</p>
          </div>
        ) : !selectedPayslip ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No payslip available for the selected month</p>
          </div>
        ) : (
          <>
            {/* Salary Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-green-500 via-green-600 to-emerald-700 text-white p-6 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-semibold">Gross Salary</p>
                    <p className="text-4xl font-bold mt-3">
                      {formatCurrency(selectedPayslip.grossSalary)}
                    </p>
                    <p className="text-xs text-green-200 mt-2">Total earnings</p>
                  </div>
                  <Plus className="h-10 w-10 text-green-200 opacity-30" />
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-red-500 via-red-600 to-rose-700 text-white p-6 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-semibold">Total Deductions</p>
                    <p className="text-4xl font-bold mt-3">
                      {formatCurrency(selectedPayslip.deductions.totalDeductions)}
                    </p>
                    <p className="text-xs text-red-200 mt-2">Taxes & contributions</p>
                  </div>
                  <Minus className="h-10 w-10 text-red-200 opacity-30" />
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-700 text-white p-6 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-white/10 blur-2xl"></div>
                <div className="relative flex items-start justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-semibold">Net Pay (Take Home)</p>
                    <p className="text-4xl font-bold mt-3">
                      {formatCurrency(selectedPayslip.netPay)}
                    </p>
                    <p className="text-xs text-blue-200 mt-2">In your account</p>
                  </div>
                  <DollarSign className="h-10 w-10 text-blue-200 opacity-30" />
                </div>
              </div>
            </div>

            {/* Earnings & Deductions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Earnings */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-green-600" />
                  Earnings
                </h3>
                <div className="space-y-3">
                  {selectedPayslip.earnings && Object.entries(selectedPayslip.earnings).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
                      <span className="text-gray-700 font-medium capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-semibold text-green-700">{formatCurrency(Number(value))}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between p-3 bg-green-100 rounded-lg border border-green-300 mt-4">
                    <span className="text-gray-900 font-bold">Total Earnings</span>
                    <span className="font-bold text-green-700 text-lg">{formatCurrency(selectedPayslip.grossSalary)}</span>
                  </div>
                </div>
              </div>

              {/* Deductions */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Minus className="w-5 h-5 text-red-600" />
                  Deductions
                </h3>
                <div className="space-y-3">
                  {selectedPayslip.deductions && Object.entries(selectedPayslip.deductions).map(([key, value]) => {
                    if (key === 'totalDeductions') return null;
                    return (
                      <div key={key} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                        <span className="text-gray-700 font-medium capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span className="font-semibold text-red-700">{formatCurrency(Number(value))}</span>
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between p-3 bg-red-100 rounded-lg border border-red-300 mt-4">
                    <span className="text-gray-900 font-bold">Total Deductions</span>
                    <span className="font-bold text-red-700 text-lg">{formatCurrency(selectedPayslip.deductions.totalDeductions)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payslip Details */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-600" />
                Payslip Summary
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold uppercase mb-2">Gross Salary</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(selectedPayslip.grossSalary)}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold uppercase mb-2">Total Deductions</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(selectedPayslip.deductions.totalDeductions)}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg border border-amber-200">
                  <p className="text-xs text-amber-700 font-semibold uppercase mb-2">Net Pay</p>
                  <p className="text-2xl font-bold text-amber-700">{formatCurrency(selectedPayslip.netPay)}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ManagerPayslipPage;
