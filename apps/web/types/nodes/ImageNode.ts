/**
 * ImageNode type definitions — supports upscale, outpaint, and display controls.
 */

export interface ImageNodeData {
  url: string;
  originalSize: { width: number; height: number };
  currentSize: { width: number; height: number };
  edits: ImageEdit[];
  display: {
    zoom: number;
    pan: { x: number; y: number };
    fit: 'contain' | 'cover' | 'fill';
  };
}

export interface ImageEdit {
  type: 'upscale' | 'outpaint';
  scale?: 2 | 4 | 8 | 16;
  targetRatio?: string;
  targetSize?: { width: number; height: number };
  status: 'idle' | 'queued' | 'processing' | 'completed' | 'error';
  jobId?: string;
  resultUrl?: string;
  progress?: number;
  prompt?: string;
  error?: string;
}
