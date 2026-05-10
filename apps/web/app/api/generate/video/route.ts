import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';
import { ensureWebSocketServer, broadcastProgress, broadcastComplete, broadcastError } from '@/lib/websocket/server';

/**
 * POST /api/generate/video
 * Proxy endpoint for video generation.
 * Routes to real AI provider when provider config is provided;
 * falls back to mock for development.
 *
 * Request body:
 *   { prompt, model, provider?, apiKey?, baseUrl?, duration?, firstFrameUrl?, ... }
 */

async function forwardToProvider(
  baseUrl: string,
  apiKey: string,
  model: string,
  prompt: string,
  params: Record<string, any>
): Promise<{ url: string; provider: string; jobId?: string }> {
  const cleanBase = baseUrl.replace(/\/+$/, '');

  const body: Record<string, any> = {
    model: model || 'default',
    prompt,
    duration: params.duration || 5,
  };

  if (params.firstFrameUrl) body.image_url = params.firstFrameUrl;
  if (params.size) body.size = params.size;
  if (params.negativePrompt) body.negative_prompt = params.negativePrompt;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), (params.timeout || 300) * 1000);

  try {
    // Most video providers use /v1/video/generations or /v1/videos/generate
    const endpoint = `${cleanBase}/v1/video/generations`;

    const res = await fetch(endpoint, {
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
      throw new Error(`Video API error (${res.status}): ${errorText}`);
    }

    const data = await res.json();

    // OpenAI-compatible: { data: [{ url, revised_prompt? }] }
    // Some providers return async job: { id, status, ... }
    const videoUrl = data.data?.[0]?.url || data.data?.[0]?.video_url || '';
    const asyncJobId = data.id || data.job_id || data.data?.[0]?.id;

    return {
      url: videoUrl,
      provider: model || 'unknown',
      jobId: asyncJobId,
    };
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') {
      throw new Error('Video generation request timed out');
    }
    throw error;
  }
}

// Mock fallback for development
async function mockVideo(prompt: string, model: string): Promise<{ url: string; provider: string }> {
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 1500));

  const sampleVideos = [
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  ];

  return {
    url: sampleVideos[Math.floor(Math.random() * sampleVideos.length)],
    provider: model || 'mock',
  };
}

export async function POST(req: NextRequest) {
  try {
    // Ensure WebSocket server is running for real-time progress
    ensureWebSocketServer();

    const body = await req.json();
    const { prompt, model, provider, apiKey, baseUrl, ...params } = body;

    if (!prompt) {
      return apiError('提示词不能为空', 400);
    }

    // Extract nodeId and sessionId for WebSocket broadcasting
    const nodeId = params.nodeId || '';
    const sessionId = params.sessionId || req.headers.get('x-session-id') || '';

    let result: { url: string; provider: string; jobId?: string };

    // Route to real provider if credentials are present
    if (provider && apiKey && baseUrl) {
      result = await forwardToProvider(baseUrl, apiKey, model || provider, prompt, params);
    } else {
      // Fallback to mock
      result = await mockVideo(prompt, model || 'mock');
    }

    // Broadcast completion via WebSocket
    if (sessionId && nodeId) {
      broadcastComplete(sessionId, nodeId, {
        url: result.url,
        provider: result.provider,
        type: 'video',
      });
    }

    return apiSuccess({
      url: result.url,
      provider: result.provider,
      duration: params.duration || 5,
      jobId: result.jobId || `vid-${Date.now()}`,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Video generation failed');
  }
}
