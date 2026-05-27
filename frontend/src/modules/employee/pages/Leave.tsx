import { useState } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { Plus, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { useLeave } from '../hooks';
import LeaveBalanceCards from '../components/leave/LeaveBalanceCards';
import LeaveTable from '../components/leave/LeaveTable';
import LeaveFormModal from '../components/leave/LeaveFormModal';
import type { UserRole } from '../../../types';

const minDate = new Date();
minDate.setDate(minDate.getDate() + 1);
const minDateStr = minDate.toISOString().split('T')[0];

const LeavePage = () => {
  const { user } = useAuthStore();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const {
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
  } = useLeave();

  const onModalClose = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const onFormSubmit = async (e: React.FormEvent) => {
    await handleSubmit(e, () => setIsModalOpen(false));
  };

  if (isLoading) {
    return (
      <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <RefreshCw className="w-8 h-8 text-slate-500 animate-spin" />
            <p className="text-gray-500">Loading leave data...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="Leave Management">
      <div className="flex flex-col gap-6">
        {/* Success/Error Messages */}
        {successMessage && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}
        {error && !isModalOpen && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
            <XCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-slate-700 to-slate-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/5 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/5 blur-2xl"></div>
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
            <div className="flex-1 min-w-0 md:max-w-[70%] md:pr-6 flex flex-col justify-center">
              <h1 className="text-xl sm:text-2xl font-bold break-words">Leave Management</h1>
              <p className="mt-1 text-slate-300 text-sm sm:text-base break-words">Request and track your leaves with ease</p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-lg transition-colors disabled:opacity-50 w-auto justify-center"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <LeaveBalanceCards balance={leaveBalance} />

        {/* Apply Leave Button */}
        <div className="flex justify-end">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Apply Leave
          </button>
        </div>

        <LeaveTable leaves={myLeaves} onCancel={handleCancelLeave} />
      </div>

      <LeaveFormModal
        isOpen={isModalOpen}
        onClose={onModalClose}
        formData={formData}
        setFormData={setFormData}
        document={document}
        setDocument={setDocument}
        onSubmit={onFormSubmit}
        isSubmitting={isSubmitting}
        error={error}
        minDateStr={minDateStr}
      />
    </DashboardLayout>
  );
};

export default LeavePage;
