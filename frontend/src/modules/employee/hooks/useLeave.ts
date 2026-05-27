import { useState, useEffect, useCallback } from 'react';
import { leaveService } from '../services';
import { getErrorMessage } from '../../../utils/errorHandler';
import type { LeaveBalance, LeaveRequest, LeaveType } from '../../../types';

export interface LeaveFormData {
  leaveType: LeaveType | '';
  fromDate: string;
  toDate: string;
  isHalfDay: boolean;
  halfDayType: 'first_half' | 'second_half' | '';
  reasonCategory: string;
  reason: string;
  acknowledged: boolean;
}

const INITIAL_FORM_DATA: LeaveFormData = {
  leaveType: '',
  fromDate: '',
  toDate: '',
  isHalfDay: false,
  halfDayType: '',
  reasonCategory: '',
  reason: '',
  acknowledged: false,
};

export interface UseLeaveReturn {
  // Data
  leaveBalance: LeaveBalance | null;
  myLeaves: LeaveRequest[];
  // UI state
  isLoading: boolean;
  isRefreshing: boolean;
  isSubmitting: boolean;
  error: string;
  successMessage: string;
  // Form state
  formData: LeaveFormData;
  setFormData: React.Dispatch<React.SetStateAction<LeaveFormData>>;
  document: File | null;
  setDocument: React.Dispatch<React.SetStateAction<File | null>>;
  // Actions
  handleRefresh: () => void;
  handleSubmit: (e: React.FormEvent, onSuccess: () => void) => Promise<void>;
  handleCancelLeave: (id: number) => Promise<void>;
  resetForm: () => void;
}

export function useLeave(): UseLeaveReturn {
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [myLeaves, setMyLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [formData, setFormData] = useState<LeaveFormData>(INITIAL_FORM_DATA);
  const [document, setDocument] = useState<File | null>(null);

  const fetchData = useCallback(async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError('');

    try {
      const [balanceRes, leavesRes] = await Promise.all([
        leaveService.getLeaveBalance(),
        leaveService.getMyLeaves(),
      ]);

      if (balanceRes.success && balanceRes.data) {
        setLeaveBalance(balanceRes.data);
      }
      if (leavesRes.success && leavesRes.data) {
        const data = leavesRes.data;
        const leaves = Array.isArray(data) ? data : (data as { data?: LeaveRequest[] }).data ?? [];
        setMyLeaves(leaves);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load leave data'));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleRefresh = useCallback(() => {
    void fetchData(true);
  }, [fetchData]);

  const resetForm = useCallback(() => {
    setFormData(INITIAL_FORM_DATA);
    setDocument(null);
    setError('');
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent, onSuccess: () => void) => {
      e.preventDefault();

      if (!formData.leaveType) {
        setError('Please select a leave type');
        return;
      }
      if (!formData.fromDate || !formData.toDate) {
        setError('Please select both from and to dates');
        return;
      }
      if (formData.reason.trim().length < 10) {
        setError('Reason must be at least 10 characters long');
        return;
      }
      if (!formData.acknowledged) {
        setError('Please acknowledge the leave policy');
        return;
      }

      setIsSubmitting(true);
      setError('');

      try {
        const response = await leaveService.applyLeave({
          leaveType: formData.leaveType,
          fromDate: formData.fromDate,
          toDate: formData.toDate,
          isHalfDay: formData.isHalfDay,
          halfDayType: formData.halfDayType || undefined,
          reason: formData.reason,
          reasonCategory: formData.reasonCategory,
          document: document || undefined,
        });

        if (response.success) {
          onSuccess();
          resetForm();
          setSuccessMessage('Leave request submitted successfully!');
          setTimeout(() => setSuccessMessage(''), 5000);
          void fetchData(true);
        } else {
          setError(response.message ?? 'Failed to submit leave request');
        }
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to submit leave request'));
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, document, fetchData, resetForm],
  );

  const handleCancelLeave = useCallback(
    async (id: number) => {
      if (!confirm('Are you sure you want to cancel this leave request?')) return;

      try {
        const response = await leaveService.cancelLeave(id);
        if (response.success) {
          setSuccessMessage('Leave request cancelled successfully!');
          setTimeout(() => setSuccessMessage(''), 5000);
          void fetchData(true);
        }
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to cancel leave request'));
        setTimeout(() => setError(''), 5000);
      }
    },
    [fetchData],
  );

  return {
    leaveBalance,
    myLeaves,
    isLoading,
    isRefreshing,
    isSubmitting,
    error,
    successMessage,
    formData,
    setFormData,
    document,
    setDocument,
    handleRefresh,
    handleSubmit,
    handleCancelLeave,
    resetForm,
  };
}
