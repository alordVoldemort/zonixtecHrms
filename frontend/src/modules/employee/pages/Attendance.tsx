import { useState } from 'react';
import { DashboardLayout } from '../../../components/layout';
import { useAuthStore } from '../../../store';
import { useAttendance } from '../hooks/useAttendance';
import {
  TodayAttendanceCard,
  MonthlyCalendar,
  HistoryTable,
} from '../components/attendance';
import type { UserRole } from '../../../types';

type ViewType = 'today' | 'monthly' | 'history';

const AttendancePage = () => {
  const { user } = useAuthStore();
  const [activeView, setActiveView] = useState<ViewType>('today');

  const {
    todayAttendance,
    monthlyAttendance,
    attendanceMap,
    monthlySummary,
    lateSummary,
    selectedMonth,
    selectedYear,
    todayLoading,
    monthlyLoading,
    todayError,
    monthlyError,
    setSelectedMonth,
    setSelectedYear,
  } = useAttendance();

  const handleMonthChange = (month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
  };

  return (
    <DashboardLayout role={(user?.role as UserRole) || 'employee'} title="">
      <div className="flex flex-col gap-6">
        {/* Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 p-6 text-white">
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative">
            <h1 className="text-2xl font-bold">Attendance Tracking</h1>
            <p className="mt-1 text-green-100">
              Monitor your daily attendance, punch records, and monthly summary
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm w-fit">
          {(['today', 'monthly', 'history'] as ViewType[]).map((view) => (
            <button
              key={view}
              onClick={() => setActiveView(view)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeView === view
                  ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {view === 'today' ? 'Today' : view === 'monthly' ? 'Monthly' : 'History'}
            </button>
          ))}
        </div>

        {activeView === 'today' && (
          <TodayAttendanceCard
            attendance={todayAttendance}
            isLoading={todayLoading}
            error={todayError}
          />
        )}

        {activeView === 'monthly' && (
          <MonthlyCalendar
            records={monthlyAttendance}
            attendanceMap={attendanceMap}
            monthlySummary={monthlySummary}
            lateSummary={lateSummary}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            isLoading={monthlyLoading}
            error={monthlyError}
            onMonthChange={handleMonthChange}
          />
        )}

        {activeView === 'history' && (
          <HistoryTable
            records={monthlyAttendance}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            isLoading={monthlyLoading}
            error={monthlyError}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default AttendancePage;
