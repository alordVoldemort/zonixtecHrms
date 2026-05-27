import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { Badge } from '../../components/ui';
import { attendanceService } from '../../services';
import { Clock, CheckCircle, AlertCircle, Calendar } from 'lucide-react';
import type { Attendance } from '../../types';

const TeamLeadAttendancePage = () => {
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [stats, setStats] = useState({
    totalPresent: 0,
    totalAbsent: 0,
    totalHalfDay: 0,
    currentMonth: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => {
    fetchAttendanceData();
  }, [selectedMonth]);

  const fetchAttendanceData = async () => {
    setIsLoading(true);
    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const recordsRes = await attendanceService.getMonthlyAttendance(month, year);

      if (recordsRes.success && recordsRes.data) {
        const records = recordsRes.data.records as unknown as Attendance[];
        setAttendanceRecords(records);
        
        // Calculate stats from records
        const present = records.filter((r) => r.status === 'present').length;
        const absent = records.filter((r) => r.status === 'absent').length;
        const halfday = records.filter((r) => r.status === 'half_day').length;
        
        setStats({
          totalPresent: present,
          totalAbsent: absent,
          totalHalfDay: halfday,
          currentMonth: `${month}/${year}`,
        });
      }
    } catch (error) {
      // Failed to fetch attendance data
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
      present: 'success',
      absent: 'danger',
      half_day: 'warning',
      leave: 'info',
      wfh: 'info',
      holiday: 'info',
    };
    const labels: Record<string, string> = {
      present: 'Present',
      absent: 'Absent',
      half_day: 'Half Day',
      leave: 'On Leave',
      wfh: 'Work From Home',
      holiday: 'Holiday',
    };
    return <Badge variant={variants[status] || 'info'}>{labels[status] || status}</Badge>;
  };

  return (
    <DashboardLayout role="team_lead" title="My Attendance">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative">
            <h1 className="text-2xl font-bold">My Attendance</h1>
            <p className="mt-1 text-green-100">Track your personal attendance records and statistics</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Present</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{stats.totalPresent}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Absent</p>
                <p className="text-3xl font-bold text-red-600 mt-2">{stats.totalAbsent}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-500 opacity-20" />
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-yellow-50 group-hover:bg-yellow-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Half Days</p>
                <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.totalHalfDay}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500 opacity-20" />
            </div>
          </div>

          <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500">Current Month</p>
                <p className="text-2xl font-bold text-blue-600 mt-2">{stats.currentMonth}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-500 opacity-20" />
            </div>
          </div>
        </div>

        {/* Attendance Records Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Attendance Records</h2>
              <p className="text-sm text-gray-500 mt-1">Your monthly attendance history</p>
            </div>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Loading attendance data...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Day</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Check In</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Check Out</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Hours Worked</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {attendanceRecords.length > 0 ? (
                    attendanceRecords.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{new Date(record.date).toLocaleDateString()}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{new Date(record.date).toLocaleDateString('en-US', { weekday: 'short' })}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{record.punchIn || '-'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{record.punchOut || '-'}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{record.workingHours ? `${record.workingHours}h` : '-'}</td>
                        <td className="px-6 py-4">{getStatusBadge(record.status)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        No attendance records found for this month
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeamLeadAttendancePage;
