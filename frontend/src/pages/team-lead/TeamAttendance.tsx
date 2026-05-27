import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/layout';
import { EmptyState } from '../../components/ui';
import { employeeService } from '../../services';
import { getProfilePhotoUrl } from '../../services/profileService';
import { 
  Users,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  RefreshCw,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Laptop,
  Briefcase,
  Mail,
  LogIn,
  LogOut
} from 'lucide-react';
import { format, subDays, addDays, isToday, parseISO } from 'date-fns';

// Team member interface matching backend response
interface TeamMember {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  designation: string;
  role: string;
  status: string;
  today_punch_in: string | null;
  today_punch_out: string | null;
}

interface AttendanceRecord {
  id: number;
  user_id: number;
  date: string;
  punch_in: string | null;
  punch_out: string | null;
  status: 'present' | 'absent' | 'half_day' | 'wfh' | 'leave' | 'holiday';
  working_hours?: number;
  is_late?: boolean;
  remarks?: string;
}

export const TeamAttendance: React.FC = () => {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [attendanceData, setAttendanceData] = useState<Record<number, AttendanceRecord>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const fetchData = async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      // Fetch team members
      const teamRes = await employeeService.getTeamMembers();
      if (teamRes.success && teamRes.data) {
        const teamData = Array.isArray(teamRes.data) ? teamRes.data : [];
        // Cast to unknown first then to TeamMember[] since backend returns different shape
        setTeamMembers(teamData as unknown as TeamMember[]);

        // For each team member, we'd normally fetch their attendance for the selected date
        // For now, we'll use the today_punch_in/out from the team response for today's date
        const attendanceMap: Record<number, AttendanceRecord> = {};
        
        (teamData as unknown as TeamMember[]).forEach((teamMember) => {
          if (isToday(parseISO(selectedDate))) {
            // Use today's data from team members response
            let status: AttendanceRecord['status'] = 'absent';
            if (teamMember.today_punch_in) {
              status = 'present';
            }
            
            attendanceMap[teamMember.id] = {
              id: teamMember.id,
              user_id: teamMember.id,
              date: selectedDate,
              punch_in: teamMember.today_punch_in || null,
              punch_out: teamMember.today_punch_out || null,
              status,
              working_hours: calculateWorkingHours(teamMember.today_punch_in || null, teamMember.today_punch_out || null),
              is_late: isLate(teamMember.today_punch_in || null)
            };
          }
        });
        
        setAttendanceData(attendanceMap);
      }
    } catch (error) {
      // Failed to fetch team attendance
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const calculateWorkingHours = (punchIn: string | null, punchOut: string | null): number => {
    if (!punchIn || !punchOut) return 0;
    const start = new Date(`2000-01-01 ${punchIn}`);
    const end = new Date(`2000-01-01 ${punchOut}`);
    return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  };

  const isLate = (punchIn: string | null): boolean => {
    if (!punchIn) return false;
    const [hours, minutes] = punchIn.split(':').map(Number);
    return hours > 9 || (hours === 9 && minutes > 30);
  };

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const formatWorkingHours = (hours: number): string => {
    if (!hours) return '-';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const handleDateChange = (direction: 'prev' | 'next') => {
    const currentDate = parseISO(selectedDate);
    const newDate = direction === 'prev' ? subDays(currentDate, 1) : addDays(currentDate, 1);
    setSelectedDate(format(newDate, 'yyyy-MM-dd'));
  };

  const getStatusConfig = (record: AttendanceRecord | undefined) => {
    if (!record || (!record.punch_in && !record.punch_out)) {
      return { label: 'Absent', color: 'bg-red-100 text-red-700', icon: XCircle, iconColor: 'text-red-500' };
    }
    
    switch (record.status) {
      case 'present':
        return { label: 'Present', color: 'bg-green-100 text-green-700', icon: CheckCircle2, iconColor: 'text-green-500' };
      case 'half_day':
        return { label: 'Half Day', color: 'bg-yellow-100 text-yellow-700', icon: AlertCircle, iconColor: 'text-yellow-500' };
      case 'wfh':
        return { label: 'WFH', color: 'bg-blue-100 text-blue-700', icon: Laptop, iconColor: 'text-blue-500' };
      case 'leave':
        return { label: 'On Leave', color: 'bg-purple-100 text-purple-700', icon: Coffee, iconColor: 'text-purple-500' };
      case 'holiday':
        return { label: 'Holiday', color: 'bg-gray-100 text-gray-700', icon: Calendar, iconColor: 'text-gray-500' };
      case 'absent':
        return { label: 'Absent', color: 'bg-red-100 text-red-700', icon: XCircle, iconColor: 'text-red-500' };
      default:
        return { label: 'Present', color: 'bg-green-100 text-green-700', icon: CheckCircle2, iconColor: 'text-green-500' };
    }
  };

  // Helper to get full name
  const getFullName = (member: TeamMember) => {
    return `${member.first_name || ''} ${member.last_name || ''}`.trim() || 'Unknown';
  };

  // Helper to get initials
  const getInitials = (member: TeamMember) => {
    const first = member.first_name?.[0] || '';
    const last = member.last_name?.[0] || '';
    return (first + last).toUpperCase() || 'NA';
  };

  const filteredMembers = teamMembers.filter(member => {
    const fullName = getFullName(member).toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase()) ||
                          (member.employee_id || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    if (statusFilter === 'all') return matchesSearch;
    
    const record = attendanceData[member.id];
    if (statusFilter === 'present') return matchesSearch && record?.punch_in;
    if (statusFilter === 'absent') return matchesSearch && !record?.punch_in;
    if (statusFilter === 'late') return matchesSearch && record?.is_late;
    
    return matchesSearch;
  });

  const stats = {
    total: teamMembers.length,
    present: Object.values(attendanceData).filter(r => r.punch_in).length,
    absent: teamMembers.length - Object.values(attendanceData).filter(r => r.punch_in).length,
    late: Object.values(attendanceData).filter(r => r.is_late).length,
    avgHours: Object.values(attendanceData).filter(r => r.working_hours).reduce((acc, r) => acc + (r.working_hours || 0), 0) / 
              (Object.values(attendanceData).filter(r => r.working_hours).length || 1)
  };

  const attendancePercentage = stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0;

  if (isLoading) {
    return (
      <DashboardLayout role="team_lead" title="Team Attendance">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-gray-500">Loading team attendance...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="team_lead" title="Team Attendance">
      <div className="flex flex-col gap-6">
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl"></div>
          
          <div className="relative flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                <Users className="w-7 h-7" />
                Team Attendance
              </h1>
              <p className="mt-1 text-blue-100">Monitor and track your team's daily attendance in real-time</p>
            </div>
            
            {/* Date Navigator */}
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl p-2">
              <button
                onClick={() => handleDateChange('prev')}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center px-3">
                <p className="text-sm text-blue-200">
                  {isToday(parseISO(selectedDate)) ? 'Today' : format(parseISO(selectedDate), 'EEEE')}
                </p>
                <p className="font-semibold">{format(parseISO(selectedDate), 'dd MMM yyyy')}</p>
              </div>
              <button
                onClick={() => handleDateChange('next')}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                disabled={isToday(parseISO(selectedDate))}
              >
                <ChevronRight className={`w-5 h-5 ${isToday(parseISO(selectedDate)) ? 'opacity-50' : ''}`} />
              </button>
            </div>
          </div>

          {/* Quick Stats in Banner */}
          <div className="relative mt-6 grid grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-200 text-sm">Present Today</p>
                  <p className="text-3xl font-bold mt-1">{stats.present}/{stats.total}</p>
                </div>
                <div className="w-12 h-12 bg-green-400/20 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-green-300" />
                </div>
              </div>
              <div className="mt-3 h-2 bg-white/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-green-400 rounded-full transition-all duration-500"
                  style={{ width: `${attendancePercentage}%` }}
                ></div>
              </div>
              <p className="text-xs text-blue-200 mt-1">{attendancePercentage}% attendance rate</p>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-200 text-sm">Absent</p>
                  <p className="text-3xl font-bold mt-1">{stats.absent}</p>
                </div>
                <div className="w-12 h-12 bg-red-400/20 rounded-full flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-red-300" />
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-200 text-sm">Late Arrivals</p>
                  <p className="text-3xl font-bold mt-1">{stats.late}</p>
                </div>
                <div className="w-12 h-12 bg-yellow-400/20 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-yellow-300" />
                </div>
              </div>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-200 text-sm">Avg. Working Hours</p>
                  <p className="text-3xl font-bold mt-1">{formatWorkingHours(stats.avgHours)}</p>
                </div>
                <div className="w-12 h-12 bg-purple-400/20 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-300" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or employee ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              />
            </div>
            
            <div className="flex items-center gap-2">
              {['all', 'present', 'absent', 'late'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setStatusFilter(filter)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    statusFilter === filter
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
            
            <button
              onClick={() => fetchData(true)}
              disabled={isRefreshing}
              className="p-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-5 h-5 text-gray-600 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Team Members Grid */}
        {filteredMembers.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12">
            <EmptyState
              icon={<Users className="w-12 h-12" />}
              title="No Team Members Found"
              description={teamMembers.length === 0 
                ? "No employees are assigned to your team yet. Please contact HR to assign team members."
                : "No team members match your search criteria"}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredMembers.map((member) => {
              const record = attendanceData[member.id];
              const statusConfig = getStatusConfig(record);
              const StatusIcon = statusConfig.icon;
              const isPresent = !!record?.punch_in;
              
              return (
                <div 
                  key={member.id}
                  className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-gray-200 transition-all duration-300 overflow-hidden"
                >
                  {/* Card Header with gradient */}
                  <div className={`h-24 relative ${
                    isPresent 
                      ? 'bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500' 
                      : 'bg-gradient-to-br from-gray-400 via-gray-500 to-slate-500'
                  }`}>
                    {/* Decorative circles */}
                    <div className="absolute top-2 right-2 w-16 h-16 rounded-full bg-white/10"></div>
                    <div className="absolute bottom-4 right-8 w-8 h-8 rounded-full bg-white/10"></div>
                    
                    {/* Status badge */}
                    <div className="absolute top-3 left-3">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm text-white shadow-sm`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        {statusConfig.label}
                      </span>
                    </div>
                  </div>
                  
                  {/* Avatar - overlapping header */}
                  <div className="relative px-5 -mt-10">
                    <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-lg border-4 border-white ${
                      isPresent 
                        ? 'bg-gradient-to-br from-emerald-400 to-green-600' 
                        : 'bg-gradient-to-br from-gray-400 to-slate-600'
                    } overflow-hidden`}>
                      {(member as any).profile_photo ? (
                        <img src={getProfilePhotoUrl((member as any).profile_photo)!} className="w-full h-full object-cover" />
                      ) : (
                        getInitials(member)
                      )}
                    </div>
                  </div>
                  
                  {/* Card Content */}
                  <div className="p-5 pt-3">
                    {/* Name and ID */}
                    <div className="mb-4">
                      <h3 className="text-lg font-bold text-gray-900 leading-tight">
                        {getFullName(member)}
                      </h3>
                      <p className="text-sm text-gray-500 mt-0.5">{member.employee_id || '-'}</p>
                    </div>
                    
                    {/* Designation and Email */}
                    <div className="space-y-2 mb-4">
                      {member.designation && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Briefcase className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="truncate">{member.designation}</span>
                        </div>
                      )}
                      {member.email && (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="truncate">{member.email}</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Divider */}
                    <div className="border-t border-gray-100 my-4"></div>
                    
                    {/* Time Details */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className={`rounded-xl p-3 text-center ${isPresent ? 'bg-green-50' : 'bg-gray-50'}`}>
                        <div className="flex items-center justify-center mb-1">
                          <LogIn className={`w-4 h-4 ${isPresent ? 'text-green-500' : 'text-gray-400'}`} />
                        </div>
                        <p className="text-[10px] uppercase tracking-wide text-gray-500 font-medium mb-0.5">In</p>
                        <p className={`text-sm font-bold ${record?.is_late ? 'text-red-600' : isPresent ? 'text-green-700' : 'text-gray-400'}`}>
                          {formatTime(record?.punch_in || null)}
                        </p>
                        {record?.is_late && (
                          <span className="text-[9px] text-red-500 font-semibold uppercase">Late</span>
                        )}
                      </div>
                      
                      <div className={`rounded-xl p-3 text-center ${record?.punch_out ? 'bg-blue-50' : 'bg-gray-50'}`}>
                        <div className="flex items-center justify-center mb-1">
                          <LogOut className={`w-4 h-4 ${record?.punch_out ? 'text-blue-500' : 'text-gray-400'}`} />
                        </div>
                        <p className="text-[10px] uppercase tracking-wide text-gray-500 font-medium mb-0.5">Out</p>
                        <p className={`text-sm font-bold ${record?.punch_out ? 'text-blue-700' : 'text-gray-400'}`}>
                          {formatTime(record?.punch_out || null)}
                        </p>
                      </div>
                      
                      <div className={`rounded-xl p-3 text-center ${record?.working_hours ? 'bg-purple-50' : 'bg-gray-50'}`}>
                        <div className="flex items-center justify-center mb-1">
                          <Clock className={`w-4 h-4 ${record?.working_hours ? 'text-purple-500' : 'text-gray-400'}`} />
                        </div>
                        <p className="text-[10px] uppercase tracking-wide text-gray-500 font-medium mb-0.5">Hours</p>
                        <p className={`text-sm font-bold ${record?.working_hours ? 'text-purple-700' : 'text-gray-400'}`}>
                          {formatWorkingHours(record?.working_hours || 0)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary Table */}
        {filteredMembers.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-semibold text-gray-900">Detailed Attendance Log</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Employee</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Punch In</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Punch Out</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Working Hours</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredMembers.map((member) => {
                    const record = attendanceData[member.id];
                    const statusConfig = getStatusConfig(record);
                    
                    return (
                      <tr key={member.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white font-semibold text-sm overflow-hidden ${
                              record?.punch_in ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-gray-400 to-gray-500'
                            }`}>
                              {(member as any).profile_photo ? (
                                <img src={getProfilePhotoUrl((member as any).profile_photo)!} className="w-full h-full object-cover" />
                              ) : (
                                getInitials(member)
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{getFullName(member)}</p>
                              <p className="text-xs text-gray-500">{member.designation || '-'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 font-medium">{member.employee_id || '-'}</td>
                        <td className="px-6 py-4">
                          {record?.punch_in ? (
                            <span className={`text-sm font-medium ${record.is_late ? 'text-red-600' : 'text-gray-900'}`}>
                              {formatTime(record.punch_in)}
                              {record.is_late && <span className="ml-1.5 text-xs text-red-500">(Late)</span>}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">{formatTime(record?.punch_out || null)}</td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-gray-900 flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-gray-400" />
                            {formatWorkingHours(record?.working_hours || 0)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.color}`}>
                            {statusConfig.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default TeamAttendance;



  