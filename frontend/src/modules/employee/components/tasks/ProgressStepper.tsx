import { CheckCheck } from 'lucide-react';
import { STATUS_META } from '../../../../utils/taskUtils';
import type { TaskStatus } from '../../../../types';

const STEPS: TaskStatus[] = ['pending', 'in_progress', 'completed'];

interface ProgressStepperProps {
  status: TaskStatus;
}

const ProgressStepper = ({ status }: ProgressStepperProps) => {
  const activeIdx = status === 'overdue' ? 0 : STEPS.indexOf(status);

  return (
    <div className="flex items-center gap-0 w-full">
      {STEPS.map((s, i) => {
        const done = i < activeIdx;
        const active = i === activeIdx;
        return (
          <div key={s} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all
                  ${done   ? 'bg-indigo-600 border-indigo-600 text-white'
                  : active ? 'bg-white border-indigo-600 text-indigo-600 ring-2 ring-indigo-200'
                  :          'bg-white border-gray-300 text-gray-400'}`}
              >
                {done ? <CheckCheck className="w-4 h-4" /> : i + 1}
              </div>
              <span
                className={`text-xs mt-1 font-medium ${
                  active ? 'text-indigo-600' : done ? 'text-indigo-500' : 'text-gray-400'
                }`}
              >
                {STATUS_META[s].label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 mb-4 rounded ${done ? 'bg-indigo-500' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ProgressStepper;
