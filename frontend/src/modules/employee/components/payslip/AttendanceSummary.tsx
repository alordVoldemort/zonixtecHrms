import { Briefcase } from 'lucide-react';
import type { PayslipData } from '../../../../utils/payslipUtils';

interface AttendanceSummaryProps {
  payslip: PayslipData;
}

const AttendanceSummary = ({ payslip }: AttendanceSummaryProps) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 sm:px-6 py-4 border-b border-blue-100">
      <h3 className="text-lg font-bold text-blue-800 flex items-center gap-2">
        <Briefcase className="w-5 h-5" />
        Attendance Summary
      </h3>
    </div>
    <div className="p-4 sm:p-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Working Days */}
        <div className="text-center p-4 bg-gray-50 rounded-xl border border-gray-100">
          <p className="text-3xl font-bold text-gray-900">{payslip.working_days || 24}</p>
          <p className="text-sm text-gray-600 mt-1">Working Days</p>
        </div>

        {/* Present Days */}
        <div className="text-center p-4 bg-green-50 rounded-xl border border-green-100">
          <p className="text-3xl font-bold text-green-600">{payslip.present_days || 0}</p>
          <p className="text-sm text-gray-600 mt-1">Present Days</p>
        </div>

        {/* Leave Days */}
        <div className="text-center p-4 bg-blue-50 rounded-xl border border-blue-100">
          <p className="text-3xl font-bold text-blue-600">{payslip.leave_days || 0}</p>
          <p className="text-sm text-gray-600 mt-1">Leave Days</p>
        </div>

        {/* LOP Days */}
        <div className="text-center p-4 bg-red-50 rounded-xl border border-red-100">
          <p className="text-3xl font-bold text-red-600">{payslip.lop_days || 0}</p>
          <p className="text-sm text-gray-600 mt-1">LOP Days</p>
          {(payslip.lop_days || 0) > 0 && payslip.per_day_salary ? (
            <p className="text-xs text-red-400 mt-0.5">
              ₹{(payslip.per_day_salary || 0).toFixed(2)}/day
            </p>
          ) : null}
        </div>

        {/* Late Marks */}
        <div className="text-center p-4 bg-orange-50 rounded-xl border border-orange-100">
          <p className="text-3xl font-bold text-orange-600">{payslip.late_marks || 0}</p>
          <p className="text-sm text-gray-600 mt-1">Late Marks</p>
          {payslip.late_penalty && payslip.late_penalty !== 'none' && (
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                payslip.late_penalty === 'full_day'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-orange-100 text-orange-700'
              }`}
            >
              {payslip.late_penalty === 'full_day' ? '1 Day Penalty' : '½ Day Penalty'}
            </span>
          )}
        </div>

        {/* Absent Days */}
        <div className="text-center p-4 bg-rose-50 rounded-xl border border-rose-100">
          <p className="text-3xl font-bold text-rose-600">{payslip.absent_days || 0}</p>
          <p className="text-sm text-gray-600 mt-1">Absent Days</p>
        </div>
      </div>

      {/* LOP Breakdown */}
      {(payslip.lop_days || 0) > 0 && payslip.lop_breakdown && (
        <div className="mt-4 bg-red-50 border border-red-100 rounded-xl p-4">
          <h4 className="font-semibold text-red-800 text-sm mb-3">LOP Breakdown</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            {payslip.lop_breakdown.from_absent > 0 && (
              <div className="flex justify-between bg-white rounded-lg px-3 py-2">
                <span className="text-gray-600">Absent (no leave)</span>
                <span className="font-semibold text-red-600">
                  {payslip.lop_breakdown.from_absent}
                </span>
              </div>
            )}
            {payslip.lop_breakdown.from_leaves > 0 && (
              <div className="flex justify-between bg-white rounded-lg px-3 py-2">
                <span className="text-gray-600">Leave (no balance)</span>
                <span className="font-semibold text-red-600">
                  {payslip.lop_breakdown.from_leaves}
                </span>
              </div>
            )}
            {payslip.lop_breakdown.from_late_penalty > 0 && (
              <div className="flex justify-between bg-white rounded-lg px-3 py-2">
                <span className="text-gray-600">Late penalty</span>
                <span className="font-semibold text-red-600">
                  {payslip.lop_breakdown.from_late_penalty}
                </span>
              </div>
            )}
            {payslip.lop_breakdown.from_half_day_att > 0 && (
              <div className="flex justify-between bg-white rounded-lg px-3 py-2">
                <span className="text-gray-600">Half-day (late)</span>
                <span className="font-semibold text-red-600">
                  {payslip.lop_breakdown.from_half_day_att}
                </span>
              </div>
            )}
            {payslip.lop_breakdown.from_half_day_req > 0 && (
              <div className="flex justify-between bg-white rounded-lg px-3 py-2">
                <span className="text-gray-600">Half-day request</span>
                <span className="font-semibold text-red-600">
                  {payslip.lop_breakdown.from_half_day_req}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  </div>
);

export default AttendanceSummary;
