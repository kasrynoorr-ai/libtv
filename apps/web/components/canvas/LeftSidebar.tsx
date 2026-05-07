'use client';

import React, { useState } from 'react';
import {
  Plus,
  Type,
  Image as ImageIcon,
  Video,
  Film,
  AudioWaveform,
  FileText,
  Upload,
  Grid,
  X,
  ChevronDown,
  ChevronRight,
  Settings,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Brain,
  Workflow,
  Clock,
  HelpCircle,
  Headphones,
  User,
} from 'lucide-react';
import type { NodeType } from '@/types/canvas';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { useRouter } from 'next/navigation';
import { AVAILABLE_MODELS, type AIModel } from '@/types/models';

interface NodeTemplate {
  type: NodeType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isBeta?: boolean;
  description?: string;
  // Associated model IDs for this node type
  modelIds: string[];
}

const nodeTemplates: NodeTemplate[] = [
  {
    type: 'text' as NodeType,
    label: '文本',
    icon: Type,
    description: '添加文本内容',
    modelIds: ['gvlm-3.1'],
  },
  {
    type: 'image' as NodeType,
    label: '图片',
    icon: ImageIcon,
    description: '添加或生成图片',
    modelIds: ['lib-nano-pro', 'lib-nano'],
  },
  {
    type: 'video' as NodeType,
    label: '视频',
    icon: Video,
    description: '添加或生成视频',
    modelIds: ['seedance-2.0', 'kling-3.0'],
  },
  {
    type: 'video_composite' as NodeType,
    label: '视频合成',
    icon: Film,
    isBeta: true,
    description: '多视频合成',
    modelIds: ['seedance-2.0'],
  },
  {
    type: 'audio' as NodeType,
    label: '音频',
    icon: AudioWaveform,
    description: '添加音频或配音',
    modelIds: ['lib-tts-1', 'fish-speech-1.5'],
  },
  {
    type: 'script' as NodeType,
    label: '脚本',
    icon: FileText,
    isBeta: true,
    description: '剧本创作',
    modelIds: ['gvlm-3.1'],
  },
  {
    type: 'character' as NodeType,
    label: '角色',
    icon: User,
    description: '角色参考与一致性',
    modelIds: [],
  },
];

/** Small tool button shown on the left edge of the sidebar */
function ToolButton({
  icon: Icon,
  tooltip,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tooltip: string;
  onClick?: () => void;
}) {
  return (
    <div className="relative group">
      <button
        onClick={onClick}
        className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center hover:bg-zinc-800 hover:border-zinc-700 transition-all"
      >
        <Icon className="w-4 h-4 text-zinc-400" />
      </button>
      <div className="absolute left-full ml-2 px-2 py-1 bg-zinc-800 text-xs text-zinc-300 rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50">
        {tooltip}
      </div>
    </div>
  );
}

