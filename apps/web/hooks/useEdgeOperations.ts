'use client';

import { useCallback } from 'react';
import { useCanvasStore } from './useCanvasStore';

export function useEdgeOperations() {
  const addEdge = useCanvasStore((s) => s.addEdge);
  const deleteEdge = useCanvasStore((s) => s.deleteEdge);
  const selectEdge = useCanvasStore((s) => s.selectEdge);
  const edges = useCanvasStore((s) => s.edges);
  const nodes = useCanvasStore((s) => s.nodes);

  /**
   * Get the canvas position of a node's port handle.
   */
  const getPortPosition = useCallback(
    (nodeId: string, handleId: string): { x: number; y: number } | null => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return null;

      const isOutput = handleId.includes('output');
      return {
        x: isOutput ? node.position.x + node.width : node.position.x,
        y: node.position.y + 40, // Header height offset (h-10 = 40px)
      };
    },
    [nodes]
  );

  /**
   * Calculate the bounding box of all edges for SVG viewport.
   */
  const getEdgesBoundingBox = useCallback(() => {
    if (edges.length === 0) return null;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    edges.forEach((edge) => {
      const source = getPortPosition(edge.source, edge.sourceHandle);
      const target = getPortPosition(edge.target, edge.targetHandle);
      if (source && target) {
        minX = Math.min(minX, source.x, target.x);
        minY = Math.min(minY, source.y, target.y);
        maxX = Math.max(maxX, source.x, target.x);
        maxY = Math.max(maxY, source.y, target.y);
      }
    });

    return { minX, minY, maxX, maxY };
  }, [edges, getPortPosition]);

  return {
    edges,
    addEdge,
    deleteEdge,
    selectEdge,
    getPortPosition,
    getEdgesBoundingBox,
  };
}
