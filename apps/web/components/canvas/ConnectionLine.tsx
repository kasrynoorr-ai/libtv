'use client';

import React, { useMemo } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

/**
 * Renders the connection line being dragged from a source port.
 */
export function ConnectionLine() {
  const isConnecting = useCanvasStore((s) => s.isConnecting);
  const connectionStart = useCanvasStore((s) => s.connectionStart);
  const connectionEnd = useCanvasStore((s) => s.connectionEnd);
  const nodes = useCanvasStore((s) => s.nodes);

  const pathData = useMemo(() => {
    if (!isConnecting || !connectionStart || !connectionEnd) return null;

    const sourceNode = nodes.find((n) => n.id === connectionStart.nodeId);
    if (!sourceNode) return null;

    // Source position: right edge of the source node
    const sourceX = sourceNode.position.x + sourceNode.width;
    const sourceY = sourceNode.position.y + 40; // Header height

    // Target position: current mouse position in canvas coordinates
    const targetX = connectionEnd.x;
    const targetY = connectionEnd.y;

    // Calculate bezier control points
    const dx = Math.abs(targetX - sourceX);
    const controlOffset = Math.min(Math.max(dx * 0.45, 40), 150);

    return {
      path: `M ${sourceX} ${sourceY} C ${sourceX + controlOffset} ${sourceY}, ${targetX - controlOffset} ${targetY}, ${targetX} ${targetY}`,
      sourceX,
      sourceY,
      targetX,
      targetY,
    };
  }, [isConnecting, connectionStart, connectionEnd, nodes]);

  if (!pathData) return null;

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{
        overflow: 'visible',
      }}
    >
      {/* Dashed drag line */}
      <path
        d={pathData.path}
        fill="none"
        stroke="#8b5cf6"
        strokeWidth={2}
        strokeDasharray="6 4"
        strokeLinecap="round"
        className="animate-pulse"
      />

      {/* Endpoint dot */}
      <circle
        cx={pathData.targetX}
        cy={pathData.targetY}
        r={4}
        fill="#8b5cf6"
        opacity={0.6}
      />
    </svg>
  );
}
