import type { TaskCounts, FilterStatus } from '../../../../utils/taskUtils';

interface StatItem {
  label: string;
  value: number;
  color: string;
  border: string;
  dot: string;
  filterKey: FilterStatus;
}

const STAT_ITEMS: Omit<StatItem, 'value'>[] = [
  { label: 'Total',       color: 'text-gray-900',   border: 'border-gray-200',   dot: 'bg-gray-400',   filterKey: 'all'         },
  { label: 'Pending',     color: 'text-yellow-600', border: 'border-yellow-200', dot: 'bg-yellow-400', filterKey: 'pending'     },
  { label: 'In Progress', color: 'text-blue-600',   border: 'border-blue-200',   dot: 'bg-blue-400',   filterKey: 'in_progress' },
  { label: 'Completed',   color: 'text-green-600',  border: 'border-green-200',  dot: 'bg-green-400',  filterKey: 'completed'   },
  { label: 'Overdue',     color: 'text-red-600',    border: 'border-red-200',    dot: 'bg-red-400',    filterKey: 'overdue'     },
];

interface TaskStatsProps {
  counts: TaskCounts;
  onFilterChange: (key: FilterStatus) => void;
}

const TaskStats = ({ counts, onFilterChange }: TaskStatsProps) => {
  const countMap: Record<FilterStatus, number> = {
    all:         counts.all,
    pending:     counts.pending,
    in_progress: counts.in_progress,
    completed:   counts.completed,
    overdue:     counts.overdue,
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {STAT_ITEMS.map(s => (
        <div
          key={s.label}
          className={`bg-white rounded-xl border ${s.border} p-4 shadow-sm text-center cursor-pointer hover:shadow-md transition-all`}
          onClick={() => onFilterChange(s.filterKey)}
        >
          <div className={`w-2 h-2 rounded-full ${s.dot} mx-auto mb-2`} />
          <p className={`text-2xl font-bold ${s.color}`}>{countMap[s.filterKey]}</p>
          <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
        </div>
      ))}
    </div>
  );
};

export default TaskStats;
