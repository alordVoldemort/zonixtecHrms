import { AlertCircle, Briefcase, User, Calendar, CheckCircle2 } from 'lucide-react';
import { Card } from '../../../../components/ui';
import { ProgressRing } from './Charts';
import { getProfilePhotoUrl } from '../../../../services/profileService';
import type { ProgressData, PerformanceLevel, TaskMetrics, AttendanceMetrics, Warning } from '../types';

interface PerformanceHeaderProps {
  progress: ProgressData | null;
  userName?: string;
  performanceScore: number;
  performanceLevel: PerformanceLevel;
  taskMetrics: TaskMetrics;
  attendanceMetrics: AttendanceMetrics;
  warnings: Warning[];
}

export const PerformanceHeader = ({
  progress,
  userName,
  performanceScore,
  performanceLevel,
  taskMetrics,
  attendanceMetrics,
  warnings
}: PerformanceHeaderProps) => {
  const hasCriticalWarning = warnings.some(w => w.type === 'critical');
  const isLowTasks = taskMetrics.completionRate < 40 && taskMetrics.totalTasks > 0;
  const isLowAttendance = attendanceMetrics.attendanceRate < 50;

  return (
    <Card className="overflow-hidden shadow-xl shadow-indigo-500/10 border-0">
      <div className="relative bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-900 p-4 sm:p-5 md:p-6 lg:p-8">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-0 right-0 w-40 sm:w-56 md:w-72 lg:w-96 h-40 sm:h-56 md:h-72 lg:h-96 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 sm:w-44 md:w-56 lg:w-64 h-32 sm:h-44 md:h-56 lg:h-64 bg-gradient-to-tr from-blue-400 to-cyan-600 rounded-full blur-3xl" />
        </div>

        <div className="relative">
          {/* Top Row: Avatar + Info + Score */}
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6 lg:gap-8">
            {/* Left: Avatar + User Info */}
            <div className="flex items-center gap-3 sm:gap-4 md:gap-5 flex-1 min-w-0">
              {/* Avatar */}
              <div className="relative group shrink-0">
                <div className="absolute -inset-0.5 sm:-inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-xl md:rounded-2xl blur opacity-40 group-hover:opacity-60 transition duration-500" />
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 rounded-xl md:rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl overflow-hidden">
                  {progress?.profilePhoto ? (
                    <img src={getProfilePhotoUrl(progress.profilePhoto)!} alt={progress.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white drop-shadow-lg">
                      {userName?.charAt(0) || 'U'}
                    </span>
                  )}
                </div>
                <div className={`absolute -bottom-1 -right-1 md:-bottom-1.5 md:-right-1.5 w-5 h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 rounded-full ${performanceLevel.bgDark} flex items-center justify-center ring-2 ring-slate-900 shadow-lg`}>
                  <performanceLevel.icon className="w-2.5 h-2.5 md:w-3 md:h-3 lg:w-4 lg:h-4 text-white" />
                </div>
              </div>

              {/* User details */}
              <div className="min-w-0 flex-1">
                <h2 className="text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-bold text-white tracking-tight truncate">
                  {progress?.name || userName || 'Employee'}
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 md:gap-2.5 text-xs sm:text-sm text-slate-300 mt-1 sm:mt-1.5 mb-2 sm:mb-3">
                  {progress?.designation && (
                    <span className="inline-flex items-center gap-1 sm:gap-1.5 bg-white/5 px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 rounded-full max-w-[140px] md:max-w-none">
                      <Briefcase className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-indigo-400 shrink-0" />
                      <span className="truncate">{progress.designation}</span>
                    </span>
                  )}
                  {progress?.departmentName && (
                    <span className="inline-flex items-center gap-1 sm:gap-1.5 bg-white/5 px-2 sm:px-2.5 md:px-3 py-1 sm:py-1.5 rounded-full max-w-[140px] md:max-w-none">
                      <User className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-400 shrink-0" />
                      <span className="truncate">{progress.departmentName}</span>
                    </span>
                  )}
                </div>
                <div className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full ${performanceLevel.bg} shadow-lg`}>
                  <performanceLevel.icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${performanceLevel.color}`} />
                  <span className={`text-xs sm:text-sm font-bold ${performanceLevel.color}`}>{performanceLevel.label}</span>
                </div>

                {/* Inline critical warning - tablet+ only */}
                {hasCriticalWarning && (
                  <div className="hidden sm:flex items-center gap-2 mt-3 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg bg-red-500/20 border border-red-400/30 max-w-md">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span className="text-xs sm:text-sm text-red-200 font-medium line-clamp-2">
                      {warnings.find(w => w.type === 'critical')?.message}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Score Ring + Stats */}
            <div className="flex items-center justify-center gap-4 md:gap-5 lg:gap-6 shrink-0">
              {/* Performance Score Circle */}
              <div className="bg-white/10 backdrop-blur-sm rounded-xl md:rounded-2xl p-3 sm:p-4 lg:p-5">
                <div className="sm:hidden">
                  <ProgressRing progress={performanceScore} size={68} strokeWidth={5} color="#818cf8" bgColor="rgba(255,255,255,0.1)" textColor="text-white" />
                </div>
                <div className="hidden sm:block md:hidden">
                  <ProgressRing progress={performanceScore} size={80} strokeWidth={6} color="#818cf8" bgColor="rgba(255,255,255,0.1)" textColor="text-white" />
                </div>
                <div className="hidden md:block lg:hidden">
                  <ProgressRing progress={performanceScore} size={90} strokeWidth={7} color="#818cf8" bgColor="rgba(255,255,255,0.1)" textColor="text-white" />
                </div>
                <div className="hidden lg:block">
                  <ProgressRing progress={performanceScore} size={110} strokeWidth={8} color="#818cf8" bgColor="rgba(255,255,255,0.1)" textColor="text-white" />
                </div>
                <p className="text-center text-[10px] sm:text-xs md:text-sm text-slate-300 mt-2 font-medium">Overall Score</p>
              </div>

              {/* Stats Cards - tablet+ */}
              <div className="hidden md:flex flex-col gap-2.5 lg:gap-3">
                <div className={`flex items-center gap-3 rounded-xl px-3 lg:px-4 py-2.5 lg:py-3 ${isLowTasks ? 'bg-red-500/20 border border-red-400/30' : 'bg-white/5'}`}>
                  <div className={`w-8 h-8 lg:w-9 lg:h-9 rounded-lg flex items-center justify-center ${isLowTasks ? 'bg-red-500/30' : 'bg-green-500/20'}`}>
                    <CheckCircle2 className="w-4 h-4 lg:w-5 lg:h-5 text-green-400" />
                  </div>
                  <div>
                    <p className="text-xs lg:text-sm text-slate-400 font-medium">Tasks</p>
                    <p className={`text-lg lg:text-xl font-bold tabular-nums ${isLowTasks ? 'text-red-400' : 'text-white'}`}>{taskMetrics.completionRate}%</p>
                  </div>
                </div>
                <div className={`flex items-center gap-3 rounded-xl px-3 lg:px-4 py-2.5 lg:py-3 ${isLowAttendance ? 'bg-red-500/20 border border-red-400/30' : 'bg-white/5'}`}>
                  <div className={`w-8 h-8 lg:w-9 lg:h-9 rounded-lg flex items-center justify-center ${isLowAttendance ? 'bg-red-500/30' : 'bg-blue-500/20'}`}>
                    {isLowAttendance ? (
                      <AlertCircle className="w-4 h-4 lg:w-5 lg:h-5 text-red-400" />
                    ) : (
                      <Calendar className="w-4 h-4 lg:w-5 lg:h-5 text-blue-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs lg:text-sm text-slate-400 font-medium">Attendance</p>
                    <p className={`text-lg lg:text-xl font-bold tabular-nums ${isLowAttendance ? 'text-red-400' : 'text-white'}`}>{attendanceMetrics.attendanceRate}%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Stats Row - below main content, inside dark card */}
          <div className="grid grid-cols-2 gap-2 mt-4 md:hidden">
            <div className={`rounded-lg p-2.5 text-center ${isLowTasks ? 'bg-red-500/20 border border-red-400/30' : 'bg-white/5'}`}>
              <p className="text-[10px] text-slate-400 font-medium">Tasks</p>
              <p className={`text-base font-bold tabular-nums ${isLowTasks ? 'text-red-400' : 'text-white'}`}>{taskMetrics.completionRate}%</p>
            </div>
            <div className={`rounded-lg p-2.5 text-center ${isLowAttendance ? 'bg-red-500/20 border border-red-400/30' : 'bg-white/5'}`}>
              <p className="text-[10px] text-slate-400 font-medium">Attendance</p>
              <p className={`text-base font-bold tabular-nums ${isLowAttendance ? 'text-red-400' : 'text-white'}`}>{attendanceMetrics.attendanceRate}%</p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
