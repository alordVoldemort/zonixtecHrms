import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../../services/api';
import { getErrorMessage } from '../../../utils/errorHandler';
import { buildPayslipDownloadUrl } from '../../../utils/payslipUtils';
import type { PayslipData } from '../../../utils/payslipUtils';

export interface UsePayslipReturn {
  payslips: PayslipData[];
  currentPayslip: PayslipData | null;
  selectedPayslip: PayslipData | null;
  isLoading: boolean;
  isDownloading: boolean;
  error: string;
  handleDownload: () => void;
  handleView: () => void;
}

export function usePayslip(
  selectedMonth: number,
  selectedYear: number,
): UsePayslipReturn {
  const [payslips, setPayslips] = useState<PayslipData[]>([]);
  const [currentPayslip, setCurrentPayslip] = useState<PayslipData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState('');

  const fetchPayslips = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const [historyResult, currentResult] = await Promise.allSettled([
        api.get('/payroll/history', { params: { year: selectedYear } }),
        api.get('/payroll/current'),
      ]);

      if (historyResult.status === 'fulfilled') {
        const data: unknown = historyResult.value.data?.data;
        setPayslips(Array.isArray(data) ? (data as PayslipData[]) : []);
      } else {
        setError(getErrorMessage(historyResult.reason, 'Failed to load payslip history'));
      }

      if (currentResult.status === 'fulfilled') {
        const current = currentResult.value.data?.data as (PayslipData & { message?: string }) | null;
        if (current && !current.message) {
          setCurrentPayslip(current);
        }
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load payslip data'));
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    void fetchPayslips();
  }, [fetchPayslips]);

  const selectedPayslip = useMemo<PayslipData | null>(() => {
    const found = payslips.find(
      (p) => p.month === selectedMonth && p.year === selectedYear,
    );
    if (found) return found;

    const isCurrentMonth =
      selectedMonth === new Date().getMonth() + 1 &&
      selectedYear === new Date().getFullYear();

    if (isCurrentMonth && currentPayslip) return currentPayslip;
    return null;
  }, [payslips, currentPayslip, selectedMonth, selectedYear]);

  const handleView = useCallback(() => {
    if (!selectedPayslip?.id) return;
    window.open(buildPayslipDownloadUrl(selectedPayslip.id), '_blank');
  }, [selectedPayslip]);

  const handleDownload = useCallback(() => {
    if (!selectedPayslip?.id) return;
    setIsDownloading(true);
    window.open(buildPayslipDownloadUrl(selectedPayslip.id), '_blank');
    setTimeout(() => setIsDownloading(false), 1000);
  }, [selectedPayslip]);

  return {
    payslips,
    currentPayslip,
    selectedPayslip,
    isLoading,
    isDownloading,
    error,
    handleDownload,
    handleView,
  };
}
