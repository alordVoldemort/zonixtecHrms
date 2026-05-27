// Employee module – components barrel
export * from './attendance';
export * from './dashboard';
export * from './documents';
export * from './help';
export * from './leave';
export * from './payslip';
export * from './profile';
// Explicit re-exports from tasks to avoid `TaskList` collision with dashboard/TaskList
export { TaskTimer, FloatingTimerWidget, ManualTimeEntry } from './tasks/TaskTimer';
export { default as ProgressStepper } from './tasks/ProgressStepper';
export { default as TaskStats } from './tasks/TaskStats';
export { default as TaskFilters } from './tasks/TaskFilters';
export { default as TaskCard } from './tasks/TaskCard';
export { default as TaskRemarksModal } from './tasks/TaskRemarksModal';
// TaskList from tasks/ is intentionally not re-exported here to avoid
// collision with dashboard/TaskList. Import it directly when needed:
//   import TaskList from '../tasks/TaskList';
