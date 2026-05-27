// My Progress page for employee view - Comprehensive Progress Dashboard
import { DashboardLayout } from '../../components/layout';
import { useProgressData } from './progress/hooks';
import {
  LoadingSkeleton,
  ErrorState,
  WarningBanner,
  PerformanceHeader,
  MetricsGrid,
  ChartsRow,
  DetailedMetrics,
  ProjectsAndTasks
} from './progress/components';

const MyProgress = () => {
  const {
    user,
    progress,
    isLoading,
    error,
    attendanceMetrics,
    taskMetrics,
    performanceScore,
    performanceLevel,
    warnings,
    taskDistributionData,
    attendanceDistributionData,
    dailyLogsData,
    weeklyTimeTotal
  } = useProgressData();

  return (
    <DashboardLayout title="My Progress" role={user?.role || 'employee'}>
      <div className="flex flex-col gap-6 pb-8">
        {isLoading ? (
          <LoadingSkeleton />
        ) : error ? (
          <ErrorState error={error} />
        ) : (
          <>
            <WarningBanner warnings={warnings} performanceScore={performanceScore} />

            <PerformanceHeader
              progress={progress}
              userName={user?.name}
              performanceScore={performanceScore}
              performanceLevel={performanceLevel}
              taskMetrics={taskMetrics}
              attendanceMetrics={attendanceMetrics}
              warnings={warnings}
            />

            <MetricsGrid taskMetrics={taskMetrics} />

            <ChartsRow
              taskMetrics={taskMetrics}
              attendanceMetrics={attendanceMetrics}
              taskDistributionData={taskDistributionData}
              attendanceDistributionData={attendanceDistributionData}
              dailyLogsData={dailyLogsData}
              weeklyTimeTotal={weeklyTimeTotal}
            />

            <DetailedMetrics
              taskMetrics={taskMetrics}
              attendanceMetrics={attendanceMetrics}
            />

            <ProjectsAndTasks progress={progress} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyProgress;