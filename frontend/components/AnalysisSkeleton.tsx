export function AnalysisSkeleton() {
  return (
    <div className="space-y-4" aria-label="分析中..." role="status">
      {/* Radar chart skeleton */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="w-48 h-48 rounded-full border-4 border-gray-200 dark:border-gray-700 animate-pulse-slow relative">
            <div className="absolute inset-4 rounded-full border-2 border-gray-100 dark:border-gray-800 animate-pulse-slow" />
            <div className="absolute inset-8 rounded-full border border-gray-100 dark:border-gray-800 animate-pulse-slow" />
          </div>
        </div>
      </div>

      {/* Score badges skeleton */}
      <div className="flex gap-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex-1 h-10 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse-slow"
          />
        ))}
      </div>

      {/* Text blocks skeleton */}
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-800 p-4 space-y-2"
        >
          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse-slow" />
          <div className="space-y-1.5">
            <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded animate-pulse-slow" />
            <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded animate-pulse-slow w-5/6" />
            <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded animate-pulse-slow w-4/6" />
          </div>
        </div>
      ))}

      {/* Status message */}
      <p className="text-center text-sm text-gray-500 dark:text-gray-400 animate-pulse-slow">
        AIが分析中です...30秒ほどお待ちください
      </p>
    </div>
  );
}