/** Compact model chip shown below each node template */
function ModelChip({ model }: { model: AIModel }) {
  const [expanded, setExpanded] = useState(false);
  const isOnline = true; // Mock: always online

  return (
    <div className="border-t border-zinc-800/50 last:border-b-0">
      {/* Model summary row */}
      <div className="flex items-center gap-2 px-3 py-1.5">
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-0.5 hover:bg-zinc-800 rounded transition-colors shrink-0"
        >
          {expanded ? (
            <ChevronDown className="w-2.5 h-2.5 text-zinc-600" />
          ) : (
            <ChevronRight className="w-2.5 h-2.5 text-zinc-600" />
          )}
        </button>

        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          {isOnline ? (
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-2.5 h-2.5 text-red-500 shrink-0" />
          )}
          <span className="text-[11px] font-medium text-zinc-400 truncate">
            {model.name}
          </span>
          <span className="text-[9px] text-zinc-600 capitalize shrink-0">{model.type}</span>
        </div>

        {/* Key parameter badge */}
        {model.parameters.length > 0 && (
          <span className="text-[9px] text-zinc-600 font-mono shrink-0 hidden 2xl:inline">
            {model.parameters[0].default}
            {model.parameters[0].key === 'duration' ? 's' : ''}
          </span>
        )}
      </div>

      {/* Expanded model details */}
      {expanded && (
        <div className="px-7 pb-2 space-y-1.5">
          {/* Parameters */}
          {model.parameters.map((param) => (
            <div key={param.key} className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-600">{param.label}</span>
              <span className="text-[10px] text-zinc-400 font-mono">
                {param.type === 'select'
                  ? param.default
                  : `${param.default}${param.key === 'temperature' ? '' : param.key === 'duration' ? 's' : param.key === 'speed' ? 'x' : ''}`}
              </span>
            </div>
          ))}
          {/* Capabilities */}
          {model.capabilities.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {model.capabilities.map((cap) => (
                <span
                  key={cap}
                  className="text-[8px] px-1 py-0.5 rounded bg-zinc-800/80 text-zinc-500"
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

export function LeftSidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    text: true,
    image: false,
    video: false,
    video_composite: false,
    audio: false,
    script: false,
    character: false,
  });
  const addNode = useCanvasStore((s) => s.addNode);
  const viewport = useCanvasStore((s) => s.viewport);
  const router = useRouter();

  const handleOpenDashboard = () => {
    router.push('/dashboard');
  };

  const toggleNodeExpand = (type: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedNodes((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const handleAddNode = (type: NodeType) => {
    // Calculate center of viewport
    const sidebarWidth = isOpen ? 260 : 0;
    const centerX =
      ((window.innerWidth - sidebarWidth) / 2 - viewport.x) / viewport.zoom;
    const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;

    addNode(type, { x: centerX - 140, y: centerY - 60 });
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed left-4 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center hover:bg-zinc-700 transition-colors"
      >
        <Plus className="w-5 h-5 text-zinc-400" />
      </button>
    );
  }

  return (
    <div className="fixed left-4 top-20 bottom-20 w-64 z-40">
      <div className="h-full bg-zinc-900/95 backdrop-blur-xl rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Close button */}
        <button
          onClick={() => setIsOpen(false)}
          className="absolute top-3 left-3 w-7 h-7 rounded-lg flex items-center justify-center hover:bg-zinc-800 transition-colors z-10"
        >
          <X className="w-4 h-4 text-zinc-400" />
        </button>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto pt-12 px-3 pb-3 space-y-1">
          {/* Node types section */}
          <div className="text-xs font-semibold text-zinc-500 px-2 py-2 uppercase tracking-wider">
            添加节点
          </div>

          {nodeTemplates.map((template) => {
            const Icon = template.icon;
            const isModelExpanded = expandedNodes[template.type] ?? false;
            const nodeModels = template.modelIds
              .map((id) => AVAILABLE_MODELS.find((m) => m.id === id))
              .filter(Boolean) as AIModel[];

            return (
              <div
                key={template.type}
                className="rounded-xl overflow-hidden bg-zinc-900/50 border border-zinc-800/30 hover:border-zinc-700/50 transition-colors"
              >
                {/* Node template row — div, not button, to avoid nested <button> */}
                <div className="w-full flex items-center gap-3 px-3 py-2.5 transition-all duration-200 group">
                  {/* Clickable area to add node */}
                  <div
                    onClick={() => handleAddNode(template.type)}
                    className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors shrink-0">
                      <Icon className="w-4 h-4 text-zinc-400 group-hover:text-zinc-200" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium text-zinc-300 group-hover:text-zinc-100">
                          {template.label}
                        </span>
                        {template.isBeta && (
                          <span className="badge-beta">Beta</span>
                        )}
                      </div>
                      {template.description && (
                        <p className="text-[11px] text-zinc-500 truncate">
                          {template.description}
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Model expand toggle — standalone button, NOT nested */}
                  {nodeModels.length > 0 && (
                    <button
                      onClick={(e) => toggleNodeExpand(template.type, e)}
                      className="p-1 hover:bg-zinc-800 rounded transition-colors shrink-0"
                      title={isModelExpanded ? '收起模型' : '查看模型'}
                    >
                      {isModelExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                      ) : (
                        <Brain className="w-3.5 h-3.5 text-zinc-500" />
                      )}
                    </button>
                  )}
                </div>

                {/* Model config section — directly below node template */}
                {isModelExpanded && nodeModels.length > 0 && (
                  <div className="border-t border-zinc-800/50 bg-zinc-900/30">
                    {/* Model list header */}
                    <div className="flex items-center justify-between px-3 py-1">
                      <span className="text-[10px] text-zinc-600">AI 模型配置</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push('/dashboard?tab=providers');
                        }}
                        className="text-[9px] text-violet-500 hover:text-violet-400 transition-colors"
                      >
                        管理
                      </button>
                    </div>
                    {/* Model chips */}
                    {nodeModels.map((model) => (
                      <ModelChip key={model.id} model={model} />
                    ))}
                  </div>
                )}

                {/* Show "no models" state for audio if collapsed — but audio now has models */}
                {isModelExpanded && nodeModels.length === 0 && (
                  <div className="px-7 pb-2 pt-1 border-t border-zinc-800/50">
                    <p className="text-[10px] text-zinc-600">暂无可配置模型</p>
                  </div>
                )}
              </div>
            );
          })}

          {/* Divider */}
          <div className="my-3 border-t border-zinc-800" />

          {/* Assets section */}
          <div className="text-xs font-semibold text-zinc-500 px-2 py-2 uppercase tracking-wider">
            添加资源
          </div>

          <button
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = 'image/*,video/*,audio/*';
              input.multiple = true;
              input.onchange = (e) => {
                const files = (e.target as HTMLInputElement).files;
                if (files && files.length > 0) {
                  alert(`已选择 ${files.length} 个文件（文件上传功能开发中）`);
                }
              };
              input.click();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-800/80 transition-all duration-200 group text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700">
              <Upload className="w-4 h-4 text-zinc-400 group-hover:text-zinc-200" />
            </div>
            <span className="text-sm font-medium text-zinc-300 group-hover:text-zinc-100">
              上传
            </span>
          </button>

          <button
            onClick={() => alert('图库功能开发中')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-800/80 transition-all duration-200 group text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700">
              <Grid className="w-4 h-4 text-zinc-400 group-hover:text-zinc-200" />
            </div>
            <span className="text-sm font-medium text-zinc-300 group-hover:text-zinc-100">
              从图库选择
            </span>
          </button>

          {/* Divider */}
          <div className="my-3 border-t border-zinc-800" />

          {/* Quick links */}
          <div className="space-y-1 px-1">
            {/* Dashboard entry - prominent */}
            <button
              onClick={handleOpenDashboard}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 hover:bg-violet-500/20 transition-colors group"
            >
              <Settings className="w-4 h-4 text-violet-400" />
              <div className="flex-1 text-left">
                <span className="text-sm font-medium text-violet-300 group-hover:text-violet-200">
                  管理后台
                </span>
                <p className="text-[10px] text-zinc-500">模型 / 密钥 / 系统设置</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-violet-500" />
            </button>

            {/* Quick links */}
            <div className="grid grid-cols-3 gap-1 pt-1">
              <ToolButton icon={Workflow} tooltip="工作流" onClick={() => alert('工作流功能开发中')} />
              <ToolButton icon={Clock} tooltip="历史记录" onClick={() => router.push('/dashboard?tab=generations')} />
              <ToolButton icon={HelpCircle} tooltip="帮助" onClick={() => alert('帮助文档开发中')} />
            </div>
          </div>
        </div>

        {/* Bottom status */}
        <div className="px-4 py-2 border-t border-zinc-800 flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-[10px] text-zinc-600">系统运行中</span>
          <span className="text-[10px] text-zinc-700 ml-auto">v0.1.0</span>
        </div>
      </div>
    </div>
  );
}
