'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import { getGridSpacing } from '@/lib/coordinates';
import type { Viewport } from '@/lib/coordinates';

interface GridBackgroundProps {
  viewport: Viewport;
  width: number;
  height: number;
}

export function GridBackground({ viewport, width, height }: GridBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Background fill
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, width, height);

    // Calculate grid spacing
    const { minor: minorSpacing, major: majorSpacing } = getGridSpacing(viewport.zoom);

    // Calculate visible range with some padding
    const padding = 100;
    const startX = -viewport.x / viewport.zoom - padding;
    const startY = -viewport.y / viewport.zoom - padding;
    const endX = (width - viewport.x) / viewport.zoom + padding;
    const endY = (height - viewport.y) / viewport.zoom + padding;

    // Align to grid spacing
    const gridStartX = Math.floor(startX / minorSpacing) * minorSpacing;
    const gridStartY = Math.floor(startY / minorSpacing) * minorSpacing;

    // Set canvas transform for zoom/pan
    ctx.setTransform(viewport.zoom, 0, 0, viewport.zoom, viewport.x, viewport.y);

    ctx.beginPath();

    // Draw minor grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1 / viewport.zoom;

    for (let x = gridStartX; x <= endX; x += minorSpacing) {
      if (x % majorSpacing !== 0) {
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
      }
    }

    for (let y = gridStartY; y <= endY; y += minorSpacing) {
      if (y % majorSpacing !== 0) {
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
      }
    }

    ctx.stroke();

    // Draw major grid lines
    ctx.strokeStyle = '#252540';
    ctx.lineWidth = 1.5 / viewport.zoom;

    const majorStartX = Math.floor(startX / majorSpacing) * majorSpacing;
    const majorStartY = Math.floor(startY / majorSpacing) * majorSpacing;

    for (let x = majorStartX; x <= endX; x += majorSpacing) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }

    for (let y = majorStartY; y <= endY; y += majorSpacing) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }

    ctx.stroke();

    // Reset transform
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }, [viewport, width, height]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0"
      style={{ width, height }}
    />
  );
}
