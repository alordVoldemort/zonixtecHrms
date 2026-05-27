import { CheckCircle2, Calendar, Clock } from 'lucide-react';
import { Card } from '../../../../components/ui';
import { PieChart, LineChart } from './Charts';
import type { ChartSegment, BarChartData, TaskMetrics, AttendanceMetrics } from '../types';

interface ChartsRowProps {
  taskMetrics: TaskMetrics;
  attendanceMetrics: AttendanceMetrics;
  taskDistributionData: ChartSegment[];
  attendanceDistributionData: ChartSegment[];
  dailyLogsData: BarChartData[];
  weeklyTimeTotal: number;
}

const ChartLegend = ({ data }: { data: ChartSegment[] }) => (
  <div className="grid grid-cols-2 gap-2 sm:gap-2.5 mt-4 sm:mt-5 w-full">
    {data.map((item, i) => (
      <div key={i} className="flex items-center gap-1.5 sm:gap-2 bg-white/80 backdrop-blur-sm rounded-lg p-1.5 sm:p-2.5 shadow-sm hover:shadow-md transition-shadow">
        <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0 shadow-sm ring-2 ring-white" style={{ backgroundColor: item.color }} />
        <span className="text-gray-700 font-medium truncate text-[10px] sm:text-sm">{item.label}</span>
        <span className="font-bold ml-auto tabular-nums text-[10px] sm:text-sm" style={{ color: item.color }}>{item.value}</span>
      </div>
    ))}
  </div>
);

export const ChartsRow = ({
  taskMetrics,
  attendanceMetrics,
  taskDistributionData,
  attendanceDistributionData,
  dailyLogsData,
  weeklyTimeTotal
}: ChartsRowProps) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
    {/* Task Distribution Pie Chart */}
    <Card className="group relative p-4 sm:p-5 md:p-6 border-0 bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300 overflow-hidden">
      <div className="absolute top-0 right-0 w-24 sm:w-32 md:w-40 h-24 sm:h-32 md:h-40 bg-gradient-to-br from-emerald-200/50 to-teal-200/50 rounded-full blur-3xl pointer-events-none" />
      <h3 className="relative text-sm md:text-base font-bold mb-4 md:mb-5 flex items-center gap-2 md:gap-3">
        <div className="p-1.5 sm:p-2 md:p-2.5 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg md:rounded-xl shadow-lg shadow-emerald-500/30">
          <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-white" />
        </div>
        <span className="text-gray-800">Task Distribution</span>
      </h3>
      {taskMetrics.totalTasks === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 md:py-8">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white/60 flex items-center justify-center mb-3 shadow-inner">
            <CheckCircle2 className="w-10 h-10 sm:w-14 sm:h-14 text-gray-300" />
          </div>
          <p className="text-gray-600 font-medium text-sm">No tasks assigned yet</p>
          <p className="text-gray-400 text-xs mt-1 text-center">Tasks will appear here once assigned</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-200/30 to-teal-200/30 rounded-full blur-xl" />
            <div className="hidden sm:block"><PieChart data={taskDistributionData} size={160} /></div>
            <div className="sm:hidden"><PieChart data={taskDistributionData} size={140} /></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-2xl sm:text-3xl font-black text-gray-800">{taskMetrics.totalTasks}</p>
                <p className="text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">Total</p>
              </div>
            </div>
          </div>
          <ChartLegend data={taskDistributionData} />
        </div>
      )}
    </Card>

    {/* Attendance Distribution Pie Chart */}
    <Card className="group relative p-4 sm:p-5 md:p-6 border-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 overflow-hidden">
      <div className="absolute top-0 right-0 w-24 sm:w-32 md:w-40 h-24 sm:h-32 md:h-40 bg-gradient-to-br from-blue-200/50 to-indigo-200/50 rounded-full blur-3xl pointer-events-none" />
      <h3 className="relative text-sm md:text-base font-bold mb-4 md:mb-5 flex items-center gap-2 md:gap-3">
        <div className="p-1.5 sm:p-2 md:p-2.5 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-lg md:rounded-xl shadow-lg shadow-blue-500/30">
          <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-white" />
        </div>
        <span className="text-gray-800">Attendance Overview</span>
      </h3>
      {attendanceMetrics.workingDays === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 md:py-8">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white/60 flex items-center justify-center mb-3 shadow-inner">
            <Calendar className="w-10 h-10 sm:w-14 sm:h-14 text-gray-300" />
          </div>
          <p className="text-gray-600 font-medium text-sm">No attendance data yet</p>
          <p className="text-gray-400 text-xs mt-1 text-center">Data will appear after first punch</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-200/30 to-indigo-200/30 rounded-full blur-xl" />
            <div className="hidden sm:block"><PieChart data={attendanceDistributionData} size={160} /></div>
            <div className="sm:hidden"><PieChart data={attendanceDistributionData} size={140} /></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-xl sm:text-3xl font-black text-gray-800">{attendanceMetrics.attendanceRate}%</p>
                <p className="text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wider">Rate</p>
              </div>
            </div>
          </div>
          <ChartLegend data={attendanceDistributionData} />
        </div>
      )}
    </Card>

    {/* Time Logged Bar Chart */}
    <Card className="group relative p-4 sm:p-5 md:p-6 border-0 bg-gradient-to-br from-purple-50 via-fuchsia-50 to-pink-50 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 overflow-hidden sm:col-span-2 lg:col-span-1">
      <div className="absolute top-0 right-0 w-24 sm:w-32 md:w-40 h-24 sm:h-32 md:h-40 bg-gradient-to-br from-purple-200/50 to-pink-200/50 rounded-full blur-3xl pointer-events-none" />
      <div className="relative flex items-center justify-between mb-4 md:mb-5">
        <h3 className="text-sm md:text-base font-bold flex items-center gap-2 md:gap-3">
          <div className="p-1.5 sm:p-2 md:p-2.5 bg-gradient-to-br from-purple-400 to-fuchsia-500 rounded-lg md:rounded-xl shadow-lg shadow-purple-500/30">
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-white" />
          </div>
          <div>
            <span className="text-gray-800 block">Time Logged</span>
            <p className="text-[10px] sm:text-xs font-normal text-gray-500">Last 7 days</p>
          </div>
        </h3>
        <div className="text-right bg-white/80 backdrop-blur-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg md:rounded-xl shadow-sm">
          <p className="text-lg sm:text-xl md:text-2xl font-black text-purple-600">{weeklyTimeTotal.toFixed(1)}h</p>
          <p className="text-[10px] sm:text-xs font-medium text-gray-500">This Week</p>
        </div>
      </div>
      <div className="relative flex justify-center py-2 overflow-x-auto">
        <div className="hidden md:block"><LineChart data={dailyLogsData} width={280} height={180} color="#a855f7" /></div>
        <div className="hidden sm:block md:hidden"><LineChart data={dailyLogsData} width={260} height={160} color="#a855f7" /></div>
        <div className="sm:hidden"><LineChart data={dailyLogsData} width={240} height={140} color="#a855f7" /></div>
      </div>
      <div className="flex items-center justify-between mt-3 px-1">
        <div className="flex items-center gap-1.5 bg-white/80 backdrop-blur-sm px-2.5 py-1 rounded-full shadow-sm">
          <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 shadow-sm" />
          <span className="text-gray-600 text-[10px] sm:text-xs font-medium">Hours/day</span>
        </div>
        {weeklyTimeTotal === 0 && (
          <span className="text-[10px] sm:text-xs text-purple-500 bg-purple-100 px-2 py-0.5 rounded-full">No activity</span>
        )}
      </div>
    </Card>
  </div>
);
