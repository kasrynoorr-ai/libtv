/**
 * Core type definitions for the infinite canvas system.
 */

import type { Viewport } from '@/lib/coordinates';

// ===== Node Types =====
export type NodeType = 'text' | 'image' | 'video' | 'audio' | 'script' | 'video_composite' | 'character';

export interface CanvasNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: Record<string, any>;
  selected: boolean;
  width: number;
  height: number;
}

// ===== Edge (Connection) Types =====
export interface CanvasEdge {
  id: string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
  selected?: boolean;
}

// ===== Store Types =====
export interface CanvasState {
  // Viewport
  viewport: Viewport;
  setViewport: (partial: Partial<Viewport>) => void;

  // Nodes
  nodes: CanvasNode[];
  selectedNodeId: string | null;

  // Edges
  edges: CanvasEdge[];
  selectedEdgeId: string | null;

  // Connection dragging
  isConnecting: boolean;
  connectionStart: { nodeId: string; handleId: string } | null;
  connectionEnd: { x: number; y: number } | null;

  // Undo/Redo
  undoStack: string[];
  redoStack: string[];
  undo: () => void;
  redo: () => void;
  _saveSnapshot: () => void;
  addNode: (type: NodeType, position: { x: number; y: number }) => CanvasNode;
  updateNodePosition: (id: string, position: { x: number; y: number }) => void;
  updateNodeData: (id: string, data: Partial<Record<string, any>>) => void;
  selectNode: (id: string | null) => void;
  deleteNode: (id: string) => void;
  duplicateNode: (id: string) => CanvasNode | null;
  addEdge: (edge: Omit<CanvasEdge, 'id'>) => CanvasEdge;
  selectEdge: (id: string | null) => void;
  deleteEdge: (id: string) => void;
  startConnection: (nodeId: string, handleId: string) => void;
  updateConnectionEnd: (x: number, y: number) => void;
  endConnection: () => void;
  completeConnection: (targetNodeId: string, targetHandleId: string) => void;
}

// ===== Node Component Props =====
export interface NodeComponentProps {
  node: CanvasNode;
  selected: boolean;
  onSelect: (id: string) => void;
  onMove: (id: string, position: { x: number; y: number }) => void;
  onStartConnection: (nodeId: string, handleId: string) => void;
  onEndConnection: (targetNodeId: string, targetHandleId: string) => void;
  onDelete: (id: string) => void;
}
