'use client';

import { useCallback } from 'react';
import { useCanvasStore } from './useCanvasStore';
import type { NodeType, CanvasNode } from '@/types/canvas';

export function useNodeOperations() {
  const addNode = useCanvasStore((s) => s.addNode);
  const deleteNode = useCanvasStore((s) => s.deleteNode);
  const duplicateNode = useCanvasStore((s) => s.duplicateNode);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const nodes = useCanvasStore((s) => s.nodes);
  const viewport = useCanvasStore((s) => s.viewport);

  /**
   * Create a node at the center of the current viewport.
   */
  const createNodeAtCenter = useCallback(
    (type: NodeType): CanvasNode | null => {
      // Calculate center of viewport in canvas coordinates
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;

      return addNode(type, { x: centerX - 140, y: centerY - 60 });
    },
    [addNode, viewport]
  );

  /**
   * Create a node at a specific canvas coordinate.
   */
  const createNodeAtPosition = useCallback(
    (type: NodeType, position: { x: number; y: number }): CanvasNode => {
      return addNode(type, position);
    },
    [addNode]
  );

  return {
    nodes,
    createNodeAtCenter,
    createNodeAtPosition,
    deleteNode,
    duplicateNode,
    selectNode,
    updateNodePosition,
    updateNodeData,
  };
}
