'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCw } from 'lucide-react';

interface AnglePosition {
  id: string;
  label: string;
  angle: number;
  elevation: number;
}

/**
 * 15 camera angle positions around a 3D subject.
 * Includes 8 cardinal positions + 7 oblique angles.
 */
const ANGLE_POSITIONS: (AnglePosition & { x: number; y: number })[] = [
  // Eye level ring (8 positions)
  { id: 'front', label: '正面', angle: 0, elevation: 0, x: 50, y: 55 },
  { id: 'front-right', label: '右前', angle: 45, elevation: 0, x: 68, y: 48 },
  { id: 'right', label: '右侧', angle: 90, elevation: 0, x: 80, y: 55 },
  { id: 'back-right', label: '右后', angle: 135, elevation: 0, x: 68, y: 62 },
  { id: 'back', label: '背面', angle: 180, elevation: 0, x: 50, y: 65 },
  { id: 'back-left', label: '左后', angle: 225, elevation: 0, x: 32, y: 62 },
  { id: 'left', label: '左侧', angle: 270, elevation: 0, x: 20, y: 55 },
  { id: 'front-left', label: '左前', angle: 315, elevation: 0, x: 32, y: 48 },

  // Elevated positions (4 positions)
  { id: 'top-front', label: '俯前', angle: 0, elevation: 45, x: 50, y: 30 },
  { id: 'top-right', label: '俯右', angle: 90, elevation: 45, x: 72, y: 35 },
  { id: 'top-back', label: '俯后', angle: 180, elevation: 45, x: 50, y: 78 },
  { id: 'top-left', label: '俯左', angle: 270, elevation: 45, x: 28, y: 35 },

  // Low angles (3 positions)
  { id: 'low-front', label: '仰前', angle: 0, elevation: -30, x: 50, y: 82 },
  { id: 'low-right', label: '仰右', angle: 90, elevation: -30, x: 75, y: 78 },
  { id: 'low-left', label: '仰左', angle: 270, elevation: -30, x: 25, y: 78 },
];

interface AngleViewPanelProps {
  onSelectAngle?: (angleId: string) => void;
}

export function AngleViewPanel({ onSelectAngle }: AngleViewPanelProps) {
  const [selectedAngle, setSelectedAngle] = useState<string | null>(null);
  const [hoveredAngle, setHoveredAngle] = useState<string | null>(null);

  const handleSelect = (id: string) => {
    setSelectedAngle(id);
    onSelectAngle?.(id);
  };

  return (
    <div className="space-y-4 p-4">
      {/* 3D Sphere Preview */}
      <div className="relative w-full aspect-square bg-zinc-900 rounded-xl overflow-hidden max-h-72">
        {/* Sphere representation */}
        <div className="absolute inset-0 flex items-center justify-center">
          {/* Outer orbit ring */}
          <div className="w-[80%] h-[80%] rounded-full border border-zinc-700/50" />
          {/* Inner orbit */}
          <div className="w-[55%] h-[55%] rounded-full border border-zinc-700/30" />
          {/* Crosshairs */}
          <div className="absolute w-full h-px bg-zinc-700/20 rotate-0" />
          <div className="absolute w-full h-px bg-zinc-700/20 rotate-90" />
          <div className="absolute w-full h-px bg-zinc-700/20 rotate-45" />
          <div className="absolute w-full h-px bg-zinc-700/20 rotate-135" />
          {/* Center dot */}
          <div className="w-3 h-3 rounded-full bg-zinc-600" />
        </div>

        {/* Angle position dots */}
        {ANGLE_POSITIONS.map((pos) => (
          <button
            key={pos.id}
            className={`absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all duration-150 ${
              selectedAngle === pos.id
                ? 'bg-violet-500 border-violet-400 shadow-lg shadow-violet-500/50 scale-125 z-10'
                : hoveredAngle === pos.id
                  ? 'bg-zinc-600 border-zinc-500 scale-110 z-10'
                  : 'bg-zinc-700 border-zinc-600 hover:bg-zinc-600'
            }`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onClick={() => handleSelect(pos.id)}
            onMouseEnter={() => setHoveredAngle(pos.id)}
            onMouseLeave={() => setHoveredAngle(null)}
            title={pos.label}
          >
            <span
              className={`absolute left-1/2 -translate-x-1/2 text-[9px] whitespace-nowrap transition-opacity ${
                selectedAngle === pos.id || hoveredAngle === pos.id
                  ? 'opacity-100 -bottom-5'
                  : 'opacity-0 -bottom-4'
              } text-muted-foreground`}
            >
              {pos.label}
            </span>
          </button>
        ))}
      </div>

      {/* Selection Info */}
      {selectedAngle && (
        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            已选择：<span className="text-violet-400">{ANGLE_POSITIONS.find((a) => a.id === selectedAngle)?.label}</span>
          </p>
        </div>
      )}

      {/* Apply Button */}
      <Button
        className="w-full"
        disabled={!selectedAngle}
        onClick={() => selectedAngle && onSelectAngle?.(selectedAngle)}
      >
        <RotateCw className="w-4 h-4 mr-2" />
        生成此视角
      </Button>
    </div>
  );
}
