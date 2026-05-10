'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Music, Trash2, Loader2 } from 'lucide-react';
import { PortHandle } from '@/components/canvas/PortHandle';
import { NodeActionBar } from '@/components/canvas/NodeActionBar';
import { Input } from '@/components/ui/input';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import type { NodeComponentProps } from '@/types/canvas';

export function AudioNode({
  node,
  selected,
  onSelect,
  onMove,
  onStartConnection,
  onEndConnection,
  onDelete,
}: NodeComponentProps) {
  const [audioUrl, setAudioUrl] = useState(node.data?.src || '');
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const isGenerating = node.data?.status === 'generating';

  // Sync from store when node data changes externally (e.g., generation complete)
  useEffect(() => {
    if (node.data?.src && node.data.src !== audioUrl) {
      setAudioUrl(node.data.src);
    }
  }, [node.data?.src]);

  // Auto-show preview when generation completes
  const previewUrl = node.data?.previewUrl || node.data?.generatedUrl || audioUrl;

  const handleUrlChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    setAudioUrl(newUrl);
    // Persist to store so URL survives re-renders
    updateNodeData(node.id, { src: newUrl });
  }, [node.id, updateNodeData]);

  return (
    <div
      className={`absolute rounded-xl bg-[#1a1a2e] border transition-all duration-150 ${
        selected
          ? 'border-[#8b5cf6] shadow-[0_0_15px_rgba(139,92,246,0.3)]'
          : 'border-[#2a2a40] hover:border-[#3a3a5c]'
      }`}
      style={{
        left: node.position.x,
        top: node.position.y,
        width: node.width,
        height: node.height,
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
          <Music className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs font-medium text-muted-foreground">音频</span>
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

      {/* Scrollable content */}
      <div className="flex flex-col h-[calc(100%-36px)] overflow-y-auto">
        {/* Audio Player / Placeholder */}
        <div className="flex items-center justify-center bg-zinc-900/50 mx-3 mt-3 rounded-lg"
          style={{ minHeight: 40 }}
        >
          {isGenerating ? (
            <div className="flex items-center gap-2 py-3">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              <span className="text-xs text-muted-foreground">生成中...</span>
            </div>
          ) : previewUrl ? (
            <audio
              src={previewUrl}
              controls
              className="w-full h-full px-2 py-2"
            />
          ) : (
            <div className="flex items-center gap-2 py-3 text-muted-foreground">
              <Music className="w-4 h-4 opacity-30" />
              <span className="text-xs opacity-50">输入 URL 添加音频</span>
            </div>
          )}
        </div>

        {/* URL Input */}
        <div className="px-3 mt-2">
          <Input
            placeholder="输入音频 URL..."
            value={audioUrl}
            onChange={handleUrlChange}
            onClick={(e) => e.stopPropagation()}
            className="h-8 text-xs bg-zinc-800 border-zinc-700"
          />
        </div>

        {/* Error state */}
        {node.data?.status === 'error' && (
          <div className="px-3 mt-1">
            <span className="text-[10px] text-red-400">
              {node.data?.error || '生成失败'}
            </span>
          </div>
        )}

        {/* AI Action Bar */}
        <NodeActionBar nodeId={node.id} nodeType="audio" />
      </div>

      {/* Ports */}
      <PortHandle
        nodeId={node.id}
        handleId="audio-input"
        position="left"
        type="audio"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
      <PortHandle
        nodeId={node.id}
        handleId="audio-output"
        position="right"
        type="audio"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
    </div>
  );
}
