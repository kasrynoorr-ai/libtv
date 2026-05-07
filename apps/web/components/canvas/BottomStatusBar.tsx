'use client';

import React from 'react';
import { Minus, Plus, Maximize } from 'lucide-react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

export function BottomStatusBar() {
  const viewport = useCanvasStore((s) => s.viewport);
  const setViewport = useCanvasStore((s) => s.setViewport);
  const zoom = viewport.zoom;

  const handleZoomIn = () => {
    const newZoom = Math.min(zoom + 0.1, 2);
    setViewport({ zoom: newZoom });
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(zoom - 0.1, 0.5);
    setViewport({ zoom: newZoom });
  };

  const handleFitView = () => {
    setViewport({ x: 0, y: 0, zoom: 1 });
  };

  return (
    <footer className="fixed bottom-0 left-0 right-0 h-12 z-50 bg-zinc-950/80 backdrop-blur-xl border-t border-zinc-800">
      <div className="h-full px-4 flex items-center justify-between">
        {/* Left: tool buttons */}
        <div className="flex items-center gap-1">
          <button className="p-1.5 hover:bg-zinc-800 rounded transition-colors">
            <div className="w-4 h-4 rounded bg-zinc-700" />
          </button>
          <button className="p-1.5 hover:bg-zinc-800 rounded transition-colors">
            <div className="w-4 h-4 rounded-full border border-zinc-600" />
          </button>
          <button className="p-1.5 hover:bg-zinc-800 rounded transition-colors">
            <div className="w-4 h-4 rounded-full bg-gradient-to-br from-violet-600 to-cyan-600" />
          </button>
        </div>

        {/* Center: zoom controls */}
        <div className="flex items-center gap-2 bg-zinc-900/80 rounded-lg px-2 py-1 border border-zinc-800">
          <button
            onClick={handleZoomOut}
            className="p-1 hover:bg-zinc-800 rounded transition-colors"
          >
            <Minus className="w-3 h-3 text-zinc-400" />
          </button>

          <span className="text-xs text-zinc-400 w-12 text-center font-mono">
            {Math.round(zoom * 100)}%
          </span>

          <button
            onClick={handleZoomIn}
            className="p-1 hover:bg-zinc-800 rounded transition-colors"
          >
            <Plus className="w-3 h-3 text-zinc-400" />
          </button>

          <div className="w-px h-4 bg-zinc-800 mx-1" />

          <button
            onClick={handleFitView}
            className="p-1 hover:bg-zinc-800 rounded transition-colors"
          >
            <Maximize className="w-3 h-3 text-zinc-400" />
          </button>
        </div>

        {/* Right: coordinates */}
        <div className="flex items-center gap-4 text-xs text-zinc-500 font-mono">
          <span>X: {Math.round(viewport.x)}</span>
          <span>Y: {Math.round(viewport.y)}</span>
        </div>
      </div>
    </footer>
  );
}
