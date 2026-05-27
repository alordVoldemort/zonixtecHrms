import { useState, useEffect, useMemo } from 'react';
import { Badge } from '../../../../components/ui';
import { leaveService } from '../../../../services';
import api from '../../../../services/api';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar,
  CalendarDays,
  PartyPopper,
  Building2,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Briefcase,
  Loader2
} from 'lucide-react';
import type { LeaveRequest, UserRole } from '../../../../types';

interface Holiday {
  id: number;
  name: string;
  date: string;
  type: 'national' | 'company' | 'optional' | 'regional';
  description?: string;
}

interface LeaveCalendarViewProps {
  role: UserRole;
  showTeamLeaves?: boolean;
}

export const LeaveCalendarView = ({ role, showTeamLeaves = false }: LeaveCalendarViewProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [teamLeaves, setTeamLeaves] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  useEffect(() => {
    fetchData();
  }, [currentDate, showTeamLeaves]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Fetch personal leaves
      const personalRes = await leaveService.getMyLeaves();
      if (personalRes.success && personalRes.data) {
        setLeaves(Array.isArray(personalRes.data) ? personalRes.data : []);
      }

      // Fetch team leaves if applicable
      if (showTeamLeaves && (role === 'team_lead' || role === 'manager' || role === 'hr_executive' || role === 'hr_admin')) {
        try {
          const teamRes = await leaveService.getTeamLeaves();
          if (teamRes.success && teamRes.data) {
            setTeamLeaves(Array.isArray(teamRes.data) ? teamRes.data : []);
          }
        } catch (teamError) {
          // Failed to fetch team leaves
        }
      }

      // Fetch holidays for current year
      try {
        const holidayRes = await api.get('/holidays', { 
          params: { year: currentDate.getFullYear() } 
        });
        const holidayData = holidayRes.data?.data || [];
        setHolidays(Array.isArray(holidayData) ? holidayData : []);
      } catch (holidayError) {
        // Failed to fetch holidays
      }
    } catch (error) {
      // Failed to fetch leaves
    } finally {
      setIsLoading(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  // Helper function to format date as YYYY-MM-DD in local timezone (without UTC conversion)
  const formatDateLocal = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper function to parse 'YYYY-MM-DD' string as local date without timezone conversion
  const parseLocalDate = (dateStr: string): Date => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  // Check if date has holiday
  const getHolidayOnDate = (day: number): Holiday | undefined => {
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateStr = formatDateLocal(checkDate);
    return holidays.find(h => h.date === dateStr);
  };

  // Check if date has leave
  const getLeavesOnDate = (day: number, leaveList: LeaveRequest[]) => {
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return leaveList.filter((leave) => {
      const fromDate = new Date(leave.fromDate);
      const toDate = new Date(leave.toDate);
      return checkDate >= fromDate && checkDate <= toDate;
    });
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
    setSelectedDate(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
    setSelectedDate(null);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date().getDate());
  };

  // Check if a day is 2nd or 4th Saturday (off day) or 1st, 3rd, 5th Saturday (working day)
  const getSaturdayInfo = (day: number): { isSaturday: boolean; isOffSaturday: boolean; saturdayNumber: number } => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dayOfWeek = date.getDay();
    
    if (dayOfWeek !== 6) {
      return { isSaturday: false, isOffSaturday: false, saturdayNumber: 0 };
    }
    
    // Calculate which Saturday of the month this is
    const saturdayNumber = Math.ceil(day / 7);
    const isOffSaturday = saturdayNumber === 2 || saturdayNumber === 4;
    
    return { isSaturday: true, isOffSaturday, saturdayNumber };
  };

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const previousDays = Array.from({ length: firstDay }, (_, i) => i);
  
  // Calculate next month days to fill the grid
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const nextMonthDays = Array.from({ length: totalCells - firstDay - daysInMonth }, (_, i) => i + 1);

  const today = new Date();
  const isCurrentMonth = today.getMonth() === currentDate.getMonth() && today.getFullYear() === currentDate.getFullYear();

  // Get upcoming holidays
  const upcomingHolidays = useMemo(() => {
    const now = new Date();
    const nowDateStr = formatDateLocal(now);
    return holidays
      .filter(h => h.date >= nowDateStr)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [holidays]);

  // Get stats for current month
  const monthStats = useMemo(() => {
    const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const monthStartStr = formatDateLocal(monthStart);
    const monthEndStr = formatDateLocal(monthEnd);
    
    const monthHolidays = holidays.filter(h => {
      return h.date >= monthStartStr && h.date <= monthEndStr;
    });

    // Count 2nd and 4th Saturdays (off days)
    let saturdayOffDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const { isOffSaturday } = getSaturdayInfo(d);
      if (isOffSaturday) saturdayOffDays++;
    }

    const approvedLeaves = leaves.filter(l => l.status === 'approved').length;
    const pendingLeaves = leaves.filter(l => l.status === 'pending').length;
    
    return {
      holidays: monthHolidays.length + saturdayOffDays,
      approved: approvedLeaves,
      pending: pendingLeaves
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate, holidays, leaves, daysInMonth]);

  // Get details for selected date
  const selectedDateDetails = useMemo(() => {
    if (!selectedDate) return null;
    
    const holiday = getHolidayOnDate(selectedDate);
    const personalLeaves = getLeavesOnDate(selectedDate, leaves);
    const team = showTeamLeaves ? getLeavesOnDate(selectedDate, teamLeaves) : [];
    const saturdayInfo = getSaturdayInfo(selectedDate);
    const dateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDate);
    const isSunday = dateObj.getDay() === 0;
    
    return { holiday, personalLeaves, teamLeaves: team, saturdayInfo, isSunday };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, holidays, leaves, teamLeaves, currentDate]);

  const getHolidayIcon = (type: string) => {
    switch (type) {
      case 'national': return <Star className="w-3.5 h-3.5" />;
      case 'company': return <Building2 className="w-3.5 h-3.5" />;
      default: return <PartyPopper className="w-3.5 h-3.5" />;
    }
  };


  return (
    <div className="flex flex-col gap-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Holidays',       value: monthStats.holidays, Icon: PartyPopper },
          { label: 'Approved',       value: monthStats.approved, Icon: CheckCircle2 },
          { label: 'Pending',        value: monthStats.pending,  Icon: Clock },
          { label: 'Days in Month',  value: daysInMonth,         Icon: CalendarDays },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-slate-100 rounded-lg">
                <Icon className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-900">{value}</p>
                <p className="text-sm text-slate-500">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* View Toggle */}
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setViewMode('calendar')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === 'calendar'
              ? 'bg-slate-800 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          Calendar View
        </button>
        <button
          onClick={() => setViewMode('list')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            viewMode === 'list'
              ? 'bg-slate-800 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          List View
        </button>
      </div>

      {viewMode === 'list' ? (
        /* All Leaves and Holidays List View */
        <div className="flex flex-col gap-6">
          {/* Leave Requests Section */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <Briefcase className="w-5 h-5 text-slate-600" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">All Leave Requests</h2>
                  <p className="text-slate-500 text-xs">Complete leave history and status</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              {leaves.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Leave Type</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">From Date</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">To Date</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Days</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Status</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaves.map((leave) => (
                        <tr key={leave.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-medium text-gray-900">{leave.leaveType}</span>
                          </td>
                          <td className="py-3 px-4 text-gray-700 text-sm">
                            {new Date(leave.fromDate).toLocaleDateString('en-US', { 
                              weekday: 'short', 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </td>
                          <td className="py-3 px-4 text-gray-700 text-sm">
                            {new Date(leave.toDate).toLocaleDateString('en-US', { 
                              weekday: 'short', 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </td>
                          <td className="py-3 px-4 text-gray-700 text-sm font-medium">
                            {leave.days || 1} {leave.days === 1 ? 'day' : 'days'}
                          </td>
                          <td className="py-3 px-4">
                            <Badge 
                              variant={leave.status === 'approved' ? 'success' : leave.status === 'pending' ? 'warning' : 'danger'}
                              className="capitalize"
                            >
                              {leave.status === 'approved' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                              {leave.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                              {leave.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                              {leave.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-gray-600 text-sm max-w-xs truncate">
                            {leave.reason || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                    <Briefcase className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium">No leave requests found</p>
                  <p className="text-sm text-gray-500 mt-1">Your leave requests will appear here</p>
                </div>
              )}
            </div>
          </div>

          {/* Holidays Section */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg border border-slate-200">
                  <PartyPopper className="w-5 h-5 text-slate-600" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Company &amp; National Holidays</h2>
                  <p className="text-slate-500 text-xs">All scheduled holidays for the year</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              {holidays.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Holiday Name</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Date</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Day</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Type</th>
                        <th className="text-left py-3 px-4 font-semibold text-gray-700 text-sm">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holidays
                        .sort((a, b) => a.date.localeCompare(b.date))
                        .map((holiday) => (
                          <tr key={holiday.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <div className="p-1.5 rounded bg-slate-100 text-slate-500">
                                  {getHolidayIcon(holiday.type)}
                                </div>
                                <span className="font-medium text-gray-900">{holiday.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-gray-700 text-sm">
                              {parseLocalDate(holiday.date).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric', 
                                year: 'numeric' 
                              })}
                            </td>
                            <td className="py-3 px-4 text-gray-700 text-sm font-medium">
                              {parseLocalDate(holiday.date).toLocaleDateString('en-US', { 
                                weekday: 'long'
                              })}
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant="default" className="capitalize">
                                {holiday.type}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-gray-600 text-sm max-w-xs truncate">
                              {holiday.description || '-'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                    <PartyPopper className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium">No holidays found</p>
                  <p className="text-sm text-gray-500 mt-1">Holidays will appear here when added</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Calendar */}
        <div className="xl:col-span-2 bg-white rounded-lg border border-gray-200 overflow-hidden">
          {/* Calendar Header */}
          <div className="px-6 py-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{monthName}</h2>
                <p className="text-slate-400 text-xs mt-0.5">
                  {isCurrentMonth ? 'Current Month' : `${daysInMonth} Days`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={goToToday}
                  className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Today
                </button>
                <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                  <button
                    onClick={previousMonth}
                    className="p-2 text-slate-500 hover:bg-slate-50 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="w-px h-5 bg-slate-200" />
                  <button
                    onClick={nextMonth}
                    className="p-2 text-slate-500 hover:bg-slate-50 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-3 bg-slate-50 border-b border-slate-100">
            {[
              { dot: 'bg-rose-400',    label: 'Holiday' },
              { dot: 'bg-slate-400',   label: 'Off Saturday' },
              { dot: 'bg-emerald-500', label: 'Approved' },
              { dot: 'bg-amber-400',   label: 'Pending' },
              ...(showTeamLeaves ? [{ dot: 'bg-sky-400', label: 'Team' }] : []),
            ].map(({ dot, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className={`w-2.5 h-2.5 rounded-full ${dot}`} />
                <span className="text-xs text-slate-500">{label}</span>
              </div>
            ))}
          </div>

          {/* Calendar Body */}
          <div className="p-5">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
                <p className="text-slate-400 mt-3 text-sm">Loading calendar...</p>
              </div>
            ) : (
              <>
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-2 mb-3">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center py-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{day}</p>
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-2">
                  {/* Previous month empty cells */}
                  {previousDays.map((_, index) => (
                    <div key={`empty-prev-${index}`} className="aspect-square">
                      <div className="w-full h-full rounded-xl bg-gray-50/50"></div>
                    </div>
                  ))}

                  {/* Current month days */}
                  {days.map((day) => {
                    const holiday = getHolidayOnDate(day);
                    const personalLeaves = getLeavesOnDate(day, leaves);
                    const teamLeavesOnDay = showTeamLeaves ? getLeavesOnDate(day, teamLeaves) : [];
                    
                    const hasApprovedLeave = personalLeaves.some(l => l.status === 'approved');
                    const hasPendingLeave = personalLeaves.some(l => l.status === 'pending');
                    const hasTeamLeave = teamLeavesOnDay.some(l => l.status === 'approved');
                    
                    const isToday = isCurrentMonth && day === today.getDate();
                    const isSelected = selectedDate === day;
                    const dayOfWeek = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).getDay();
                    const isSunday = dayOfWeek === 0;
                    const { isSaturday, isOffSaturday, saturdayNumber } = getSaturdayInfo(day);
                    const isWorkingSaturday = isSaturday && !isOffSaturday;

                    return (
                      <div 
                        key={day} 
                        className="aspect-square"
                        onClick={() => setSelectedDate(day)}
                      >
                        <div
                          className={`
                            relative w-full h-full rounded-lg flex flex-col items-center justify-center cursor-pointer
                            transition-all duration-150 group border
                            ${isToday
                              ? 'bg-slate-800 text-white border-slate-800'
                              : isSelected
                                ? 'bg-slate-100 border-slate-400'
                                : holiday
                                  ? 'bg-rose-50 border-rose-200 hover:bg-rose-100'
                                  : isOffSaturday
                                    ? 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                                    : hasApprovedLeave
                                      ? 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                                      : hasPendingLeave
                                        ? 'bg-amber-50 border-amber-200 hover:bg-amber-100'
                                        : hasTeamLeave
                                          ? 'bg-sky-50 border-sky-200 hover:bg-sky-100'
                                          : isSunday
                                            ? 'bg-slate-50 border-slate-100 hover:bg-slate-100'
                                            : 'bg-white border-slate-200 hover:bg-slate-50'
                            }
                          `}
                        >
                          {/* Day number */}
                          <span className={`text-sm font-semibold ${
                            isToday ? 'text-white' :
                            isSunday ? 'text-slate-400' :
                            isOffSaturday ? 'text-slate-500' :
                            'text-slate-700'
                          }`}>
                            {day}
                          </span>

                          {/* Indicators */}
                          <div className="flex items-center gap-0.5 mt-1">
                            {holiday && <div className="w-1.5 h-1.5 rounded-full bg-rose-400" />}
                            {isOffSaturday && !holiday && <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />}
                            {hasApprovedLeave && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                            {hasPendingLeave && <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                            {hasTeamLeave && <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                          </div>

                          {/* Saturday off tooltip on hover */}
                          {isOffSaturday && !holiday && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 pointer-events-none">
                              <div className="bg-slate-800 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap shadow-lg">
                                {saturdayNumber === 2 ? '2nd' : '4th'} Saturday Off
                                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-slate-800"></div>
                              </div>
                            </div>
                          )}

                          {/* Working Saturday tooltip */}
                          {isWorkingSaturday && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 pointer-events-none">
                              <div className="bg-slate-800 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap shadow-lg">
                                {saturdayNumber === 1 ? '1st' : saturdayNumber === 3 ? '3rd' : '5th'} Sat — Working
                                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-slate-800"></div>
                              </div>
                            </div>
                          )}

                          {/* Holiday tooltip on hover */}
                          {holiday && (
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 pointer-events-none">
                              <div className="bg-gray-900 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap shadow-xl">
                                {holiday.name}
                                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-gray-900"></div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Next month empty cells */}
                  {nextMonthDays.map((day, index) => (
                    <div key={`empty-next-${index}`} className="aspect-square">
                      <div className="w-full h-full rounded-xl bg-gray-50/40 flex items-center justify-center border border-gray-100">
                        <span className="text-sm text-gray-300 font-medium">{day}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Selected Date Details */}
          {selectedDateDetails && selectedDate && (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-800">
                <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">Selected Date</p>
                <p className="text-white text-base font-semibold mt-1">
                  {new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
              <div className="p-5 space-y-4">
                {/* Sunday indicator */}
                {selectedDateDetails.isSunday && (
                  <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="p-2 rounded-lg bg-slate-200">
                      <Calendar className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Sunday</p>
                      <p className="text-xs text-slate-400">Weekly Off Day</p>
                    </div>
                  </div>
                )}

                {/* 2nd/4th Saturday Off indicator */}
                {selectedDateDetails.saturdayInfo.isOffSaturday && (
                  <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="p-2 rounded-lg bg-slate-200">
                      <PartyPopper className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        {selectedDateDetails.saturdayInfo.saturdayNumber === 2 ? '2nd' : '4th'} Saturday Off
                      </p>
                      <p className="text-xs text-slate-400">Company Off Day</p>
                    </div>
                  </div>
                )}

                {/* Working Saturday indicator */}
                {selectedDateDetails.saturdayInfo.isSaturday && !selectedDateDetails.saturdayInfo.isOffSaturday && (
                  <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="p-2 rounded-lg bg-slate-200">
                      <Briefcase className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        {selectedDateDetails.saturdayInfo.saturdayNumber === 1 ? '1st' :
                         selectedDateDetails.saturdayInfo.saturdayNumber === 3 ? '3rd' : '5th'} Saturday
                      </p>
                      <p className="text-xs text-slate-400">Working Day</p>
                    </div>
                  </div>
                )}

                {selectedDateDetails.holiday && (
                  <div className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="p-2 rounded-lg bg-slate-200">
                      {getHolidayIcon(selectedDateDetails.holiday.type)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">{selectedDateDetails.holiday.name}</p>
                      <p className="text-xs text-slate-400 capitalize">{selectedDateDetails.holiday.type} Holiday</p>
                    </div>
                  </div>
                )}

                {selectedDateDetails.personalLeaves.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-700">Your Leaves</p>
                    {selectedDateDetails.personalLeaves.map(leave => (
                      <div key={leave.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-medium text-gray-700">
                            {leave.leaveType} | {new Date(leave.fromDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                            {leave.fromDate !== leave.toDate && (
                              <> - {new Date(leave.toDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</>
                            )}
                          </span>
                        </div>
                        <Badge variant={leave.status === 'approved' ? 'success' : leave.status === 'pending' ? 'warning' : 'danger'}>
                          {leave.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}

                {showTeamLeaves && selectedDateDetails.teamLeaves.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Team Leaves</p>
                    {selectedDateDetails.teamLeaves.map(leave => (
                      <div key={leave.id} className="flex items-center justify-between p-3 border border-slate-200 rounded-lg bg-slate-50">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium text-slate-700">{leave.leaveType}</span>
                        </div>
                        <Badge variant="default">Team</Badge>
                      </div>
                    ))}
                  </div>
                )}

                {!selectedDateDetails.holiday && 
                 !selectedDateDetails.isSunday &&
                 !selectedDateDetails.saturdayInfo.isSaturday &&
                 selectedDateDetails.personalLeaves.length === 0 && 
                 selectedDateDetails.teamLeaves.length === 0 && (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 mx-auto bg-gray-100 rounded-2xl flex items-center justify-center mb-3">
                      <Calendar className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-sm text-gray-500 font-medium">Regular Working Day</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Upcoming Holidays */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <PartyPopper className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Upcoming Holidays</h3>
              </div>
            </div>
            <div className="p-4">
              {upcomingHolidays.length > 0 ? (
                <div className="space-y-2">
                  {upcomingHolidays.map(holiday => (
                    <div
                      key={holiday.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                    >
                      <div className="p-1.5 rounded-lg bg-slate-100 text-slate-500">
                        {getHolidayIcon(holiday.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {holiday.name}
                        </p>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {parseLocalDate(holiday.date).toLocaleDateString('en-US', { 
                            weekday: 'short', 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </p>
                      </div>
                      <Badge variant="default" className="capitalize text-xs">
                        {holiday.type}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-12 h-12 mx-auto bg-slate-100 rounded-lg flex items-center justify-center mb-2">
                    <PartyPopper className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-sm text-slate-400">No upcoming holidays</p>
                </div>
              )}
            </div>
          </div>

          {/* Your Leave Requests */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900">Your Leaves</h3>
              </div>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto">
              {leaves.length > 0 ? (
                <div className="space-y-2">
                  {leaves.slice(0, 10).map(leave => (
                    <div
                      key={leave.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{leave.leaveType}</p>
                        <p className="text-xs text-gray-600 mt-1">
                          {new Date(leave.fromDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          {' → '}
                          {new Date(leave.toDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </p>
                      </div>
                      <Badge 
                        variant={leave.status === 'approved' ? 'success' : leave.status === 'pending' ? 'warning' : 'danger'}
                        className="capitalize flex-shrink-0 ml-3"
                      >
                        {leave.status === 'approved' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                        {leave.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                        {leave.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                        {leave.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-12 h-12 mx-auto bg-slate-100 rounded-lg flex items-center justify-center mb-2">
                    <Briefcase className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-sm text-slate-400">No leave requests</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default LeaveCalendarView;
