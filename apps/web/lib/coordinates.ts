/**
 * Coordinate transformation utilities for infinite canvas.
 * Handles conversion between screen coordinates and canvas coordinates.
 */

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

/**
 * Convert screen coordinates to canvas (world) coordinates.
 */
export function screenToCanvas(
  screenX: number,
  screenY: number,
  viewport: Viewport
): { x: number; y: number } {
  return {
    x: (screenX - viewport.x) / viewport.zoom,
    y: (screenY - viewport.y) / viewport.zoom,
  };
}

/**
 * Convert canvas (world) coordinates to screen coordinates.
 */
export function canvasToScreen(
  canvasX: number,
  canvasY: number,
  viewport: Viewport
): { x: number; y: number } {
  return {
    x: canvasX * viewport.zoom + viewport.x,
    y: canvasY * viewport.zoom + viewport.y,
  };
}

/**
 * Calculate the visible canvas bounds (in canvas coordinates).
 */
export function getVisibleBounds(
  viewport: Viewport,
  screenWidth: number,
  screenHeight: number
): { left: number; top: number; right: number; bottom: number } {
  const topLeft = screenToCanvas(0, 0, viewport);
  const bottomRight = screenToCanvas(screenWidth, screenHeight, viewport);
  return {
    left: topLeft.x,
    top: topLeft.y,
    right: bottomRight.x,
    bottom: bottomRight.y,
  };
}

/**
 * Calculate dynamic grid spacing based on zoom level.
 * At zoom 1x, grid size = 20px; at 0.5x, grid size = 40px; etc.
 */
export function getGridSpacing(zoom: number): { minor: number; major: number } {
  // Calculate base spacing: ensure grid lines are roughly 20-40px apart on screen
  let base = 20;
  if (zoom < 0.5) base = 40;
  else if (zoom < 0.25) base = 80;
  else if (zoom < 0.125) base = 160;
  else if (zoom > 2) base = 10;
  else if (zoom > 1.5) base = 15;

  return {
    minor: base,
    major: base * 5, // Every 5th line is a major grid line
  };
}

/**
 * Clamp zoom to allowed range.
 */
export function clampZoom(zoom: number, min = 0.1, max = 3): number {
  return Math.min(max, Math.max(min, zoom));
}
