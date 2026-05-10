'use client';

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { Button } from '@/components/ui/button';
import { Play, Pause, SkipBack, SkipForward, Clock } from 'lucide-react';

export function BottomTimeline() {
  const nodes = useCanvasStore((s) => s.nodes);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  // Calculate total duration from video/audio nodes (default 10s per node with duration data)
  const totalDuration = useMemo(() => {
    const mediaNodes = nodes.filter((n) => n.type === 'video' || n.type === 'audio' || n.type === 'video_composite');
    return mediaNodes.reduce((sum, n) => sum + (n.data?.duration || 10), 0);
  }, [nodes]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const tick = useCallback((timestamp: number) => {
    if (!lastTickRef.current) lastTickRef.current = timestamp;
    const delta = (timestamp - lastTickRef.current) / 1000;
    lastTickRef.current = timestamp;

    setCurrentTime((prev) => {
      const next = prev + delta;
      if (next >= totalDuration) {
        setIsPlaying(false);
        return totalDuration;
      }
      return next;
    });

    rafRef.current = requestAnimationFrame(tick);
  }, [totalDuration]);

  useEffect(() => {
    if (isPlaying) {
      lastTickRef.current = 0;
      rafRef.current = requestAnimationFrame(tick);
    } else {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    }

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, tick]);

  const handlePlayPause = () => {
    if (currentTime >= totalDuration) {
      setCurrentTime(0);
    }
    setIsPlaying((p) => !p);
  };

  const handleSkipBack = () => {
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const handleSkipForward = () => {
    // Reset if at the end, otherwise skip to the end
    if (currentTime >= totalDuration) {
      setCurrentTime(0);
    } else {
      setCurrentTime(totalDuration);
    }
    setIsPlaying(false);
  };

  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className="h-40 bg-[#13131f] border-t border-border flex flex-col">
      {/* Timeline controls */}
      <div className="flex items-center gap-2 px-4 h-10 border-b border-border bg-zinc-900/50">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleSkipBack}
            title="回到开头"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handlePlayPause}
            title={isPlaying ? '暂停' : '播放'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={handleSkipForward}
            title="跳到结尾"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="h-4 w-px bg-zinc-700 mx-2" />

        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {formatTime(currentTime)} / {formatTime(totalDuration)}
        </span>

        {/* Progress bar */}
        <div
          className="flex-1 h-1 bg-zinc-800 rounded-full mx-2 cursor-pointer overflow-hidden"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = (e.clientX - rect.left) / rect.width;
            setCurrentTime(ratio * totalDuration);
          }}
        >
          <div
            className="h-full bg-violet-500 rounded-full transition-all duration-100"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>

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
            {nodes.map((node, index) => {
              const nodeDuration = node.data?.duration || 10;
              const nodeStart = nodes
                .slice(0, index)
                .filter((n) => n.type === 'video' || n.type === 'audio' || n.type === 'video_composite')
                .reduce((sum, n) => sum + (n.data?.duration || 10), 0);
              const isActive = currentTime >= nodeStart && currentTime < nodeStart + nodeDuration;

              return (
                <div
                  key={node.id}
                  className={`flex-shrink-0 w-24 h-16 rounded-lg p-2 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-violet-500/20 border-violet-500/50 border'
                      : 'bg-zinc-800/80 border border-zinc-700 hover:border-zinc-500'
                  }`}
                  onClick={() => {
                    // Jump to this node's start time on click
                    setCurrentTime(nodeStart);
                  }}
                >
                  <p className="text-[10px] text-muted-foreground truncate">
                    {node.type === 'video_composite' ? '视频合成' : node.type}
                  </p>
                  <p className="text-[9px] text-muted-foreground/40 mt-1">
                    {formatTime(nodeStart)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
