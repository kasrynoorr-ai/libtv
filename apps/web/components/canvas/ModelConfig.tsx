'use client';

import React, { useState } from 'react';
import {
  Brain,
  ChevronDown,
  ChevronRight,
  Settings,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { AVAILABLE_MODELS, type AIModel } from '@/types/models';

interface ModelConfigProps {
  onOpenDashboard?: () => void;
}

/** Per-node-type model assignment shown in the sidebar */
const NODE_MODEL_MAP: Record<string, string[]> = {
  script: ['gvlm-3.1'],
  text: ['gvlm-3.1'],
  image: ['lib-nano-pro', 'lib-nano'],
  video: ['seedance-2.0', 'kling-3.0'],
  video_composite: ['seedance-2.0'],
  audio: ['lib-tts-1', 'fish-speech-1.5'],
};

function ModelCard({ model }: { model: AIModel }) {
  const [expanded, setExpanded] = useState(false);
  const isOnline = true; // Mock: always online

  return (
    <div className="bg-zinc-800/50 rounded-lg border border-zinc-700/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-2.5 py-2 text-left hover:bg-zinc-800 transition-colors"
      >
        {expanded ? (
          <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
        ) : (
          <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-zinc-300 truncate">
              {model.name}
            </span>
            {model.isBeta && <span className="badge-beta">Beta</span>}
          </div>
          <p className="text-[10px] text-zinc-500 truncate capitalize">{model.type}</p>
        </div>
        {isOnline ? (
          <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
        ) : (
          <AlertCircle className="w-3 h-3 text-red-500 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-2.5 pb-2 pt-1 space-y-1.5 border-t border-zinc-800">
          {model.parameters.map((param) => (
            <div key={param.key} className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-500">{param.label}</span>
              <span className="text-[10px] text-zinc-400 font-mono">
                {param.type === 'select'
                  ? param.default
                  : `${param.default}${param.key === 'temperature' ? '' : param.key === 'duration' ? 's' : ''}`}
              </span>
            </div>
          ))}
          {model.capabilities.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {model.capabilities.map((cap) => (
                <span
                  key={cap}
                  className="text-[9px] px-1 py-0.5 rounded bg-zinc-800 text-zinc-500"
                >
                  {cap.replace(/-/g, ' ')}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ModelConfig({ onOpenDashboard }: ModelConfigProps) {
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    script: true,
    image: false,
    video: false,
  });

  const toggleNode = (key: string) => {
    setExpandedNodes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const nodeLabels: Record<string, string> = {
    script: '脚本 / 文本',
    image: '图片',
    video: '视频',
    video_composite: '视频合成',
    audio: '音频',
  };

  return (
    <div className="space-y-1">
      {/* Section header */}
      <div className="flex items-center justify-between px-2 py-2">
        <div className="flex items-center gap-2">
          <Brain className="w-3.5 h-3.5 text-violet-400" />
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
            模型配置
          </span>
        </div>
        <button
          onClick={onOpenDashboard}
          className="p-1 hover:bg-zinc-800 rounded transition-colors"
          title="管理后台"
        >
          <Settings className="w-3 h-3 text-zinc-500 hover:text-zinc-300" />
        </button>
      </div>

      {/* Per-node-type models */}
      <div className="space-y-0.5">
        {Object.entries(NODE_MODEL_MAP).map(([nodeKey, modelIds]) => {
          if (modelIds.length === 0) return null;
          const isExpanded = expandedNodes[nodeKey] ?? false;
          return (
            <div key={nodeKey} className="rounded-lg overflow-hidden">
              <button
                onClick={() => toggleNode(nodeKey)}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-zinc-800/50 rounded-lg transition-colors text-left"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3 text-zinc-600 shrink-0" />
                ) : (
                  <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
                )}
                <span className="text-[11px] font-medium text-zinc-400">
                  {nodeLabels[nodeKey] || nodeKey}
                </span>
                <span className="text-[10px] text-zinc-600 ml-auto">
                  {modelIds.length}
                </span>
              </button>

              {isExpanded && (
                <div className="pl-4 pr-1 pb-1 space-y-1">
                  {modelIds.map((modelId) => {
                    const model = AVAILABLE_MODELS.find((m) => m.id === modelId);
                    if (!model) return null;
                    return <ModelCard key={model.id} model={model} />;
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick link to dashboard */}
      <button
        onClick={onOpenDashboard}
        className="w-full flex items-center gap-2 px-2.5 py-2 mt-1 rounded-lg hover:bg-zinc-800/50 transition-colors text-left"
      >
        <ExternalLink className="w-3 h-3 text-zinc-500" />
        <span className="text-[11px] text-zinc-500">管理后台</span>
      </button>
    </div>
  );
}
