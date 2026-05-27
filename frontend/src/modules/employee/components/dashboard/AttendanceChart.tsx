import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Card } from '../../../../components/ui';
import { ATTENDANCE_COLORS } from '../../../../config/constants';

interface AttendanceChartProps {
  data: {
    present: number;
    halfDay: number;
    wfh: number;
    leave: number;
    absent: number;
  };
  type?: 'pie' | 'bar';
}

const AttendanceChart = ({ data, type = 'pie' }: AttendanceChartProps) => {
  const pieData = [
    { name: 'Present', value: data.present, color: ATTENDANCE_COLORS.present },
    { name: 'Half Day', value: data.halfDay, color: ATTENDANCE_COLORS.half_day },
    { name: 'WFH', value: data.wfh, color: ATTENDANCE_COLORS.wfh },
    { name: 'Leave', value: data.leave, color: ATTENDANCE_COLORS.leave },
    { name: 'Absent', value: data.absent, color: ATTENDANCE_COLORS.absent },
  ].filter((item) => item.value > 0);

  if (type === 'bar') {
    return (
      <Card title="Monthly Attendance">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pieData}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6">
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Attendance Summary">
      <div className="flex items-center gap-6">
        <div className="h-48 w-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 space-y-2">
          {pieData.map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-sm text-gray-600">{item.name}</span>
              </div>
              <span className="text-sm font-medium text-gray-900">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

export default AttendanceChart;
