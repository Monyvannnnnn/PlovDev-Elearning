import React from 'react';

export default function CourseCardSkeleton() {
  return (
    <div className="w-full max-w-[290px] max-sm:max-w-[260px] border border-gray-200 rounded-xl relative bg-white overflow-hidden shadow-sm animate-pulse">
      {/* Thumbnail area skeleton */}
      <div className="h-[190px] lg:h-[220px] xl:h-[240px] w-full bg-slate-200" />

      {/* Info area skeleton */}
      <div className="p-4 md:p-5 space-y-3">
        {/* Title skeleton */}
        <div className="h-5 bg-slate-200 rounded-md w-5/6" />
        
        {/* Description skeleton */}
        <div className="space-y-1.5">
          <div className="h-3.5 bg-slate-200 rounded-md w-full" />
          <div className="h-3.5 bg-slate-200 rounded-md w-4/5" />
        </div>
        
        {/* Teacher skeleton */}
        <div className="h-3 bg-slate-200 rounded-md w-1/3 mt-2" />

        {/* Footer info skeleton */}
        <div className="flex justify-between items-center mt-4 pt-1">
          {/* Rating area skeleton */}
          <div className="flex items-center gap-1.5 w-1/2">
            <div className="h-3 bg-slate-200 rounded-md w-6" />
            <div className="h-3 bg-slate-200 rounded-md w-12" />
          </div>
          {/* Price area skeleton */}
          <div className="h-5 bg-slate-200 rounded-md w-16" />
        </div>
      </div>
    </div>
  );
}
