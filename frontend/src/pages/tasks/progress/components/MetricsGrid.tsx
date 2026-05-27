import { CheckCircle2, Target, Zap, Timer, TrendingUp } from 'lucide-react';
import type { TaskMetrics } from '../types';
import { formatTime } from '../utils';

interface MetricsGridProps {
  taskMetrics: TaskMetrics;
}

const MetricCard = ({
  label,
  value,
  subtitle,
  gradientFrom,
  gradientTo,
  accentColor,
  shadowColor,
  icon: Icon,
}: {
  label: string;
  value: string;
  subtitle: React.ReactNode;
  gradientFrom: string;
  gradientTo: string;
  accentColor: string;
  shadowColor: string;
  icon: React.ComponentType<{ className?: string }>;
}) => (
  <div
    className="group relative p-3 sm:p-4 md:p-5 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 overflow-hidden"
    style={{ backgroundImage: `linear-gradient(to bottom right, white, ${gradientTo})` }}
  >
    <div className={`absolute top-0 left-0 w-1 sm:w-1.5 h-full bg-gradient-to-b ${accentColor} rounded-l-xl`} />
    <div className="absolute -top-8 -right-8 w-16 sm:w-20 md:w-24 h-16 sm:h-20 md:h-24 rounded-full opacity-10 group-hover:scale-150 transition-transform duration-500"
      style={{ background: gradientFrom }} />
    <div className="relative flex items-start justify-between gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider" style={{ color: gradientFrom }}>{label}</p>
        <p className="text-xl sm:text-2xl md:text-3xl font-black mt-1 md:mt-2 text-gray-900 tabular-nums">{value}</p>
        <div className="text-[10px] sm:text-xs md:text-sm text-gray-500 mt-1">{subtitle}</div>
      </div>
      <div className="p-2 sm:p-2.5 md:p-3 rounded-lg md:rounded-xl shadow-lg shrink-0"
        style={{ backgroundImage: `linear-gradient(to bottom right, ${gradientFrom}, ${shadowColor})` }}>
        <Icon className="w-4 h-4 md:w-5 md:h-5 text-white" />
      </div>
    </div>
  </div>
);

export const MetricsGrid = ({ taskMetrics }: MetricsGridProps) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
    <MetricCard
      label="Completion"
      value={`${taskMetrics.completionRate}%`}
      subtitle={
        <>
          <span className="text-green-600 font-bold">{taskMetrics.completedTasks}</span>
          <span className="text-gray-400">/{taskMetrics.totalTasks}</span>
        </>
      }
      gradientFrom="#22c55e"
      gradientTo="#f0fdf4"
      accentColor="from-green-400 to-emerald-600"
      shadowColor="#10b981"
      icon={CheckCircle2}
    />

    <MetricCard
      label="On-Time"
      value={`${taskMetrics.onTimeRate}%`}
      subtitle={
        <>
          <span className="text-blue-600 font-bold">{taskMetrics.completedTasks - taskMetrics.overdueTasks}</span>
          <span className="text-gray-400"> on time</span>
        </>
      }
      gradientFrom="#3b82f6"
      gradientTo="#eff6ff"
      accentColor="from-blue-400 to-indigo-600"
      shadowColor="#6366f1"
      icon={Target}
    />

    <MetricCard
      label="Efficiency"
      value={`${taskMetrics.efficiencyRate}%`}
      subtitle={
        taskMetrics.efficiencyRate >= 100 ? (
          <span className="text-green-600 font-medium inline-flex items-center gap-0.5">
            <TrendingUp className="w-3 h-3" /> <span className="hidden md:inline">Ahead</span>
          </span>
        ) : (
          <span className="text-amber-600 font-medium">Behind</span>
        )
      }
      gradientFrom="#a855f7"
      gradientTo="#faf5ff"
      accentColor="from-purple-400 to-fuchsia-600"
      shadowColor="#d946ef"
      icon={Zap}
    />

    <MetricCard
      label="Avg Time"
      value={taskMetrics.avgTimePerTask > 0 ? `${taskMetrics.avgTimePerTask}h` : 'N/A'}
      subtitle={
        taskMetrics.totalTimeMinutes > 0 ? (
          <span className="font-medium">{formatTime(taskMetrics.totalTimeMinutes)}</span>
        ) : (
          <span className="text-gray-400">No logs</span>
        )
      }
      gradientFrom="#f59e0b"
      gradientTo="#fffbeb"
      accentColor="from-amber-400 to-orange-600"
      shadowColor="#ea580c"
      icon={Timer}
    />
  </div>
);
