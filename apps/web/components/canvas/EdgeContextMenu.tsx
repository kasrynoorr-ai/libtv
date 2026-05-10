'use client';

import React from 'react';
import { X, ArrowRight, Zap, AlertCircle } from 'lucide-react';
import type { CanvasEdge, CanvasNode } from '@/types/canvas';

interface EdgeContextMenuProps {
  edge: CanvasEdge;
  sourceNode: CanvasNode;
  targetNode: CanvasNode;
  sourceHasContent: boolean;
  position: { x: number; y: number };
  onGenerate: (edgeId: string) => void;
  onClose: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  text: '文本',
  image: '图片',
  video: '视频',
  audio: '音频',
  script: '脚本',
  video_composite: '视频合成',
  character: '角色',
};

/**
 * Right-click context menu for existing canvas edges.
 * Provides a "用上游内容生成下游" action that reads the source node's
 * generated content and uses it as a prompt for the target node.
 */
export function EdgeContextMenu({
  edge,
  sourceNode,
  targetNode,
  sourceHasContent,
  position,
  onGenerate,
  onClose,
}: EdgeContextMenuProps) {
  const sourceLabel = TYPE_LABELS[sourceNode.type] || sourceNode.type;
  const targetLabel = TYPE_LABELS[targetNode.type] || targetNode.type;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50" onClick={onClose} />

      {/* Menu */}
      <div
        className="fixed z-50 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden min-w-[200px] animate-in fade-in zoom-in-95 duration-150"
        style={{ left: position.x, top: position.y }}
      >
        {/* Header */}
        <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
              使用上游生成
            </span>
            <button
              onClick={onClose}
              className="p-0.5 hover:bg-zinc-800 rounded transition-colors"
            >
              <X className="w-3 h-3 text-zinc-500" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-[11px] text-violet-400 font-medium">{sourceLabel}</span>
            <ArrowRight className="w-3 h-3 text-zinc-600" />
            <span className="text-[11px] text-cyan-400 font-medium">{targetLabel}</span>
          </div>
        </div>

        {/* Body */}
        <div className="p-3">
          {!sourceHasContent ? (
            <div className="flex items-start gap-2 text-[11px] text-zinc-500 bg-zinc-800/50 rounded-lg px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-zinc-400 font-medium mb-0.5">源节点尚无生成内容</div>
                <div className="text-zinc-600">
                  请先在 <span className="text-violet-400">{sourceLabel}</span> 节点中完成生成
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={() => onGenerate(edge.id)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 hover:border-violet-500/40 transition-all group"
            >
              <Zap className="w-4 h-4 text-violet-400 group-hover:text-violet-300" />
              <div className="text-left">
                <div className="text-[12px] font-medium text-violet-300 group-hover:text-violet-200">
                  用{sourceLabel}内容生成{targetLabel}
                </div>
                <p className="text-[9px] text-zinc-500 mt-0.5">
                  自动读取上游内容，选择{targetLabel}模型并触发生成
                </p>
              </div>
            </button>
          )}
        </div>
      </div>
    </>
  );
}
