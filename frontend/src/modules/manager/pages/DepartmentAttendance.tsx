import { useState, useEffect, type ChangeEvent } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { Card, Button, Badge, Input, Select, EmptyState } from '../../../components/ui';
import { 
  Users,
  Clock,
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  Search,
  Download
} from 'lucide-react';
import { format } from 'date-fns';

interface AttendanceRecord {
  id: number;
  employee: {
    id: number;
    first_name: string;
    last_name: string;
    employee_id: string;
    team: string;
  };
  date: string;
  punch_in: string | null;
  punch_out: string | null;
  status: 'present' | 'absent' | 'half_day' | 'on_leave' | 'weekend';
  working_hours: string | null;
  is_late: boolean;
}

interface Team {
  id: number;
  name: string;
}

export const DepartmentAttendance: React.FC = () => {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedTeam, setSelectedTeam] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'half_day' | 'absent' | 'on_leave'>('all');

  useEffect(() => {
    // Simulated data
    const mockTeams: Team[] = [
      { id: 1, name: 'Frontend Team' },
      { id: 2, name: 'Backend Team' },
      { id: 3, name: 'QA Team' },
      { id: 4, name: 'DevOps Team' },
    ];

    const mockAttendance: AttendanceRecord[] = [
      {
        id: 1,
        employee: { id: 2, first_name: 'Rahul', last_name: 'Kumar', employee_id: 'EMP002', team: 'Frontend Team' },
        date: selectedDate,
        punch_in: '09:30:00',
        punch_out: '18:45:00',
        status: 'present',
        working_hours: '9h 15m',
        is_late: false
      },
      {
        id: 2,
        employee: { id: 3, first_name: 'Priya', last_name: 'Sharma', employee_id: 'EMP003', team: 'Backend Team' },
        date: selectedDate,
        punch_in: '10:20:00',
        punch_out: '19:00:00',
        status: 'half_day',
        working_hours: '8h 40m',
        is_late: true
      },
      {
        id: 3,
        employee: { id: 4, first_name: 'Amit', last_name: 'Patel', employee_id: 'EMP004', team: 'QA Team' },
        date: selectedDate,
        punch_in: null,
        punch_out: null,
        status: 'on_leave',
        working_hours: null,
        is_late: false
      },
      {
        id: 4,
        employee: { id: 5, first_name: 'Sneha', last_name: 'Reddy', employee_id: 'EMP005', team: 'DevOps Team' },
        date: selectedDate,
        punch_in: '09:15:00',
        punch_out: '18:30:00',
        status: 'present',
        working_hours: '9h 15m',
        is_late: false
      },
      {
        id: 5,
        employee: { id: 6, first_name: 'Vikram', last_name: 'Singh', employee_id: 'EMP006', team: 'Frontend Team' },
        date: selectedDate,
        punch_in: null,
        punch_out: null,
        status: 'absent',
        working_hours: null,
        is_late: false
      },
      {
        id: 6,
        employee: { id: 7, first_name: 'Neha', last_name: 'Gupta', employee_id: 'EMP007', team: 'Backend Team' },
        date: selectedDate,
        punch_in: '09:00:00',
        punch_out: '18:00:00',
        status: 'present',
        working_hours: '9h 00m',
        is_late: false
      },
    ];

    setTeams(mockTeams);
    setAttendance(mockAttendance);
    setIsLoading(false);
  }, [selectedDate]);

  const getStatusBadge = (record: AttendanceRecord) => {
    switch (record.status) {
      case 'present':
        return <Badge variant="success">Present</Badge>;
      case 'half_day':
        return <Badge variant="warning">Half Day</Badge>;
      case 'absent':
        return <Badge variant="danger">Absent</Badge>;
      case 'on_leave':
        return <Badge variant="info">On Leave</Badge>;
      case 'weekend':
        return <Badge variant="info">Weekend</Badge>;
      default:
        return null;
    }
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const filteredAttendance = attendance.filter(record => {
    const matchesSearch = 
      `${record.employee.first_name} ${record.employee.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.employee.employee_id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTeam = selectedTeam === 'all' || record.employee.team === selectedTeam;
    const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
    
    return matchesSearch && matchesTeam && matchesStatus;
  });

  const stats = {
    total: attendance.length,
    present: attendance.filter(r => r.status === 'present').length,
    half_day: attendance.filter(r => r.status === 'half_day').length,
    absent: attendance.filter(r => r.status === 'absent').length,
    on_leave: attendance.filter(r => r.status === 'on_leave').length
  };

  if (isLoading) {
    return <DashboardLayout role="manager" title="Department Attendance">
      <div className="flex items-center justify-center h-64">Loading...</div>
    </DashboardLayout>;
  }

  return (
    <DashboardLayout role="manager" title="Department Attendance">
      <div className="flex flex-col gap-6">
        {/* Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Department Attendance</h1>
              <p className="mt-1 text-indigo-100">Monitor and track team member attendance in real-time</p>
            </div>
            <Button className="bg-white text-indigo-600 hover:bg-indigo-50">
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Department Attendance</h1>
          <p className="text-gray-500 mt-1">Monitor attendance across all teams in your department</p>
        </div>
        <Button variant="outline">
          <Download className="w-4 h-4 mr-2" />
          Export Report
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-blue-50 group-hover:bg-blue-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">{stats.total}</p>
            </div>
            <Users className="h-8 w-8 text-blue-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-green-50 group-hover:bg-green-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Present</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{stats.present}</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-yellow-50 group-hover:bg-yellow-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Half Day</p>
              <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.half_day}</p>
            </div>
            <AlertCircle className="h-8 w-8 text-yellow-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-red-50 group-hover:bg-red-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">Absent</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.absent}</p>
            </div>
            <XCircle className="h-8 w-8 text-red-500 opacity-20" />
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl bg-white border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-20 w-20 rounded-full bg-purple-50 group-hover:bg-purple-100 transition-colors"></div>
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">On Leave</p>
              <p className="text-3xl font-bold text-purple-600 mt-2">{stats.on_leave}</p>
            </div>
            <Calendar className="h-8 w-8 text-purple-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="p-4">
          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or employee ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <Select
              value={selectedTeam}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setSelectedTeam(e.target.value)}
              options={[
                { value: 'all', label: 'All Teams' },
                ...teams.map(t => ({ value: t.name, label: t.name }))
              ]}
              className="w-48"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'present' | 'half_day' | 'absent' | 'on_leave')}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 hover:border-gray-300 transition-colors"
            >
              <option value="all">All Status</option>
              <option value="present">Present</option>
              <option value="half_day">Half Day</option>
              <option value="absent">Absent</option>
              <option value="on_leave">On Leave</option>
            </select>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setSelectedDate(e.target.value)}
              className="w-48"
            />
          </div>
        </div>
      </Card>

      {/* Attendance Table */}
      <Card>
        {filteredAttendance.length === 0 ? (
          <EmptyState
            icon={<Users className="w-12 h-12" />}
            title="No Attendance Records"
            description="No attendance records found for the selected filters"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Team
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Punch In
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Punch Out
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Working Hours
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAttendance.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium">
                          {record.employee.first_name[0]}{record.employee.last_name[0]}
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">
                            {record.employee.first_name} {record.employee.last_name}
                          </p>
                          <p className="text-xs text-gray-500">{record.employee.employee_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {record.employee.team}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-sm ${record.is_late ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
                        {formatTime(record.punch_in)}
                        {record.is_late && <span className="ml-2 text-xs text-red-500">(Late)</span>}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatTime(record.punch_out)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        {record.working_hours ? (
                          <>
                            <Clock className="w-4 h-4 mr-1 text-gray-400" />
                            {record.working_hours}
                          </>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(record)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
    </DashboardLayout>
  );
};

export default DepartmentAttendance;
