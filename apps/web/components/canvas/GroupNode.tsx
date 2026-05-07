'use client';

import React, { useState, useCallback } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { FoldVertical, UnfoldVertical } from 'lucide-react';

interface GroupNodeProps {
  id: string;
  nodeIds: string[];
  position: { x: number; y: number };
  size: { width: number; height: number };
  label: string;
  color: string;
  selected: boolean;
  collapsed: boolean;
}

export function GroupNode({
  id,
  nodeIds,
  position,
  size,
  label,
  color,
  selected,
  collapsed,
}: GroupNodeProps) {
  const [isCollapsed, setIsCollapsed] = useState(collapsed);

  const handleToggleCollapse = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsCollapsed(!isCollapsed);
  }, [isCollapsed]);

  // Group rect positioned behind child nodes
  return (
    <div
      className={`absolute rounded-xl transition-all duration-200 ${
        selected ? 'ring-2 ring-violet-500/50' : ''
      }`}
      style={{
        left: position.x,
        top: position.y,
        width: size.width,
        height: isCollapsed ? 40 : size.height,
        backgroundColor: `${color}15`,
        border: `2px solid ${color}40`,
        zIndex: -1,
      }}
    >
      {/* Group header bar */}
      <div
        className="flex items-center gap-2 px-3 h-10 cursor-pointer select-none"
        onClick={handleToggleCollapse}
      >
        <button className="p-0.5 hover:bg-black/20 rounded">
          {isCollapsed ? (
            <UnfoldVertical className="w-3.5 h-3.5" style={{ color }} />
          ) : (
            <FoldVertical className="w-3.5 h-3.5" style={{ color }} />
          )}
        </button>
        <span className="text-xs font-medium" style={{ color }}>
          {label || '节点组'}
        </span>
        <span className="text-[10px] text-muted-foreground/50 ml-auto">
          {nodeIds.length} 个节点
        </span>
      </div>
    </div>
  );
}
