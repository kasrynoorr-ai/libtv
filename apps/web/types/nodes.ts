/**
 * LibTV node type definitions — aligned with actual LibTV screenshot UI.
 */

export enum NodeType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  VIDEO_COMPOSITE = 'video_composite',
  AUDIO = 'audio',
  SCRIPT = 'script',
  CHARACTER = 'character',
}

export interface BaseNode {
  id: string;
  type: NodeType;
  label: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  position: { x: number; y: number };
  data: Record<string, any>;
  createdAt: number;
  updatedAt: number;
}

export interface ScriptNodeData {
  id: string;
  type: NodeType.SCRIPT;
  label: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  content: {
    title: string;
    genre: string;
    duration: string;
    tone: string;
    prologue: string;
    scene: string;
  };
  aiModel: {
    name: string;
    provider: 'liblib' | 'openai' | 'custom';
    parameters: Record<string, any>;
  };
  createdAt: number;
  updatedAt: number;
}

export interface ImageNodeData {
  id: string;
  type: NodeType.IMAGE;
  label: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  imageType: 'first_frame' | 'character' | 'character_triview' | 'reference';
  url: string;
  originalSize: { width: number; height: number };
  edits: {
    upscale?: {
      scale: 2 | 4 | 8;
      status: 'idle' | 'processing' | 'completed' | 'error';
      resultUrl?: string;
    };
    outpaint?: {
      targetRatio: '16:9' | '9:16' | '1:1' | '3:2';
      status: 'idle' | 'processing' | 'completed' | 'error';
      resultUrl?: string;
    };
  };
  aiModel: {
    name: string;
    resolution: '1K' | '2K' | '4K';
    aspectRatio: string;
    camera?: string;
  };
  createdAt: number;
  updatedAt: number;
}

export interface VideoNodeData {
  id: string;
  type: NodeType.VIDEO;
  label: string;
  status: 'idle' | 'processing' | 'completed' | 'error';
  mode: 'text_to_video' | 'image_to_video' | 'reference_video';
  url?: string;
  thumbnail?: string;
  parameters: {
    model: string;
    aspectRatio: '16:9' | '9:16' | '1:1';
    resolution: '720P' | '1080P' | '4K';
    duration: number;
    fps?: number;
  };
  references: {
    firstFrame?: string;
    character?: string;
  };
  createdAt: number;
  updatedAt: number;
}

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
  animated?: boolean;
  style?: React.CSSProperties;
}

export interface CanvasState {
  nodes: Map<string, BaseNode>;
  edges: CanvasEdge[];
  selectedNode: string | null;
  zoom: number;
  viewport: {
    x: number;
    y: number;
    zoom: number;
  };
}

// ===== Script Row (分镜头表格) =====
export interface ScriptRowData {
  id: string;
  duration: number;       // 时长 (秒)
  visualDesc: string;     // 画面描述
  character: string;      // 角色
  shotType: string;       // 景别: CU / MS / LS
  emotion: string;        // 情绪
  cameraMove: string;     // 运镜
  dialogue: string;       // 对白
  audio: string;          // 音效/BGM
  prompt: string;         // 自动生成的 Prompt
}

export const defaultScriptRow: Omit<ScriptRowData, 'id'> = {
  duration: 3,
  visualDesc: '',
  character: '',
  shotType: 'MS',
  emotion: '',
  cameraMove: '',
  dialogue: '',
  audio: '',
  prompt: '',
};

// Script node data with table rows
export interface ScriptTableData {
  title: string;
  type: 'short-drama' | 'commercial';
  rows: ScriptRowData[];
}

// ===== Character Node (角色节点) =====
export interface CharacterNodeData {
  name: string;
  description: string;
  imageUrl?: string;        // 定妆照
  consistencySeed?: string; // 一致性参数 (sref code)
  aspectRatio: string;      // 默认画面比例
}
