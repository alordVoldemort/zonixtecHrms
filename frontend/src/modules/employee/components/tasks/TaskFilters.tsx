import type { FilterTab, FilterStatus } from '../../../../utils/taskUtils';

interface TaskFiltersProps {
  tabs: FilterTab[];
  activeFilter: FilterStatus;
  onFilterChange: (key: FilterStatus) => void;
}

const TaskFilters = ({ tabs, activeFilter, onFilterChange }: TaskFiltersProps) => (
  <div className="bg-white border border-gray-200 rounded-xl p-1 shadow-sm overflow-x-auto">
    <div className="flex gap-1 min-w-max sm:min-w-0 sm:flex-wrap">
      {tabs.map(tab => (
        <button
          key={tab.key}
          onClick={() => onFilterChange(tab.key)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
            activeFilter === tab.key
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          {tab.label}
          <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
            activeFilter === tab.key ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
          }`}>
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  </div>
);

export default TaskFilters;
