'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Expand, Monitor, Smartphone, Square, Camera, Loader2 } from 'lucide-react';
import { useImageOperations } from '@/hooks/useImageOperations';

interface OutpaintModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodeId: string;
  imageUrl: string;
  originalSize: { width: number; height: number };
}

const RATIOS = [
  { label: '原图比例', value: 'original', icon: Square },
  { label: '16:9 宽屏', value: '16:9', icon: Monitor },
  { label: '9:16 竖屏', value: '9:16', icon: Smartphone },
  { label: '1:1 方形', value: '1:1', icon: Square },
  { label: '4:3 横屏', value: '4:3', icon: Camera },
  { label: '3:4 竖屏', value: '3:4', icon: Camera },
];

export function OutpaintModal({
  isOpen,
  onClose,
  nodeId,
  imageUrl,
  originalSize,
}: OutpaintModalProps) {
  const [selectedRatio, setSelectedRatio] = useState('16:9');
  const [prompt, setPrompt] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { state, outpaintImage } = useImageOperations();

  // Draw preview canvas
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width: ow, height: oh } = originalSize;
    const previewW = 280;
    const previewH = 220;

    canvas.width = previewW;
    canvas.height = previewH;

    // Parse ratio
    let tw = previewW;
    let th = previewH;
    if (selectedRatio === '16:9') { th = Math.round(previewW * 9 / 16); }
    else if (selectedRatio === '9:16') { tw = Math.round(previewH * 9 / 16); }
    else if (selectedRatio === '4:3') { th = Math.round(previewW * 3 / 4); }
    else if (selectedRatio === '3:4') { tw = Math.round(previewH * 3 / 4); }
    // For 'original' and '1:1', keep as previewW x previewH

    canvas.width = Math.max(previewW, tw);
    canvas.height = Math.max(previewH, th);

    // Fill background (expansion area)
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Calculate original image placement (centered)
    const scaleX = (previewW * 0.6) / ow;
    const scaleY = (previewH * 0.6) / oh;
    const imgScale = Math.min(scaleX, scaleY);
    const imgW = ow * imgScale;
    const imgH = oh * imgScale;
    const imgX = (canvas.width - imgW) / 2;
    const imgY = (canvas.height - imgH) / 2;

    // Draw placeholder for original image
    ctx.fillStyle = '#52525b';
    ctx.fillRect(imgX, imgY, imgW, imgH);

    // Draw border around original
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 2;
    ctx.strokeRect(imgX, imgY, imgW, imgH);

    // Label
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '11px monospace';
    ctx.fillText(`${ow}×${oh}`, imgX + 4, imgY + 14);

    // Fill expansion areas with pattern
    ctx.fillStyle = 'rgba(139, 92, 246, 0.05)';
    // Left expansion
    if (imgX > 0) ctx.fillRect(0, 0, imgX, canvas.height);
    // Right expansion
    if (imgX + imgW < canvas.width) ctx.fillRect(imgX + imgW, 0, canvas.width - imgX - imgW, canvas.height);
    // Top expansion
    if (imgY > 0) ctx.fillRect(imgX, 0, imgW, imgY);
    // Bottom expansion
    if (imgY + imgH < canvas.height) ctx.fillRect(imgX, imgY + imgH, imgW, canvas.height - imgY - imgH);
  }, [selectedRatio, originalSize, isOpen]);

  const handleConfirm = async () => {
    await outpaintImage({
      nodeId,
      imageUrl,
      targetRatio: selectedRatio,
      prompt: prompt || undefined,
    });
    if (state.status === 'completed') {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl bg-zinc-900 border-zinc-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Expand className="w-5 h-5 text-cyan-400" />
            AI 智能扩图
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-6 py-4">
          {/* Left: Ratio Selection */}
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-zinc-400 mb-2 block">选择目标比例</Label>
              <div className="grid grid-cols-2 gap-2">
                {RATIOS.map((ratio) => {
                  const Icon = ratio.icon;
                  return (
                    <button
                      key={ratio.value}
                      onClick={() => setSelectedRatio(ratio.value)}
                      className={`flex items-center gap-2 p-2.5 rounded-lg border transition-all text-left ${
                        selectedRatio === ratio.value
                          ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300'
                          : 'border-zinc-700 hover:border-zinc-500 text-zinc-400'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-medium">{ratio.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt */}
            <div className="space-y-2">
              <Label className="text-xs text-zinc-400">扩图提示词（可选）</Label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述你希望扩展区域的内容..."
                className="w-full h-20 bg-zinc-950 border border-zinc-700 rounded-lg p-2.5 text-xs text-zinc-200 resize-none outline-none focus:border-zinc-500 placeholder:text-zinc-600"
              />
            </div>

            {/* Info */}
            <div className="text-[11px] text-zinc-500 space-y-1 bg-zinc-950/50 p-3 rounded-lg">
              <p>扩图区域将由 AI 自动生成，保持原图风格</p>
              <p>处理时间约 20-40 秒</p>
              <p>支持最高 4K 分辨率输出</p>
            </div>

            {/* Progress */}
            {state.status === 'processing' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-3 h-3 animate-spin text-cyan-400" />
                  正在扩图中...
                </div>
                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all rounded-full"
                    style={{ width: `${state.progress}%` }}
                  />
                </div>
              </div>
            )}

            {state.status === 'error' && (
              <div className="text-xs text-red-400 bg-red-500/10 rounded-lg px-3 py-2">
                扩图失败: {state.error}
              </div>
            )}
          </div>

          {/* Right: Preview Canvas */}
          <div className="bg-zinc-950 rounded-lg p-3 flex items-center justify-center border border-zinc-800 min-h-[240px]">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[220px] object-contain rounded"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            className="border-zinc-700"
            disabled={state.status === 'processing'}
          >
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={state.status === 'processing'}
            className="bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-700 hover:to-violet-700"
          >
            {state.status === 'processing' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
                处理中...
              </>
            ) : (
              '开始扩图'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
