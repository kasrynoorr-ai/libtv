/**
 * Shared type definitions used by both frontend and backend.
 * Ensures type consistency across the entire application.
 */

// ===== Node Types =====
export type NodeType = 'text' | 'image' | 'video' | 'audio' | 'script';

export interface NodePosition {
  x: number;
  y: number;
}

export interface CanvasNodeData {
  id: string;
  type: NodeType;
  position: NodePosition;
  data: Record<string, any>;
  selected: boolean;
  width: number;
  height: number;
}

// ===== Edge Types =====
export interface CanvasEdgeData {
  id: string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
  selected?: boolean;
}

// ===== Project Types =====
export interface ProjectData {
  id: string;
  name: string;
  userId?: string;
  viewport: { x: number; y: number; zoom: number };
  nodes: CanvasNodeData[];
  edges: CanvasEdgeData[];
  createdAt: string;
  updatedAt: string;
}

// ===== API Response =====
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// ===== Skill Session =====
export interface SkillSession {
  sessionId: string;
  projectUuid: string;
  projectUrl: string;
  createdAt: string;
}

// ===== Generation =====
export interface GenerationProgress {
  nodeId: string;
  progress: number;
  stage: string;
}
