'use client';

import React, { type ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/**
 * Consistent empty-state display for lists, tables, and feeds.
 *
 * Usage:
 *   <EmptyState
 *     title="还没有项目"
 *     description="点击上方按钮创建第一个项目"
 *     action={<Button>新建项目</Button>}
 *   />
 */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-14 h-14 rounded-xl bg-zinc-800/50 flex items-center justify-center mb-4">
        {icon || <Inbox className="w-7 h-7 text-zinc-600" />}
      </div>
      <h3 className="text-sm font-medium text-zinc-300 mb-1">{title}</h3>
      {description && (
        <p className="text-xs text-zinc-500 max-w-xs mb-4">{description}</p>
      )}
      {action}
    </div>
  );
}
