import { AlertCircle, Loader2 } from 'lucide-react';
import { Card } from '../../../../components/ui';

export const LoadingSkeleton = () => (
  <div className="flex flex-col gap-4 sm:gap-6 animate-pulse">
    {/* Skeleton Header */}
    <div className="bg-gradient-to-br from-slate-200 via-slate-300 to-slate-200 rounded-xl sm:rounded-2xl h-40 sm:h-64"></div>
    {/* Skeleton Metrics */}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-white rounded-lg sm:rounded-xl p-3 sm:p-5 h-20 sm:h-28">
          <div className="h-2 sm:h-3 bg-gray-200 rounded w-16 sm:w-24 mb-2 sm:mb-3"></div>
          <div className="h-5 sm:h-8 bg-gray-200 rounded w-12 sm:w-16 mb-1.5 sm:mb-2"></div>
          <div className="h-1.5 sm:h-2 bg-gray-100 rounded w-14 sm:w-20"></div>
        </div>
      ))}
    </div>
    {/* Skeleton Charts */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className={`bg-white rounded-lg sm:rounded-xl p-4 sm:p-6 h-52 sm:h-72 ${i === 3 ? 'sm:col-span-2 lg:col-span-1' : ''}`}>
          <div className="h-3 sm:h-4 bg-gray-200 rounded w-24 sm:w-32 mb-4 sm:mb-6"></div>
          <div className="flex justify-center">
            <div className="w-28 h-28 sm:w-40 sm:h-40 rounded-full bg-gray-200"></div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const ErrorState = ({ error }: { error: string }) => {
  return (
    <Card className="p-6 sm:p-12 text-center bg-gradient-to-br from-red-50 to-orange-50 border-red-200">
      <div className="w-14 h-14 sm:w-20 sm:h-20 mx-auto mb-4 sm:mb-6 rounded-full bg-red-100 flex items-center justify-center">
        <AlertCircle className="w-7 h-7 sm:w-10 sm:h-10 text-red-500" />
      </div>
      <h3 className="text-base sm:text-xl font-bold text-gray-800 mb-2">Unable to Load Progress</h3>
      <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6 max-w-md mx-auto">{error}</p>
      <button 
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg sm:rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/30 font-medium text-sm sm:text-base"
      >
        <Loader2 className="w-4 h-4" />
        Try Again
      </button>
    </Card>
  );
};
