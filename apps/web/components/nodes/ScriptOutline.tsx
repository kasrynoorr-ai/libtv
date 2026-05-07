'use client';

import React, { useState } from 'react';
import {
  MapPin,
  Sun,
  Moon,
  Clock,
  Camera,
  Users,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Plus,
  Trash2,
  FileText,
} from 'lucide-react';
import type { Scene } from '@/types/nodes/ScriptNode';

interface ScriptOutlineProps {
  scenes: Scene[];
  onScenesChange?: (scenes: Scene[]) => void;
  characters?: { id: string; name: string }[];
  totalDuration?: number;
}

const TIME_ICONS: Record<string, React.ReactNode> = {
  day: <Sun className="w-3 h-3 text-amber-400" />,
  night: <Moon className="w-3 h-3 text-blue-400" />,
  dusk: <Sun className="w-3 h-3 text-orange-400" />,
  dawn: <Sun className="w-3 h-3 text-rose-400" />,
};

const TIME_LABELS: Record<string, string> = {
  day: '日', night: '夜', dusk: '黄昏', dawn: '黎明',
};

const SHOT_LABELS: Record<string, string> = {
  wide: '全景', medium: '中景', close: '特写', 'extreme-close': '大特写',
};

export function ScriptOutline({
  scenes,
  onScenesChange,
  characters = [],
  totalDuration,
}: ScriptOutlineProps) {
  const [expandedScenes, setExpandedScenes] = useState<Record<string, boolean>>({});
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const toggleScene = (id: string) => {
    setExpandedScenes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDeleteScene = (sceneId: string) => {
    if (!onScenesChange) return;
    onScenesChange(scenes.filter((s) => s.id !== sceneId));
  };

  const handleAddScene = () => {
    if (!onScenesChange) return;
    const newScene: Scene = {
      id: `scene-${Date.now()}`,
      number: scenes.length + 1,
      title: `场景 ${scenes.length + 1}`,
      location: '',
      time: 'day',
      description: '',
      shots: [],
      characterIds: [],
    };
    onScenesChange([...scenes, newScene]);
  };

  const calcSceneDuration = (scene: Scene): number => {
    return scene.shots.reduce((acc, s) => acc + (s.duration || 3), 0);
  };

  const totalEstimatedDuration = totalDuration || scenes.reduce((sum, s) => sum + calcSceneDuration(s), 0);

  if (scenes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center">
        <FileText className="w-8 h-8 text-zinc-700 mb-3" />
        <p className="text-xs text-zinc-500 mb-1">暂无场景大纲</p>
        <p className="text-[10px] text-zinc-600 mb-3">使用编辑器或 AI 生成场景后，将在此显示结构化大纲</p>
        {onScenesChange && (
          <button
            onClick={handleAddScene}
            className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors"
          >
            <Plus className="w-3 h-3" /> 新建场景
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Header stats */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-zinc-400">
            <Camera className="w-3.5 h-3.5 inline mr-1" />
            {scenes.length} 场景
          </span>
          <span className="text-xs text-zinc-500">
            <Clock className="w-3 h-3 inline mr-1" />
            预估 {Math.floor(totalEstimatedDuration / 60)}分{totalEstimatedDuration % 60}秒
          </span>
          <span className="text-xs text-zinc-500">
            <Users className="w-3 h-3 inline mr-1" />
            {characters.length} 角色
          </span>
        </div>
        {onScenesChange && (
          <button
            onClick={handleAddScene}
            className="flex items-center gap-1 text-[10px] px-2 py-1 rounded bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <Plus className="w-3 h-3" /> 添加
          </button>
        )}
      </div>

      {/* Scene list */}
      <div className="space-y-1">
        {scenes.map((scene, idx) => {
          const isExpanded = expandedScenes[scene.id] ?? true;
          const shotCount = scene.shots.length;
          const charCount = scene.characterIds.length;
          const duration = calcSceneDuration(scene);

          return (
            <div
              key={scene.id}
              className={`group rounded-lg border transition-all ${
                isExpanded
                  ? 'bg-zinc-900/80 border-zinc-700/50'
                  : 'bg-zinc-900/40 border-zinc-800/30 hover:border-zinc-700/30'
              }`}
            >
              {/* Scene header row */}
              <div
                className="flex items-center gap-2 px-3 py-2 cursor-pointer"
                onClick={() => toggleScene(scene.id)}
              >
                {/* Drag handle */}
                <GripVertical className="w-3 h-3 text-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />

                {/* Expand toggle */}
                <button
                  onClick={(e) => { e.stopPropagation(); toggleScene(scene.id); }}
                  className="p-0.5 hover:bg-zinc-800 rounded shrink-0"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-3 h-3 text-zinc-500" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-zinc-500" />
                  )}
                </button>

                {/* Scene number badge */}
                <span className="text-[10px] font-mono text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded shrink-0">
                  S{String(scene.number).padStart(2, '0')}
                </span>

                {/* Scene title */}
                <span className="text-xs font-medium text-zinc-300 truncate flex-1">
                  {scene.title || `场景 ${scene.number}`}
                </span>

                {/* Location */}
                {scene.location && (
                  <span className="hidden sm:flex items-center gap-0.5 text-[10px] text-zinc-500">
                    <MapPin className="w-2.5 h-2.5" />
                    {scene.location}
                  </span>
                )}

                {/* Time */}
                {scene.time && (
                  <span className="flex items-center gap-0.5 text-[10px] text-zinc-500">
                    {TIME_ICONS[scene.time]}
                    {TIME_LABELS[scene.time]}
                  </span>
                )}

                {/* Stats chips */}
                <span className="text-[9px] text-zinc-600 bg-zinc-800 px-1.5 py-0.5 rounded">
                  {shotCount} 镜头
                </span>
                {duration > 0 && (
                  <span className="text-[9px] text-zinc-600">{duration}s</span>
                )}

                {/* Delete button */}
                {onScenesChange && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteScene(scene.id); }}
                    className="p-1 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 rounded transition-all"
                  >
                    <Trash2 className="w-3 h-3 text-zinc-600 hover:text-red-400" />
                  </button>
                )}
              </div>

              {/* Expanded: description + shots */}
              {isExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-zinc-800/50">
                  {/* Description */}
                  {scene.description && (
                    <p className="text-[11px] text-zinc-400 mb-2 leading-relaxed">
                      {scene.description}
                    </p>
                  )}

                  {/* Shot list */}
                  {scene.shots.length > 0 && (
                    <div className="space-y-1 mt-2">
                      <span className="text-[9px] text-zinc-600 uppercase tracking-wider">
                        分镜列表
                      </span>
                      {scene.shots.map((shot, si) => (
                        <div
                          key={shot.id}
                          className="flex items-center gap-2 bg-zinc-800/30 rounded px-2 py-1.5"
                        >
                          <span className="text-[10px] font-mono text-zinc-600">
                            #{si + 1}
                          </span>
                          <span className="text-[10px] text-zinc-400">
                            {SHOT_LABELS[shot.type] || shot.type}
                          </span>
                          {shot.duration && (
                            <span className="text-[10px] text-zinc-600">{shot.duration}s</span>
                          )}
                          {shot.cameraMovement && (
                            <span className="text-[9px] text-zinc-600 bg-zinc-800 px-1 rounded">
                              {shot.cameraMovement}
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-500 truncate flex-1">
                            {shot.description}
                          </span>
                          {shot.dialogue && (
                            <span className="text-[10px] text-amber-400/80 truncate max-w-[120px]">
                              &quot;{shot.dialogue.text}&quot;
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty state for shots */}
                  {scene.shots.length === 0 && (
                    <p className="text-[10px] text-zinc-600 italic">
                      暂无分镜，使用编辑器添加分镜描述
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
