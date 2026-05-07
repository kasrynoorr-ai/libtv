/**
 * AI SDK - Unified interface for AI model providers.
 *
 * Supports mock, Kling, Seedream, Midjourney, Wan, and other providers.
 * All actual API calls go through Next.js API routes (server-side) to
 * protect API keys. The client-side SDK only communicates with our own API.
 */

export type ImageGenProvider = 'mock' | 'seedream' | 'midjourney' | 'kling';
export type VideoGenProvider = 'mock' | 'kling-3' | 'wan-2.6' | 'seedance';

export interface ImageGenParams {
  prompt: string;
  model: ImageGenProvider;
  size?: { width: number; height: number };
  ratio?: string;
  negativePrompt?: string;
  seed?: number;
}

export interface VideoGenParams {
  prompt: string;
  model: VideoGenProvider;
  firstFrameUrl?: string;
  duration?: number;
  size?: { width: number; height: number };
}

export interface GenerationResult {
  url: string;
  provider: string;
  duration: number;
  jobId?: string;
}

export interface GenerationProgress {
  stage: string;
  progress: number; // 0-100
  eta?: number;
}

/**
 * Client-side AI generation API.
 * All calls are proxied through Next.js API routes.
 */
export class AIClient {
  private apiBase: string;

  constructor(apiBase = '/api') {
    this.apiBase = apiBase;
  }

  async generateImage(
    params: ImageGenParams,
    onProgress?: (progress: GenerationProgress) => void
  ): Promise<GenerationResult> {
    const response = await fetch(`${this.apiBase}/generate/image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Image generation failed');
    }

    const result = await response.json();
    return result.data;
  }

  async generateVideo(
    params: VideoGenParams,
    onProgress?: (progress: GenerationProgress) => void
  ): Promise<GenerationResult> {
    const response = await fetch(`${this.apiBase}/generate/video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Video generation failed');
    }

    const result = await response.json();
    return result.data;
  }

  async getJobStatus(jobId: string): Promise<{
    status: 'queued' | 'processing' | 'completed' | 'failed';
    progress: number;
    result?: GenerationResult;
    error?: string;
  }> {
    const response = await fetch(`${this.apiBase}/generate/status?jobId=${jobId}`);
    if (!response.ok) throw new Error('Failed to get job status');
    const result = await response.json();
    return result.data;
  }

  async cancelJob(jobId: string): Promise<boolean> {
    const response = await fetch(`${this.apiBase}/generate/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    });
    return response.ok;
  }
}

export const aiClient = new AIClient();
