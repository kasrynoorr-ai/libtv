'use client';

import React, { useState, useCallback } from 'react';
import {
  Image as ImageIcon,
  Trash2,
  Loader2,
  ZoomIn,
  Expand,
} from 'lucide-react';
import { PortHandle } from '@/components/canvas/PortHandle';
import { NodeActionBar } from '@/components/canvas/NodeActionBar';
import { Input } from '@/components/ui/input';
import { OutpaintModal } from '@/components/modals/OutpaintModal';
import { useImageOperations } from '@/hooks/useImageOperations';
import type { NodeComponentProps } from '@/types/canvas';

export function ImageNode({
  node,
  selected,
  onSelect,
  onMove,
  onStartConnection,
  onEndConnection,
  onDelete,
}: NodeComponentProps) {
  const [showToolbar, setShowToolbar] = useState(false);
  const [showOutpaint, setShowOutpaint] = useState(false);
  const [activeTool, setActiveTool] = useState<'upscale' | 'outpaint' | null>(
    null
  );
  const [showScaleMenu, setShowScaleMenu] = useState(false);

  const { state, upscaleImage } = useImageOperations();
  const isGenerating = node.data?.status === 'generating';
  const imageUrl = node.data?.previewUrl || node.data?.src || '';
  const edits = node.data?.edits || [];
  const lastUpscale = edits.find((e: any) => e.type === 'upscale');

  const handleUpscale = useCallback(
    async (scale: 2 | 4 | 8) => {
      setActiveTool('upscale');
      setShowScaleMenu(false);
      await upscaleImage({
        nodeId: node.id,
        imageUrl,
        scale,
      });
      setActiveTool(null);
    },
    [node.id, imageUrl, upscaleImage]
  );

  return (
    <>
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
        onMouseEnter={() => setShowToolbar(true)}
        onMouseLeave={() => setShowToolbar(false)}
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
            <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-medium text-muted-foreground">图片</span>
            {isGenerating && (
              <Loader2 className="w-3 h-3 animate-spin text-violet-400" />
            )}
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

        {/* Scrollable content area */}
        <div className="flex flex-col h-[calc(100%-36px)] overflow-y-auto">
          {/* Image Preview Area */}
          <div className="relative flex items-center justify-center bg-zinc-900/50 mx-3 mt-3 rounded-lg overflow-hidden"
            style={{ minHeight: 120 }}
          >
            {isGenerating || activeTool === 'upscale' ? (
              <div className="flex flex-col items-center gap-2 py-6">
                <Loader2 className="w-6 h-6 animate-spin text-violet-400" />
                <span className="text-xs text-muted-foreground">
                  {activeTool === 'upscale' ? '高清放大中...' : '生成中...'}
                </span>
                {state.progress > 0 && (
                  <div className="w-32 h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 transition-all rounded-full"
                      style={{ width: `${state.progress}%` }}
                    />
                  </div>
                )}
              </div>
            ) : imageUrl ? (
              <>
                <img
                  src={imageUrl}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
                {/* Floating Toolbar */}
                {showToolbar && !activeTool && (
                  <div className="absolute top-2 right-2 flex gap-1.5 bg-zinc-900/90 backdrop-blur p-1.5 rounded-lg border border-zinc-700 shadow-xl">
                    {/* Upscale button with dropdown */}
                    <div
                      className="relative"
                      onMouseEnter={() => setShowScaleMenu(true)}
                      onMouseLeave={() => setShowScaleMenu(false)}
                    >
                      <button
                        className="p-1.5 hover:bg-zinc-700 rounded transition-colors"
                        title="高清放大"
                      >
                        <ZoomIn className="w-3.5 h-3.5 text-zinc-300" />
                      </button>
                      {showScaleMenu && (
                        <div className="absolute right-0 top-full mt-1 flex flex-col bg-zinc-800 rounded-lg p-1 shadow-xl border border-zinc-700 min-w-[110px] z-50">
                            {[2, 4, 8].map((scale) => (
                              <button
                                key={scale}
                                onClick={() => handleUpscale(scale as 2 | 4 | 8)}
                                className="flex items-center gap-2 px-2.5 py-1.5 text-xs hover:bg-zinc-700 rounded text-zinc-300"
                              >
                                <ZoomIn className="w-3 h-3 text-violet-400" />
                                高清 {scale}x
                              </button>
                            ))}
                          </div>
                      )}
                    </div>

                    {/* Outpaint button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowOutpaint(true);
                      }}
                      className="p-1.5 hover:bg-zinc-700 rounded transition-colors"
                      title="AI 扩图"
                    >
                      <Expand className="w-3.5 h-3.5 text-zinc-300" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6 text-muted-foreground">
                <ImageIcon className="w-8 h-8 opacity-30" />
                <span className="text-xs opacity-50">输入 URL 或生成图片</span>
              </div>
            )}
          </div>

          {/* URL Input */}
          <div className="px-3 mt-2">
            <Input
              placeholder="输入图片 URL 或提示词..."
              defaultValue={imageUrl}
              onClick={(e) => e.stopPropagation()}
              className="h-8 text-xs bg-zinc-800 border-zinc-700"
            />
          </div>

          {/* Bottom info bar */}
          {lastUpscale?.status === 'completed' && (
            <div className="px-3 mt-1">
              <span className="text-[10px] text-green-400/70">
                已放大 {lastUpscale.scale}x
              </span>
            </div>
          )}

          {/* Error state */}
          {node.data?.status === 'error' && (
            <div className="px-3 mt-1">
              <span className="text-[10px] text-red-400">
                {node.data?.error || '处理失败'}
              </span>
            </div>
          )}

          {/* AI Action Bar */}
          <NodeActionBar nodeId={node.id} nodeType="image" />
        </div>

        {/* Ports */}
        <PortHandle
          nodeId={node.id}
          handleId="image-input"
          position="left"
          type="image"
          onStartConnection={onStartConnection}
          onEndConnection={onEndConnection}
        />
        <PortHandle
          nodeId={node.id}
          handleId="image-output"
          position="right"
          type="image"
          onStartConnection={onStartConnection}
          onEndConnection={onEndConnection}
        />
      </div>

      {/* Outpaint Modal */}
      <OutpaintModal
        isOpen={showOutpaint}
        onClose={() => setShowOutpaint(false)}
        nodeId={node.id}
        imageUrl={imageUrl}
        originalSize={node.data?.originalSize || { width: 512, height: 512 }}
      />
    </>
  );
}
