'use client';

import React from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { Button } from '@/components/ui/button';
import { Play, Pause, SkipBack, SkipForward, Clock } from 'lucide-react';

export function BottomTimeline() {
  const nodes = useCanvasStore((s) => s.nodes);

  return (
    <div className="h-40 bg-[#13131f] border-t border-border flex flex-col">
      {/* Timeline controls */}
      <div className="flex items-center gap-2 px-4 h-10 border-b border-border bg-zinc-900/50">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7">
            <SkipBack className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7">
            <Play className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7">
            <SkipForward className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="h-4 w-px bg-zinc-700 mx-2" />

        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="w-3 h-3" />
          0:00 / 0:00
        </span>

        <div className="flex-1" />

        <span className="text-xs text-muted-foreground">
          {nodes.length} 个节点
        </span>
      </div>

      {/* Timeline track */}
      <div className="flex-1 relative overflow-auto p-2">
        {nodes.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <span className="text-xs text-muted-foreground/30">
              时间线 - 添加视频节点后显示
            </span>
          </div>
        ) : (
          <div className="flex items-start gap-2 h-full">
            {nodes.map((node) => (
              <div
                key={node.id}
                className="flex-shrink-0 w-24 h-16 rounded-lg bg-zinc-800/80 border border-zinc-700 p-2 cursor-pointer hover:border-zinc-500 transition-colors"
              >
                <p className="text-[10px] text-muted-foreground truncate">
                  {node.type}
                </p>
                <p className="text-[9px] text-muted-foreground/40 mt-1">
                  {node.width}x{node.height}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
