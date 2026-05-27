import { Calendar, CheckCircle2 } from 'lucide-react';
import { Card } from '../../../../components/ui';
import type { TaskMetrics, AttendanceMetrics } from '../types';

interface DetailedMetricsProps {
  taskMetrics: TaskMetrics;
  attendanceMetrics: AttendanceMetrics;
}

/* Reusable progress bar row */
const ProgressRow = ({ label, value, dotColor, barGradient, hoverBg }: {
  label: string; value: number; dotColor: string; barGradient: string; hoverBg: string;
}) => (
  <div className={`flex items-center justify-between p-2 sm:p-2.5 md:p-3 rounded-lg md:rounded-xl bg-gradient-to-r from-gray-50 to-transparent ${hoverBg} transition-colors`}>
    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
      <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${dotColor}`} />
      <span className="text-[11px] sm:text-xs md:text-sm text-gray-700 font-medium truncate">{label}</span>
    </div>
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="w-16 sm:w-24 md:w-32 bg-gray-200 rounded-full h-1.5 sm:h-2 overflow-hidden">
        <div className={`${barGradient} rounded-full h-full transition-all duration-700`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      <span className="font-bold text-gray-800 w-10 sm:w-12 text-right tabular-nums text-xs sm:text-sm">{value}%</span>
    </div>
  </div>
);

/* Reusable stat chip */
const StatChip = ({ label, value, colorClasses }: {
  label: string; value: number; colorClasses: { bg: string; border: string; text: string; value: string };
}) => (
  <div className={`flex items-center justify-between p-2 sm:p-2.5 md:p-3 bg-gradient-to-br ${colorClasses.bg} rounded-lg md:rounded-xl border ${colorClasses.border} hover:shadow-md transition-all`}>
    <span className={`${colorClasses.text} font-semibold text-[11px] sm:text-xs md:text-sm`}>{label}</span>
    <span className={`text-lg sm:text-xl md:text-2xl font-black ${colorClasses.value} tabular-nums`}>{value}</span>
  </div>
);

export const DetailedMetrics = ({ taskMetrics, attendanceMetrics }: DetailedMetricsProps) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 md:gap-6">
    {/* Attendance Metrics */}
    <Card className="relative p-4 sm:p-5 md:p-6 border-0 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 overflow-hidden">
      <div className="absolute top-0 right-0 w-28 sm:w-32 h-28 sm:h-32 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full blur-3xl opacity-60 pointer-events-none" />
      <div className="relative flex items-center gap-2 sm:gap-3 mb-4 sm:mb-5 md:mb-6">
        <div className="p-2 sm:p-2.5 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-lg md:rounded-xl shadow-lg shadow-blue-500/30">
          <Calendar className="w-4 h-4 md:w-5 md:h-5 text-white" />
        </div>
        <div>
          <h3 className="text-sm md:text-base font-bold text-gray-800">Attendance Metrics</h3>
          <p className="text-[10px] sm:text-xs text-gray-500">This month's summary</p>
        </div>
      </div>
      <div className="relative space-y-2.5 sm:space-y-3 md:space-y-4">
        <ProgressRow label="Attendance Rate" value={attendanceMetrics.attendanceRate} dotColor="bg-green-500" barGradient="bg-gradient-to-r from-green-400 to-emerald-500" hoverBg="hover:from-green-50" />
        <ProgressRow label="Punctuality Rate" value={attendanceMetrics.punctualityRate} dotColor="bg-blue-500" barGradient="bg-gradient-to-r from-blue-400 to-indigo-500" hoverBg="hover:from-blue-50" />
        <div className="border-t border-gray-100 pt-3 sm:pt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-2.5 md:gap-3">
            <StatChip label="Present" value={attendanceMetrics.present} colorClasses={{ bg: 'from-green-50 to-emerald-50', border: 'border-green-100', text: 'text-green-700', value: 'text-green-600' }} />
            <StatChip label="Late" value={attendanceMetrics.late} colorClasses={{ bg: 'from-amber-50 to-yellow-50', border: 'border-amber-100', text: 'text-amber-700', value: 'text-amber-600' }} />
            <StatChip label="WFH" value={attendanceMetrics.wfh} colorClasses={{ bg: 'from-blue-50 to-indigo-50', border: 'border-blue-100', text: 'text-blue-700', value: 'text-blue-600' }} />
            <StatChip label="Absent" value={attendanceMetrics.absent} colorClasses={{ bg: 'from-red-50 to-rose-50', border: 'border-red-100', text: 'text-red-700', value: 'text-red-600' }} />
          </div>
        </div>
      </div>
    </Card>

    {/* Task Performance */}
    <Card className="relative p-4 sm:p-5 md:p-6 border-0 hover:shadow-xl hover:shadow-green-500/5 transition-all duration-300 overflow-hidden">
      <div className="absolute top-0 right-0 w-28 sm:w-32 h-28 sm:h-32 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full blur-3xl opacity-60 pointer-events-none" />
      <div className="relative flex items-center gap-2 sm:gap-3 mb-4 sm:mb-5 md:mb-6">
        <div className="p-2 sm:p-2.5 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg md:rounded-xl shadow-lg shadow-green-500/30">
          <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5 text-white" />
        </div>
        <div>
          <h3 className="text-sm md:text-base font-bold text-gray-800">Task Performance</h3>
          <p className="text-[10px] sm:text-xs text-gray-500">Overall task statistics</p>
        </div>
      </div>
      <div className="relative space-y-2.5 sm:space-y-3 md:space-y-4">
        <ProgressRow label="Completion Rate" value={taskMetrics.completionRate} dotColor="bg-green-500" barGradient="bg-gradient-to-r from-green-400 to-emerald-500" hoverBg="hover:from-green-50" />
        <ProgressRow label="On-Time Delivery" value={taskMetrics.onTimeRate} dotColor="bg-blue-500" barGradient="bg-gradient-to-r from-blue-400 to-indigo-500" hoverBg="hover:from-blue-50" />
        <ProgressRow
          label="Time Efficiency"
          value={taskMetrics.efficiencyRate}
          dotColor={taskMetrics.efficiencyRate >= 100 ? 'bg-green-500' : 'bg-amber-500'}
          barGradient={taskMetrics.efficiencyRate >= 100
            ? 'bg-gradient-to-r from-green-400 to-emerald-500'
            : 'bg-gradient-to-r from-amber-400 to-orange-500'}
          hoverBg="hover:from-purple-50"
        />
        <div className="border-t border-gray-100 pt-3 sm:pt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-2.5 md:gap-3">
            <StatChip label="Total" value={taskMetrics.totalTasks} colorClasses={{ bg: 'from-slate-50 to-gray-50', border: 'border-gray-200', text: 'text-gray-700', value: 'text-gray-700' }} />
            <StatChip label="Done" value={taskMetrics.completedTasks} colorClasses={{ bg: 'from-green-50 to-emerald-50', border: 'border-green-100', text: 'text-green-700', value: 'text-green-600' }} />
            <StatChip label="Active" value={taskMetrics.inProgressTasks} colorClasses={{ bg: 'from-blue-50 to-indigo-50', border: 'border-blue-100', text: 'text-blue-700', value: 'text-blue-600' }} />
            <StatChip label="Overdue" value={taskMetrics.overdueTasks} colorClasses={{ bg: 'from-red-50 to-rose-50', border: 'border-red-100', text: 'text-red-700', value: 'text-red-600' }} />
          </div>
        </div>
      </div>
    </Card>
  </div>
);
