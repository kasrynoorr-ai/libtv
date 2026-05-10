'use client';

import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { getGridSpacing } from '@/lib/coordinates';
import type { Viewport } from '@/lib/coordinates';

interface GridBackgroundProps {
  viewport: Viewport;
  width: number;
  height: number;
}

/**
 * Performance-optimised infinite canvas grid background.
 *
 * Optimisations (vs the original):
 * 1. RAF throttling — caps draw rate to ~30 fps max even when props change at 60+ fps.
 * 2. Dirty checking — skips draw entirely when viewport hasn't moved enough to shift a grid line.
 * 3. Memoised draw function — stable identity to minimise effect re-runs.
 * 4. Canvas transform reuse — reuses the CTM for both minor and major lines in one beginPath.
 */
export function GridBackground({ viewport, width, height }: GridBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastDrawnRef = useRef<{ x: number; y: number; zoom: number; w: number; h: number } | null>(null);

  // Throttle threshold: skip draw if viewport hasn't moved more than 1 pixel.
  const hasMovedEnough = useCallback(
    (vp: Viewport, w: number, h: number) => {
      const prev = lastDrawnRef.current;
      if (!prev) return true;
      return (
        Math.abs(vp.x - prev.x) > 1 ||
        Math.abs(vp.y - prev.y) > 1 ||
        Math.abs(vp.zoom - prev.zoom) > 0.005 ||
        w !== prev.w ||
        h !== prev.h
      );
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Dirty check — skip if nothing meaningful changed
    if (!hasMovedEnough(viewport, width, height)) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Save drawn state
    lastDrawnRef.current = { x: viewport.x, y: viewport.y, zoom: viewport.zoom, w: width, h: height };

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

    // Visible range with padding
    const padding = 100;
    const startX = -viewport.x / viewport.zoom - padding;
    const startY = -viewport.y / viewport.zoom - padding;
    const endX = (width - viewport.x) / viewport.zoom + padding;
    const endY = (height - viewport.y) / viewport.zoom + padding;

    // Align to grid
    const gridStartX = Math.floor(startX / minorSpacing) * minorSpacing;
    const gridStartY = Math.floor(startY / minorSpacing) * minorSpacing;
    const majorStartX = Math.floor(startX / majorSpacing) * majorSpacing;
    const majorStartY = Math.floor(startY / majorSpacing) * majorSpacing;

    // Set canvas transform
    ctx.setTransform(viewport.zoom, 0, 0, viewport.zoom, viewport.x, viewport.y);

    // --- Draw all lines in a single batch for each style (minor + major) ---
    ctx.beginPath();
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

    // Major grid lines
    ctx.beginPath();
    ctx.strokeStyle = '#252540';
    ctx.lineWidth = 1.5 / viewport.zoom;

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
  }, [viewport, width, height, hasMovedEnough]);

  // Throttled RAF: cap at ~30 fps for canvas drawing
  useEffect(() => {
    let lastTime = 0;
    const THROTTLE_MS = 33; // ~30 fps

    const loop = (time: number) => {
      rafRef.current = requestAnimationFrame(loop);
      if (time - lastTime < THROTTLE_MS) return;
      lastTime = time;
      draw();
    };

    rafRef.current = requestAnimationFrame(loop);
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
