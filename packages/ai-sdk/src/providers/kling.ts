/**
 * Kling (可灵) API provider implementation.
 *
 * Supports:
 *   - Image generation: POST {baseUrl}/v1/images/generations
 *   - Video generation: POST {baseUrl}/v1/videos/generations
 *
 * Authentication: Bearer token via apiKey.
 * All parameters are passed at runtime (not from env vars).
 */

import type {
  ImageGenParams,
  VideoGenParams,
  GenerationResult,
  GenerationProgress,
} from '../index';

const KLING_BASE = 'https://api.klingai.com';

/**
 * Generate image using Kling AI.
 * Accepts apiKey at runtime (not from env var).
 */
export async function klingGenerateImage(
  params: ImageGenParams & { apiKey: string; baseUrl?: string },
  onProgress?: (progress: GenerationProgress) => void
): Promise<GenerationResult> {
  const { apiKey, baseUrl, prompt, model, size, ratio, negativePrompt, seed } = params;

  if (!apiKey) {
    throw new Error('Kling API key is required. Configure it in Provider Settings.');
  }

  const cleanBase = (baseUrl || KLING_BASE).replace(/\/+$/, '');
  onProgress?.({ stage: 'preparing', progress: 5 });

  const body: Record<string, any> = {
    prompt,
    model: model || 'kling-3',
    n: 1,
  };

  if (size) {
    body.width = size.width;
    body.height = size.height;
  }
  if (ratio) body.aspect_ratio = ratio;
  if (negativePrompt) body.negative_prompt = negativePrompt;
  if (seed !== undefined) body.seed = seed;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  try {
    onProgress?.({ stage: 'sending', progress: 10 });

    const res = await fetch(`${cleanBase}/v1/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      if (res.status === 401) throw new Error('Kling API authentication failed. Check your API key.');
      if (res.status === 429) throw new Error('Kling API rate limit exceeded. Please wait and retry.');
      throw new Error(`Kling API error (${res.status}): ${errorText}`);
    }

    onProgress?.({ stage: 'generating', progress: 30 });

    const data = await res.json();

    // Kling response: { data: [{ url, revised_prompt? }] }
    const imageUrl = data.data?.[0]?.url || data.data?.[0]?.b64_json || '';

    onProgress?.({ stage: 'complete', progress: 100 });

    return {
      url: imageUrl,
      provider: 'kling',
      duration: 0,
      jobId: `kling-img-${Date.now()}`,
    };
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') {
      throw new Error('Kling image generation timed out after 120s');
    }
    throw error;
  }
}

/**
 * Generate video using Kling AI.
 * Accepts apiKey at runtime (not from env var).
 */
export async function klingGenerateVideo(
  params: VideoGenParams & { apiKey: string; baseUrl?: string },
  onProgress?: (progress: GenerationProgress) => void
): Promise<GenerationResult> {
  const { apiKey, baseUrl, prompt, model, firstFrameUrl, duration, size } = params;

  if (!apiKey) {
    throw new Error('Kling API key is required. Configure it in Provider Settings.');
  }

  const cleanBase = (baseUrl || KLING_BASE).replace(/\/+$/, '');
  onProgress?.({ stage: 'preparing', progress: 5 });

  const body: Record<string, any> = {
    prompt,
    model: model || 'kling-3',
  };

  if (firstFrameUrl) body.image_url = firstFrameUrl;
  if (duration) body.duration = duration;
  if (size) {
    body.width = size.width;
    body.height = size.height;
  }

  const controller = new AbortController();
  // Video generation is slower — 5 min timeout
  const timeout = setTimeout(() => controller.abort(), 300000);

  try {
    onProgress?.({ stage: 'sending', progress: 10 });

    const res = await fetch(`${cleanBase}/v1/videos/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      if (res.status === 401) throw new Error('Kling API authentication failed. Check your API key.');
      if (res.status === 429) throw new Error('Kling API rate limit exceeded.');
      throw new Error(`Kling API error (${res.status}): ${errorText}`);
    }

    onProgress?.({ stage: 'generating', progress: 30 });

    const data = await res.json();

    // Kling may return async job or direct URL
    const videoUrl = data.data?.[0]?.url || data.data?.[0]?.video_url || '';
    const jobId = data.id || data.job_id || `kling-vid-${Date.now()}`;

    onProgress?.({ stage: 'complete', progress: 100 });

    return {
      url: videoUrl,
      provider: 'kling',
      duration: duration || 5,
      jobId,
    };
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') {
      throw new Error('Kling video generation timed out after 5 minutes');
    }
    throw error;
  }
}
