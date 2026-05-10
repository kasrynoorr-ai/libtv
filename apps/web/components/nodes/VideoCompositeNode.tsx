'use client';

import React, { useMemo } from 'react';
import { Film, Trash2, Play, Scissors, Loader2 } from 'lucide-react';
import { PortHandle } from '@/components/canvas/PortHandle';
import { NodeActionBar } from '@/components/canvas/NodeActionBar';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import type { NodeComponentProps } from '@/types/canvas';

export function VideoCompositeNode({
  node,
  selected,
  onSelect,
  onMove,
  onStartConnection,
  onEndConnection,
  onDelete,
}: NodeComponentProps) {
  const edges = useCanvasStore((s) => s.edges);
  const nodes = useCanvasStore((s) => s.nodes);

  // Find connected video nodes (incoming edges)
  const connectedVideos = useMemo(() => {
    const incomingEdges = edges.filter((e) => e.target === node.id);
    return incomingEdges
      .map((edge) => nodes.find((n) => n.id === edge.source))
      .filter((n): n is NonNullable<typeof n> => n !== undefined && n.type === 'video');
  }, [edges, nodes, node.id]);

  const isGenerating = node.data?.status === 'generating';
  const hasVideos = connectedVideos.length > 0;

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
          <Film className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-medium text-muted-foreground">视频合成</span>
          <span className="px-1.5 py-0.5 text-[9px] font-semibold bg-cyan-500/20 text-cyan-400 rounded">Beta</span>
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
      <div className="flex flex-col h-[calc(100%-36px)] overflow-y-auto">
        <div className="p-3 space-y-3">
          {isGenerating ? (
            <div className="flex flex-col items-center gap-2 py-6">
              <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
              <span className="text-xs text-muted-foreground">合成中...</span>
            </div>
          ) : hasVideos ? (
            <>
              {/* Connected source videos */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-muted-foreground">输入视频 ({connectedVideos.length})</span>
                  {node.data?.previewUrl && (
                    <video
                      src={node.data.previewUrl}
                      className="w-full h-24 object-cover rounded-lg mt-1"
                      controls
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {connectedVideos.map((videoNode) => (
                    <div
                      key={videoNode.id}
                      className="relative bg-zinc-900/50 rounded-lg overflow-hidden aspect-video"
                    >
                      {videoNode.data?.previewUrl || videoNode.data?.src ? (
                        <video
                          src={videoNode.data.previewUrl || videoNode.data.src}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground/40 text-[10px]">
                          等待生成
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Compose button */}
              <button
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium
                  bg-cyan-600/20 text-cyan-400 border border-cyan-600/30 rounded-lg
                  hover:bg-cyan-600/30 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  // TODO: Trigger actual video composition
                  useCanvasStore.getState().updateNodeData(node.id, { status: 'generating' });
                }}
              >
                <Scissors className="w-3.5 h-3.5" />
                合成视频
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-muted-foreground/40">
              <Film className="w-8 h-8 opacity-30" />
              <span className="text-xs opacity-50">连接视频节点到左侧端口进行合成</span>
            </div>
          )}
        </div>

        {/* AI Action Bar */}
        <NodeActionBar nodeId={node.id} nodeType="video_composite" />
      </div>

      {/* Ports */}
      <PortHandle
        nodeId={node.id}
        handleId="composite-input"
        position="left"
        type="video"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
      <PortHandle
        nodeId={node.id}
        handleId="composite-output"
        position="right"
        type="video"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
    </div>
  );
}
