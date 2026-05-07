'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import type { Viewport } from '@/lib/coordinates';
import type { CanvasNode } from '@/types/canvas';

interface MiniMapProps {
  viewport: Viewport;
  nodes: CanvasNode[];
  containerWidth: number;
  containerHeight: number;
}

const MINIMAP_WIDTH = 160;
const MINIMAP_HEIGHT = 120;
const WORLD_SIZE = 4000; // Assumed world size for minimap scale

export function MiniMap({
  viewport,
  nodes,
  containerWidth,
  containerHeight,
}: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = MINIMAP_WIDTH;
    const h = MINIMAP_HEIGHT;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Background with clip for rounded corners
    ctx.save();
    ctx.beginPath();
    const radius = 8;
    ctx.moveTo(radius, 0);
    ctx.lineTo(w - radius, 0);
    ctx.quadraticCurveTo(w, 0, w, radius);
    ctx.lineTo(w, h - radius);
    ctx.quadraticCurveTo(w, h, w - radius, h);
    ctx.lineTo(radius, h);
    ctx.quadraticCurveTo(0, h, 0, h - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 15, 30, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(37, 37, 64, 0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();

    // Scale factor: map world coordinates to minimap
    const scaleX = w / WORLD_SIZE;
    const scaleY = h / WORLD_SIZE;
    const scale = Math.min(scaleX, scaleY);

    // Center offset
    const offsetX = w / 2;
    const offsetY = h / 2;

    // Draw nodes as small dots
    nodes.forEach((node) => {
      const nx = offsetX + (node.position.x + node.width / 2) * scale;
      const ny = offsetY + (node.position.y + node.height / 2) * scale;

      if (nx < -5 || nx > w + 5 || ny < -5 || ny > h + 5) return;

      ctx.fillStyle = node.selected ? '#8b5cf6' : '#3f3f46';
      ctx.beginPath();
      ctx.arc(nx, ny, node.selected ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw viewport rect
    const canvasLeft = -viewport.x / viewport.zoom;
    const canvasTop = -viewport.y / viewport.zoom;
    const canvasRight = (containerWidth - viewport.x) / viewport.zoom;
    const canvasBottom = (containerHeight - viewport.y) / viewport.zoom;

    const vpX = offsetX + canvasLeft * scale;
    const vpY = offsetY + canvasTop * scale;
    const vpW = (canvasRight - canvasLeft) * scale;
    const vpH = (canvasBottom - canvasTop) * scale;

    ctx.strokeStyle = 'rgba(139, 92, 246, 0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(vpX, vpY, vpW, vpH);

    // Viewport fill
    ctx.fillStyle = 'rgba(139, 92, 246, 0.1)';
    ctx.fillRect(vpX, vpY, vpW, vpH);

    ctx.restore();
  }, [viewport, nodes, containerWidth, containerHeight]);

  useEffect(() => {
    const rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [draw]);

  return (
    <div
      className="fixed bottom-4 right-4 z-50 shadow-2xl"
      style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
      />
    </div>
  );
}
