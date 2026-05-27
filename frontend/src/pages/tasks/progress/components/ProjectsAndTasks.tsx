import { FolderKanban, CheckCircle2, Clock } from 'lucide-react';
import { Card, Badge } from '../../../../components/ui';
import type { ProgressData } from '../types';
import { formatTime } from '../utils';

interface ProjectsAndTasksProps {
  progress: ProgressData | null;
}

/* Empty state placeholder */
const EmptyState = ({ icon: Icon, title, subtitle, colorClass }: {
  icon: typeof FolderKanban; title: string; subtitle: string; colorClass: string;
}) => (
  <div className="text-center py-8 md:py-12">
    <div className={`w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 mx-auto mb-3 sm:mb-4 rounded-xl md:rounded-2xl bg-gradient-to-br ${colorClass} flex items-center justify-center`}>
      <Icon className="w-7 h-7 sm:w-8 sm:h-8 md:w-10 md:h-10 text-inherit opacity-40" />
    </div>
    <p className="font-semibold text-gray-700 text-sm md:text-base">{title}</p>
    <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
  </div>
);

/* Section header */
const SectionHeader = ({ icon: Icon, title, subtitle, gradient, shadow }: {
  icon: typeof FolderKanban; title: string; subtitle: string; gradient: string; shadow: string;
}) => (
  <div className="relative flex items-center gap-2 sm:gap-3 mb-4 sm:mb-5 md:mb-6">
    <div className={`p-2 sm:p-2.5 bg-gradient-to-br ${gradient} rounded-lg md:rounded-xl shadow-lg ${shadow}`}>
      <Icon className="w-4 h-4 md:w-5 md:h-5 text-white" />
    </div>
    <div>
      <h3 className="text-sm md:text-base font-bold text-gray-800">{title}</h3>
      <p className="text-[10px] sm:text-xs text-gray-500">{subtitle}</p>
    </div>
  </div>
);

export const ProjectsAndTasks = ({ progress }: ProjectsAndTasksProps) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 md:gap-6">
    {/* My Projects */}
    <Card className="relative p-4 sm:p-5 md:p-6 border-0 hover:shadow-xl hover:shadow-purple-500/5 transition-all duration-300 overflow-hidden">
      <div className="absolute top-0 right-0 w-28 sm:w-32 h-28 sm:h-32 bg-gradient-to-br from-purple-100 to-fuchsia-100 rounded-full blur-3xl opacity-60 pointer-events-none" />
      <SectionHeader icon={FolderKanban} title="My Projects" subtitle={`${progress?.projects?.length || 0} active`} gradient="from-purple-400 to-fuchsia-500" shadow="shadow-purple-500/30" />
      {progress?.projects && progress.projects.length > 0 ? (
        <div className="space-y-2.5 sm:space-y-3 max-h-72 sm:max-h-80 overflow-y-auto pr-1 custom-scrollbar">
          {progress.projects.map((project, index) => {
            const projectProgress = project.myTasks > 0 ? Math.round((project.myCompleted / project.myTasks) * 100) : 0;
            return (
              <div
                key={project.id}
                className="p-3 sm:p-4 bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-100 hover:border-purple-200 hover:shadow-lg hover:shadow-purple-500/5 transition-all duration-300"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-gray-800 truncate text-xs sm:text-sm md:text-base hover:text-purple-700 transition-colors">{project.name}</p>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gray-500 mt-0.5">
                      <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">{project.code}</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline capitalize">{project.memberRole}</span>
                    </div>
                  </div>
                  <Badge variant={project.status === 'active' ? 'success' : 'default'} className="shadow-sm text-[10px] sm:text-xs shrink-0">
                    {project.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="flex-1 bg-gray-200 rounded-full h-1.5 sm:h-2 overflow-hidden">
                    <div className="bg-gradient-to-r from-purple-400 to-fuchsia-500 rounded-full h-full transition-all duration-700" style={{ width: `${projectProgress}%` }} />
                  </div>
                  <div className="flex items-center gap-1 bg-purple-50 px-2 py-0.5 sm:py-1 rounded-full shrink-0">
                    <span className="text-xs sm:text-sm font-bold text-purple-600 tabular-nums">{project.myCompleted}</span>
                    <span className="text-purple-400 text-xs">/</span>
                    <span className="text-xs sm:text-sm text-purple-500 tabular-nums">{project.myTasks}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={FolderKanban} title="No projects assigned" subtitle="Projects will appear here once assigned" colorClass="from-purple-100 to-fuchsia-100" />
      )}
    </Card>

    {/* Recently Completed Tasks */}
    <Card className="relative p-4 sm:p-5 md:p-6 border-0 hover:shadow-xl hover:shadow-green-500/5 transition-all duration-300 overflow-hidden">
      <div className="absolute top-0 right-0 w-28 sm:w-32 h-28 sm:h-32 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full blur-3xl opacity-60 pointer-events-none" />
      <SectionHeader icon={CheckCircle2} title="Recently Completed" subtitle="Your achievements" gradient="from-green-400 to-emerald-500" shadow="shadow-green-500/30" />
      {progress?.recentCompleted && progress.recentCompleted.length > 0 ? (
        <div className="space-y-2.5 sm:space-y-3 max-h-72 sm:max-h-80 overflow-y-auto pr-1 custom-scrollbar">
          {progress.recentCompleted.slice(0, 5).map((task, index) => (
            <div
              key={task.id}
              className="p-3 sm:p-4 bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-100 hover:border-green-200 hover:shadow-lg hover:shadow-green-500/5 transition-all duration-300"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start gap-2 sm:gap-2.5">
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-800 text-xs sm:text-sm md:text-base truncate hover:text-green-700 transition-colors">{task.title}</p>
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gray-500 mt-1">
                    <span className="bg-gray-100 px-1.5 py-0.5 rounded truncate max-w-[120px]">{task.projectName || 'No Project'}</span>
                    <span>•</span>
                    <span className="shrink-0">{new Date(task.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge
                      variant={task.priority === 'urgent' ? 'danger' : task.priority === 'high' ? 'warning' : 'default'}
                      className="shadow-sm capitalize text-[10px] sm:text-xs"
                    >
                      {task.priority}
                    </Badge>
                    <div className="flex items-center gap-1 text-[10px] sm:text-xs text-gray-500 bg-gray-100 px-1.5 sm:px-2 py-0.5 rounded-full">
                      <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      <span className="font-medium">{formatTime(task.timeSpentMinutes)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={CheckCircle2} title="No completed tasks" subtitle="Complete tasks to see them here" colorClass="from-green-100 to-emerald-100" />
      )}
    </Card>
  </div>
);
