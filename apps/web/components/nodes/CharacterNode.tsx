'use client';

import React, { useCallback } from 'react';
import { User, Trash2, Upload } from 'lucide-react';
import { PortHandle } from '@/components/canvas/PortHandle';
import { NodeActionBar } from '@/components/canvas/NodeActionBar';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import type { NodeComponentProps } from '@/types/canvas';
import type { CharacterNodeData } from '@/types/nodes';

export function CharacterNode({
  node,
  selected,
  onSelect,
  onMove,
  onStartConnection,
  onEndConnection,
  onDelete,
}: NodeComponentProps) {
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const data = (node.data || {}) as CharacterNodeData;
  const hasImage = !!data.imageUrl;

  const handleFieldChange = useCallback(
    (field: string, value: any) => {
      updateNodeData(node.id, { [field]: value });
    },
    [node.id, updateNodeData]
  );

  return (
    <div
      className={`absolute rounded-xl bg-[#1a1a2e] border transition-all duration-150 overflow-hidden ${
        selected
          ? 'border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
          : 'border-[#2a2a40] hover:border-[#3a3a5c]'
      }`}
      style={{
        left: node.position.x,
        top: node.position.y,
        width: node.width,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b border-[#2a2a40] cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => {
          e.stopPropagation();
          const startPos = { x: e.clientX, y: e.clientY };
          const nodeStartPos = { ...node.position };
          const handleMouseMove = (me: MouseEvent) => {
            const dx = me.clientX - startPos.x;
            const dy = me.clientY - startPos.y;
            onMove(node.id, {
              x: nodeStartPos.x + dx / ((window as any).__canvasViewport?.zoom || 1),
              y: nodeStartPos.y + dy / ((window as any).__canvasViewport?.zoom || 1),
            });
          };
          const handleMouseUp = () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
          };
          document.addEventListener('mousemove', handleMouseMove);
          document.addEventListener('mouseup', handleMouseUp);
        }}
      >
        <div className="flex items-center gap-2">
          <User className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs font-medium text-muted-foreground">角色</span>
        </div>
        <button
          className="opacity-0 hover:opacity-100 transition-opacity p-1 hover:bg-zinc-700 rounded"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(node.id);
          }}
        >
          <Trash2 className="w-3 h-3 text-muted-foreground hover:text-red-400" />
        </button>
      </div>

      {/* Content */}
      <div className="p-3 space-y-2.5">
        {/* Character image */}
        <div className="flex gap-2">
          {hasImage ? (
            <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
              <img
                src={data.imageUrl}
                alt={data.name}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => handleFieldChange('imageUrl', '')}
                className="absolute top-0.5 right-0.5 p-0.5 bg-black/50 rounded-full"
              >
                <Trash2 className="w-2.5 h-2.5 text-zinc-300" />
              </button>
            </div>
          ) : (
            <div className="w-16 h-16 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0 border border-dashed border-zinc-700">
              <Upload className="w-5 h-5 text-zinc-600" />
            </div>
          )}

          <div className="flex-1 space-y-1.5 min-w-0">
            <input
              value={data.name || ''}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 outline-none focus:border-emerald-500/50 transition-colors"
              placeholder="角色名称"
            />
            <input
              value={data.imageUrl || ''}
              onChange={(e) => handleFieldChange('imageUrl', e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-[10px] text-zinc-400 outline-none focus:border-emerald-500/50 transition-colors"
              placeholder="定妆照 URL..."
            />
          </div>
        </div>

        {/* Description */}
        <textarea
          value={data.description || ''}
          onChange={(e) => handleFieldChange('description', e.target.value)}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-2 text-[11px] text-zinc-300 resize-none outline-none focus:border-emerald-500/50 transition-colors placeholder:text-zinc-600"
          rows={2}
          placeholder="角色描述 (将作为 Prompt 注入)..."
        />

        {/* Options row */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label className="text-[9px] text-zinc-600 block mb-0.5">一致性参数</label>
            <input
              value={data.consistencySeed || ''}
              onChange={(e) => handleFieldChange('consistencySeed', e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-[10px] text-zinc-300 outline-none focus:border-emerald-500/50 transition-colors font-mono"
              placeholder="sref code"
            />
          </div>
          <div className="w-20">
            <label className="text-[9px] text-zinc-600 block mb-0.5">比例</label>
            <select
              value={data.aspectRatio || '16:9'}
              onChange={(e) => handleFieldChange('aspectRatio', e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-1 py-1 text-[10px] text-zinc-300 outline-none"
            >
              <option value="1:1">1:1</option>
              <option value="16:9">16:9</option>
              <option value="9:16">9:16</option>
              <option value="4:3">4:3</option>
            </select>
          </div>
        </div>
      </div>

      {/* AI Action Bar */}
      <NodeActionBar nodeId={node.id} nodeType="character" />

      {/* Ports */}
      <PortHandle
        nodeId={node.id}
        handleId="character-output"
        position="right"
        type="script"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
    </div>
  );
}
