/**
 * Reusable loading skeleton components.
 * Drop in as placeholders while async data is being fetched.
 */

import React from 'react';

/* ─── Primitive shapes ─── */

export function SkeletonBar({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-zinc-800/60 ${className}`}
    />
  );
}

export function SkeletonCircle({ size = 32 }: { size?: number }) {
  return (
    <div
      className="animate-pulse rounded-full bg-zinc-800/60 shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

/* ─── Composed skeletons ─── */

/** Card skeleton matching the project-card / community-card layout */
export function CardSkeleton({ aspectRatio = 'video' }: { aspectRatio?: 'video' | 'square' }) {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden">
      <div className={`${aspectRatio === 'video' ? 'aspect-video' : 'aspect-square'} bg-zinc-800/40`} />
      <div className="p-4 space-y-2">
        <SkeletonBar className="h-4 w-3/4" />
        <SkeletonBar className="h-3 w-1/2" />
      </div>
    </div>
  );
}

/** Dashboard stats card skeleton */
export function StatsCardSkeleton() {
  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <SkeletonBar className="h-3 w-20" />
        <SkeletonBar className="h-8 w-8 rounded-lg" />
      </div>
      <SkeletonBar className="h-7 w-16" />
    </div>
  );
}

/** Grid of card skeletons (handy for community, projects pages) */
export function CardGridSkeleton({ count = 6, columns = 3 }: { count?: number; columns?: number }) {
  return (
    <div
      className="grid gap-4"
      style={{
        gridTemplateColumns: `repeat(${Math.min(columns, 4)}, minmax(0, 1fr))`,
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
