import React from 'react';

export const SkeletonLine = ({ className = "" }) => (
  <div className={`h-4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse ${className}`} />
);

export const CourseCardSkeleton = () => (
  <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/60 dark:border-slate-700/80 overflow-hidden shadow-sm p-4 animate-pulse">
    <div className="aspect-video w-full bg-slate-200 dark:bg-slate-700 rounded-2xl mb-4" />
    <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded-md w-3/4 mb-3" />
    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded-md w-1/2 mb-5" />
    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
      <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded-md w-1/4" />
      <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded-xl w-1/3" />
    </div>
  </div>
);

export const TableRowSkeleton = ({ cols = 5 }) => (
  <tr className="animate-pulse border-b border-slate-100 dark:border-slate-800">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="py-4 px-6">
        <div className={`h-4 bg-slate-200 dark:bg-slate-700 rounded ${i === 0 ? 'w-2/3' : 'w-1/2'}`} />
      </td>
    ))}
  </tr>
);

export const Skeleton = ({ variant = "text", className = "", count = 1 }) => {
  if (variant === "course-card") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {Array.from({ length: count }).map((_, i) => (
          <CourseCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <>
        {Array.from({ length: count }).map((_, i) => (
          <TableRowSkeleton key={i} />
        ))}
      </>
    );
  }

  return (
    <div className="space-y-2 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonLine key={i} className={className} />
      ))}
    </div>
  );
};

export const DashboardSkeleton = () => (
  <div className="space-y-8 animate-pulse w-full">
    {/* Page Header */}
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-48" />
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-64" />
      </div>
      <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded-xl w-32" />
    </div>

    {/* Quick Stats Grid */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24" />
            <div className="h-8 w-8 bg-slate-200 dark:bg-slate-700 rounded-lg" />
          </div>
          <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-16 mb-2" />
          <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-32" />
        </div>
      ))}
    </div>

    {/* Primary Layout Split Grid */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Chart/Activity Block */}
      <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/80 rounded-2xl p-6 shadow-xs h-[350px] flex flex-col justify-between">
        <div className="flex items-center justify-between mb-6">
          <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-32" />
          <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24" />
        </div>
        <div className="flex-1 w-full bg-slate-100 dark:bg-slate-700/30 rounded-xl flex items-end gap-3 p-4 justify-around">
          {[40, 60, 45, 75, 50, 90, 65, 80, 55, 70].map((h, i) => (
            <div key={i} className="bg-slate-200 dark:bg-slate-700 rounded-t w-full" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>

      {/* Side Tasks / Feed Block */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/80 rounded-2xl p-6 shadow-xs h-[350px] flex flex-col">
        <div className="h-5 bg-slate-200 dark:bg-slate-700 rounded w-36 mb-6" />
        <div className="flex-1 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="h-10 w-10 bg-slate-200 dark:bg-slate-700 rounded-full shrink-0" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default Skeleton;
