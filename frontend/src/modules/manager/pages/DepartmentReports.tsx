import { useState, useEffect, type ChangeEvent } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Card, Button, Select, Input } from '../../../components/ui';
import { 
  Download,
  Calendar,
  Users,
  Clock,
  TrendingUp,
  TrendingDown,
  BarChart3
} from 'lucide-react';
import { format, subMonths } from 'date-fns';

interface AttendanceReport {
  month: string;
  total_working_days: number;
  avg_attendance_rate: number;
  total_leaves: number;
  total_absences: number;
}

interface TeamReport {
  team_name: string;
  team_lead: string;
  members: number;
  avg_attendance: number;
  total_leaves: number;
  avg_working_hours: string;
}

export const DepartmentReports: React.FC = () => {
  const [attendanceReports, setAttendanceReports] = useState<AttendanceReport[]>([]);
  const [teamReports, setTeamReports] = useState<TeamReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reportType, setReportType] = useState<'attendance' | 'team'>('attendance');
  const [dateRange, setDateRange] = useState({
    start: format(subMonths(new Date(), 3), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  useEffect(() => {
    const mockAttendanceReports: AttendanceReport[] = [
      { month: 'January 2025', total_working_days: 23, avg_attendance_rate: 92, total_leaves: 35, total_absences: 8 },
      { month: 'December 2024', total_working_days: 21, avg_attendance_rate: 88, total_leaves: 42, total_absences: 12 },
      { month: 'November 2024', total_working_days: 22, avg_attendance_rate: 95, total_leaves: 28, total_absences: 5 },
      { month: 'October 2024', total_working_days: 23, avg_attendance_rate: 91, total_leaves: 38, total_absences: 10 },
    ];

    const mockTeamReports: TeamReport[] = [
      { team_name: 'Frontend Team', team_lead: 'Arun Mehta', members: 12, avg_attendance: 94, total_leaves: 15, avg_working_hours: '8h 45m' },
      { team_name: 'Backend Team', team_lead: 'Vikram Singh', members: 10, avg_attendance: 92, total_leaves: 12, avg_working_hours: '9h 00m' },
      { team_name: 'QA Team', team_lead: 'Sneha Reddy', members: 8, avg_attendance: 88, total_leaves: 18, avg_working_hours: '8h 30m' },
      { team_name: 'DevOps Team', team_lead: 'Neha Gupta', members: 5, avg_attendance: 96, total_leaves: 5, avg_working_hours: '9h 15m' },
    ];

    setAttendanceReports(mockAttendanceReports);
    setTeamReports(mockTeamReports);
    setIsLoading(false);
  }, [dateRange]);

  const handleExport = (_exportFormat: 'pdf' | 'excel') => {
    // TODO: Implement export functionality
  };

  if (isLoading) {
    return <DashboardLayout role="manager" title="Department Reports">
      <div className="flex items-center justify-center h-64">Loading...</div>
    </DashboardLayout>;
  }

  return (
    <DashboardLayout role="manager" title="Department Reports">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Department Reports</h1>
              <p className="mt-1 text-blue-100">Comprehensive analytics and performance insights</p>
            </div>
            <div className="flex items-center gap-2">
              <Button className="bg-white text-blue-600 hover:bg-blue-50" onClick={() => handleExport('excel')}>
                <Download className="w-4 h-4 mr-2" />
                Export Excel
              </Button>
              <Button className="bg-white text-blue-600 hover:bg-blue-50" onClick={() => handleExport('pdf')}>
                <Download className="w-4 h-4 mr-2" />
                Export PDF
              </Button>
            </div>
          </div>
        </div>

      {/* Filters */}
      <Card>
        <div className="p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Report Filters</h2>
          <div className="flex flex-col md:flex-row gap-4">
            <Select
              label="Report Type"
              value={reportType}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setReportType(e.target.value as 'attendance' | 'team')}
              options={[
                { value: 'attendance', label: 'Attendance Report' },
                { value: 'team', label: 'Team Report' },
              ]}
              className="w-full md:w-48"
            />
            <Input
              label="From"
              type="date"
              value={dateRange.start}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setDateRange({ ...dateRange, start: e.target.value })}
              className="w-full md:w-40"
            />
            <Input
              label="To"
              type="date"
              value={dateRange.end}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setDateRange({ ...dateRange, end: e.target.value })}
              className="w-full md:w-40"
            />
          </div>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 font-medium">Avg Attendance</p>
              <p className="text-3xl font-bold text-green-600 mt-2">91.5%</p>
              <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +2.3% from last quarter
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-green-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 font-medium">Total Leaves</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">143</p>
              <p className="text-xs text-gray-500 mt-2">This quarter</p>
            </div>
            <Calendar className="h-8 w-8 text-blue-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 font-medium">Total Employees</p>
              <p className="text-3xl font-bold text-purple-600 mt-2">45</p>
              <p className="text-xs text-gray-500 mt-2">Across 4 teams</p>
            </div>
            <Users className="h-8 w-8 text-purple-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all duration-300">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-yellow-50 group-hover:bg-yellow-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 font-medium">Avg Working Hours</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">8h 52m</p>
              <p className="text-xs text-gray-500 mt-2">Per day</p>
            </div>
            <Clock className="h-8 w-8 text-yellow-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Report Table */}
      {reportType === 'attendance' ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Monthly Attendance Summary</h2>
              <p className="text-xs text-gray-500 mt-1">Track attendance metrics across months</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Month</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Working Days</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Attendance Rate</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Total Leaves</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Absences</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attendanceReports.map((report, index) => (
                  <tr key={report.month} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-900">{report.month}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-gray-600">{report.total_working_days}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`font-semibold px-3 py-1 rounded-full ${report.avg_attendance_rate >= 90 ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                        {report.avg_attendance_rate}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-gray-600">{report.total_leaves}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-red-600 font-medium">{report.total_absences}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {index < attendanceReports.length - 1 ? (
                        report.avg_attendance_rate > attendanceReports[index + 1].avg_attendance_rate ? (
                          <div className="flex items-center justify-center gap-1 text-green-600">
                            <TrendingUp className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1 text-red-600">
                            <TrendingDown className="w-4 h-4" />
                          </div>
                        )
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
              <Users className="w-6 h-6 text-cyan-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Team Performance Summary</h2>
              <p className="text-xs text-gray-500 mt-1">Performance metrics for each team</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Team</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Team Lead</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Members</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Avg Attendance</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Leaves Taken</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase">Avg Hours/Day</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {teamReports.map((report) => (
                  <tr key={report.team_name} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-gray-900">{report.team_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">{report.team_lead}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-semibold text-sm">{report.members}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`font-semibold px-3 py-1 rounded-full ${report.avg_attendance >= 90 ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                        {report.avg_attendance}%
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-gray-600">{report.total_leaves}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center font-semibold text-gray-900">{report.avg_working_hours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </DashboardLayout>
  );
};

export default DepartmentReports;
