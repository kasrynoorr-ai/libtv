'use client';

import React, { useMemo } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import type { CanvasEdge, NodeType } from '@/types/canvas';

const EDGE_COLORS: Record<NodeType, string> = {
  text: '#a78bfa',
  image: '#60a5fa',
  video: '#f472b6',
  audio: '#34d399',
  script: '#fb923c',
  video_composite: '#22d3ee',
  character: '#34d399',
};

const DEFAULT_EDGE_COLOR = '#6b7280';

/**
 * Calculate a cubic bezier path between two points.
 * Control points curve outward horizontally for smooth S-curves.
 * Formula: M sx,sy C sx+offset,sy tx-offset,ty tx,ty
 */
function createBezierPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  const dx = Math.abs(x2 - x1);
  const controlOffset = Math.min(Math.max(dx * 0.45, 40), 150);
  return `M ${x1} ${y1} C ${x1 + controlOffset} ${y1}, ${x2 - controlOffset} ${y2}, ${x2} ${y2}`;
}

interface EdgeRendererProps {
  onEdgeContextMenu?: (edge: CanvasEdge, screenPos: { x: number; y: number }) => void;
}

export function EdgeRenderer({ onEdgeContextMenu }: EdgeRendererProps) {
  const edges = useCanvasStore((s) => s.edges);
  const nodes = useCanvasStore((s) => s.nodes);
  const selectEdge = useCanvasStore((s) => s.selectEdge);
  const selectedEdgeId = useCanvasStore((s) => s.selectedEdgeId);

  const nodeMap = useMemo(
    () => new Map(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const WORLD_SIZE = 20000;

  return (
    <svg
      className="absolute pointer-events-none"
      style={{
        left: 0,
        top: 0,
        width: WORLD_SIZE,
        height: WORLD_SIZE,
        overflow: 'visible',
      }}
    >
      <defs>
        <style>{`
          @keyframes edge-flow {
            0% { stroke-dashoffset: 20; }
            100% { stroke-dashoffset: 0; }
          }
          .edge-flow-anim {
            animation: edge-flow 1s linear infinite;
          }
        `}</style>
      </defs>
      <g className="pointer-events-auto">
        {edges.map((edge: CanvasEdge) => {
          const sourceNode = nodeMap.get(edge.source);
          const targetNode = nodeMap.get(edge.target);
          if (!sourceNode || !targetNode) return null;

          const sourceX = sourceNode.position.x + sourceNode.width;
          const sourceY = sourceNode.position.y + 36;
          const targetX = targetNode.position.x;
          const targetY = targetNode.position.y + 36;

          const path = createBezierPath(sourceX, sourceY, targetX, targetY);
          const color = EDGE_COLORS[sourceNode.type] || DEFAULT_EDGE_COLOR;
          const isSelected = edge.id === selectedEdgeId;

          return (
            <g key={edge.id}>
              {/* Invisible wider path for easier clicking */}
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={16}
                style={{ cursor: 'pointer' }}
                onClick={(e) => {
                  e.stopPropagation();
                  selectEdge(edge.id);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  selectEdge(edge.id);
                  onEdgeContextMenu?.(edge, { x: e.clientX, y: e.clientY });
                }}
              />

              {/* Visible edge path */}
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth={isSelected ? 3 : 2}
                strokeLinecap="round"
                style={{
                  cursor: 'pointer',
                  filter: isSelected
                    ? `drop-shadow(0 0 6px ${color}80)`
                    : 'none',
                  transition: 'stroke-width 0.15s ease',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  selectEdge(edge.id);
                }}
              />

              {/* Data flow animation: dashed line overlay */}
              <path
                d={path}
                fill="none"
                stroke={color}
                strokeWidth={isSelected ? 3 : 2}
                strokeLinecap="round"
                strokeDasharray="6 8"
                opacity={isSelected ? 0.8 : 0.4}
                className="edge-flow-anim"
                style={{
                  pointerEvents: 'none',
                }}
              />

              {/* Animated dot flow effect */}
              {isSelected && (
                <circle r={3} fill={color} opacity={0.9}>
                  <animateMotion
                    dur="2s"
                    repeatCount="indefinite"
                    path={path}
                  />
                </circle>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
