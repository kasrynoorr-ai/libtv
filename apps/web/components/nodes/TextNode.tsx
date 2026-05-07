'use client';

import React, { useCallback } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { PortHandle } from '@/components/canvas/PortHandle';
import { NodeActionBar } from '@/components/canvas/NodeActionBar';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import type { NodeComponentProps } from '@/types/canvas';

export function TextNode({
  node,
  selected,
  onSelect,
  onMove,
  onStartConnection,
  onEndConnection,
  onDelete,
}: NodeComponentProps) {
  const textContent = node.data?.content || '';
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  const handleContentChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateNodeData(node.id, { content: e.target.value });
    },
    [node.id, updateNodeData]
  );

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
      {/* Node Header */}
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
          <FileText className="w-3.5 h-3.5 text-violet-400" />
          <span className="text-xs font-medium text-muted-foreground">文本</span>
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

      {/* Node Content - scrollable */}
      <div className="flex flex-col h-[calc(100%-36px)]">
        {/* Textarea */}
        <div className="flex-1 p-3 min-h-0">
          <textarea
            className="w-full h-full bg-transparent text-sm text-foreground resize-none outline-none placeholder:text-muted-foreground/30"
            placeholder="在此输入文本内容..."
            value={textContent}
            onChange={handleContentChange}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* AI Action Bar */}
        <NodeActionBar nodeId={node.id} nodeType="text" />
      </div>

      {/* Ports */}
      <PortHandle
        nodeId={node.id}
        handleId="text-input"
        position="left"
        type="text"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
      <PortHandle
        nodeId={node.id}
        handleId="text-output"
        position="right"
        type="text"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
    </div>
  );
}
