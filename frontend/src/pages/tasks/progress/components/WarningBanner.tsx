import { AlertCircle } from 'lucide-react';
import { Card } from '../../../../components/ui';
import type { Warning } from '../types';
import { getWarningIconComponent } from '../utils';

interface WarningBannerProps {
  warnings: Warning[];
  performanceScore: number;
}

export const WarningBanner = ({ warnings, performanceScore }: WarningBannerProps) => {
  if (warnings.length === 0) return null;

  const hasCritical = warnings.some(w => w.type === 'critical');
  const accent = hasCritical
    ? { bg: 'bg-gradient-to-r from-red-50 to-orange-50', bar: 'bg-gradient-to-r from-red-500 to-orange-500', icon: 'bg-red-100', iconText: 'text-red-600', title: 'text-red-800', pill: 'bg-red-100', pillText: 'text-red-600', pillSub: 'text-red-500', rowBg: 'bg-red-100/50', rowIcon: 'bg-red-200 text-red-700', rowText: 'text-red-700' }
    : { bg: 'bg-gradient-to-r from-amber-50 to-yellow-50', bar: 'bg-gradient-to-r from-amber-500 to-yellow-500', icon: 'bg-amber-100', iconText: 'text-amber-600', title: 'text-amber-800', pill: 'bg-amber-100', pillText: 'text-amber-600', pillSub: 'text-amber-500', rowBg: 'bg-amber-100/50', rowIcon: 'bg-amber-200 text-amber-700', rowText: 'text-amber-700' };

  return (
    <Card className={`overflow-hidden border-0 shadow-lg ${accent.bg}`}>
      <div className={`h-1 ${accent.bar}`} />
      <div className="p-4 sm:p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
          {/* Left: icon + warnings */}
          <div className="flex items-start gap-2.5 sm:gap-3 flex-1 min-w-0">
            <div className={`p-2 sm:p-2.5 rounded-xl shrink-0 ${accent.icon}`}>
              <AlertCircle className={`w-5 h-5 md:w-6 md:h-6 ${accent.iconText}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className={`font-bold text-sm md:text-base mb-2 ${accent.title}`}>
                {hasCritical ? 'Attention Required' : 'Performance Alerts'}
              </h4>
              <div className="space-y-1.5 sm:space-y-2">
                {warnings.slice(0, 3).map((warning, idx) => {
                  const IconComponent = getWarningIconComponent(warning.iconType);
                  return (
                    <div key={idx} className={`flex items-center gap-2 sm:gap-2.5 p-2 sm:p-2.5 rounded-lg ${warning.type === 'critical' ? accent.rowBg : accent.rowBg}`}>
                      <div className={`p-1 sm:p-1.5 rounded-lg shrink-0 ${warning.type === 'critical' ? 'bg-red-200 text-red-700' : 'bg-amber-200 text-amber-700'}`}>
                        <IconComponent className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                      <span className={`text-xs sm:text-sm font-medium leading-snug ${warning.type === 'critical' ? 'text-red-700' : 'text-amber-700'}`}>
                        {warning.message}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          {/* Right: score pill */}
          <div className={`flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl shrink-0 self-start ${accent.pill}`}>
            <span className={`text-2xl sm:text-3xl font-black tabular-nums ${accent.pillText}`}>{performanceScore}%</span>
            <span className={`text-[10px] sm:text-xs font-medium ${accent.pillSub}`}>Score</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
