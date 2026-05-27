import { CheckCircle2, Clock, Calendar, Monitor, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AttendanceSummary } from '../../../../utils/dashboardUtils';

interface AttendanceSummaryProps {
  summary: AttendanceSummary;
}

interface AttendanceTile {
  key: keyof AttendanceSummary;
  label: string;
  Icon: LucideIcon;
  colorClasses: string;
  textClass: string;
  iconClass: string;
  bodyClass: string;
}

const TILES: AttendanceTile[] = [
  {
    key:          'present',
    label:        'Present',
    Icon:         CheckCircle2,
    colorClasses: 'from-green-100 via-green-50 to-white border-green-200',
    textClass:    'text-green-700',
    iconClass:    'text-green-500',
    bodyClass:    'text-green-900',
  },
  {
    key:          'wfh',
    label:        'Work From Home',
    Icon:         Monitor,
    colorClasses: 'from-blue-100 via-blue-50 to-white border-blue-200',
    textClass:    'text-blue-700',
    iconClass:    'text-blue-500',
    bodyClass:    'text-blue-900',
  },
  {
    key:          'halfDay',
    label:        'Half Day',
    Icon:         Clock,
    colorClasses: 'from-yellow-100 via-yellow-50 to-white border-yellow-200',
    textClass:    'text-yellow-700',
    iconClass:    'text-yellow-500',
    bodyClass:    'text-yellow-900',
  },
  {
    key:          'leave',
    label:        'Leave',
    Icon:         Calendar,
    colorClasses: 'from-purple-100 via-purple-50 to-white border-purple-200',
    textClass:    'text-purple-700',
    iconClass:    'text-purple-500',
    bodyClass:    'text-purple-900',
  },
  {
    key:          'absent',
    label:        'Absent',
    Icon:         Zap,
    colorClasses: 'from-red-100 via-red-50 to-white border-red-200',
    textClass:    'text-red-700',
    iconClass:    'text-red-500',
    bodyClass:    'text-red-900',
  },
];

export function AttendanceSummaryCards({ summary }: AttendanceSummaryProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-4 md:gap-6 min-w-0">
      {TILES.map(({ key, label, Icon, colorClasses, textClass, iconClass, bodyClass }) => (
        <div
          key={key}
          className={`relative rounded-2xl bg-gradient-to-br ${colorClasses} p-6 shadow group hover:shadow-lg transition-all border flex flex-col items-center justify-center text-center h-full w-full min-w-0`}
        >
          <Icon className={`w-12 h-12 mb-2 ${iconClass}`} />
          <span className={`text-4xl font-extrabold drop-shadow ${textClass}`}>
            {summary[key]}
          </span>
          <span className={`mt-2 text-sm font-semibold ${bodyClass}`}>
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
