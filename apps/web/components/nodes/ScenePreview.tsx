'use client';

import React from 'react';
import { MapPin, Sun, Moon, Clock, Camera } from 'lucide-react';
import type { Scene } from '@/types/nodes/ScriptNode';

interface ScenePreviewProps {
  scenes: Scene[];
}

const TIME_ICONS: Record<string, React.ReactNode> = {
  day: <Sun className="w-3 h-3 text-amber-400" />,
  night: <Moon className="w-3 h-3 text-blue-400" />,
  dusk: <Sun className="w-3 h-3 text-orange-400" />,
  dawn: <Sun className="w-3 h-3 text-rose-400" />,
};

const TIME_LABELS: Record<string, string> = {
  day: '日',
  night: '夜',
  dusk: '黄昏',
  dawn: '黎明',
};

const SHOT_LABELS: Record<string, string> = {
  wide: '全景',
  medium: '中景',
  close: '特写',
  'extreme-close': '大特写',
};

export function ScenePreview({ scenes }: ScenePreviewProps) {
  if (scenes.length === 0) return null;

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-2">
        <Camera className="w-3 h-3" />
        场景列表（{scenes.length}）
      </h4>

      <div className="space-y-1.5">
        {scenes.map((scene, i) => (
          <div
            key={scene.id}
            className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-2.5 hover:border-zinc-700 transition-colors"
          >
            {/* Scene header */}
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded">
                  S{String(scene.number).padStart(2, '0')}
                </span>
                <span className="text-xs font-medium text-zinc-200 truncate max-w-[120px]">
                  {scene.title || `场景 ${scene.number}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {scene.time && (
                  <span className="flex items-center gap-0.5 text-[10px] text-zinc-500">
                    {TIME_ICONS[scene.time]}
                    {TIME_LABELS[scene.time]}
                  </span>
                )}
                {scene.location && (
                  <span className="flex items-center gap-0.5 text-[10px] text-zinc-500">
                    <MapPin className="w-2.5 h-2.5" />
                    {scene.location}
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            {scene.description && (
              <p className="text-[11px] text-zinc-400 line-clamp-2 mb-1.5">
                {scene.description}
              </p>
            )}

            {/* Shots summary */}
            {scene.shots.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {scene.shots.slice(0, 4).map((shot) => (
                  <span
                    key={shot.id}
                    className="text-[10px] text-zinc-500 bg-zinc-800 px-1.5 py-0.5 rounded"
                  >
                    {SHOT_LABELS[shot.type] || shot.type}
                    {shot.duration && ` ${shot.duration}s`}
                  </span>
                ))}
                {scene.shots.length > 4 && (
                  <span className="text-[10px] text-zinc-600">
                    +{scene.shots.length - 4}
                  </span>
                )}
              </div>
            )}

            {/* Duration estimate */}
            {scene.shots.length > 0 && (
              <div className="flex items-center gap-1 mt-1 text-[10px] text-zinc-600">
                <Clock className="w-2.5 h-2.5" />
                <span>
                  ~
                  {scene.shots.reduce(
                    (acc, s) => acc + (s.duration || 3),
                    0
                  )}
                  s
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
