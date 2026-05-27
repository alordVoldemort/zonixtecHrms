import { Badge } from '../../../../components/ui';
import { LEAVE_TYPE_LABELS } from '../../../../config/constants';
import type { AttendanceStatus } from '../../../../types';

interface AttendanceBadgeProps {
  status: AttendanceStatus;
  leaveType?: string | null;
}

type BadgeVariant = 'success' | 'warning' | 'info' | 'purple' | 'danger';

const STATUS_CONFIG: Record<
  AttendanceStatus,
  { variant: BadgeVariant; label: string; icon: string }
> = {
  present:  { variant: 'success', label: 'Present',  icon: '🟢' },
  half_day: { variant: 'warning', label: 'Half Day', icon: '🟡' },
  wfh:      { variant: 'info',    label: 'WFH',      icon: '🔵' },
  holiday:  { variant: 'purple',  label: 'Holiday',  icon: '🟣' },
  absent:   { variant: 'danger',  label: 'Absent',   icon: '🔴' },
  leave:    { variant: 'warning', label: 'Leave',    icon: '🟠' },
};

export function AttendanceBadge({ status, leaveType }: AttendanceBadgeProps) {
  if (status === 'leave' && leaveType === 'earned') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-300">
        💼 Paid Leave
      </span>
    );
  }

  const config = STATUS_CONFIG[status] ?? {
    variant: 'info' as BadgeVariant,
    label: status,
    icon: '',
  };

  const label =
    status === 'leave' && leaveType
      ? (LEAVE_TYPE_LABELS[leaveType] ?? 'Leave')
      : config.label;

  return (
    <Badge variant={config.variant}>
      <span className="mr-1">{config.icon}</span>
      {label}
    </Badge>
  );
}
