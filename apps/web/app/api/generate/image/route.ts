import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';
import { ensureWebSocketServer, broadcastComplete, broadcastError } from '@/lib/websocket/server';

/**
 * POST /api/generate/image
 * Proxy endpoint for image generation.
 * Routes to real AI provider when provider config is provided;
 * falls back to mock for development.
 *
 * Request body:
 *   { prompt, model, provider?, apiKey?, baseUrl?, upscale?, scale?, imageUrl?, ... }
 */

// Provider-specific endpoint mapping
const PROVIDER_ENDPOINTS: Record<string, string> = {
  kling: 'https://api.klingai.com/v1/images/generations',
  seedream: 'https://api.seedream.com/v1/images/generations',
  'lib-nano-pro': '/v1/images/generations',
  'lib-nano': '/v1/images/generations',
  jimag: 'https://api.jimeng.com/v1/images/generations',
  openai: '/v1/images/generations',
};

async function forwardToProvider(
  baseUrl: string,
  apiKey: string,
  model: string,
  prompt: string,
  params: Record<string, any>
): Promise<{ url: string; provider: string; revisedPrompt?: string }> {
  // Clean baseUrl — strip trailing slash
  const cleanBase = baseUrl.replace(/\/+$/, '');

  // Build OpenAI-compatible request body
  const body: Record<string, any> = {
    model: model || 'dall-e-3',
    prompt,
    n: params.batchCount || 1,
    size: params.size || '1024x1024',
    response_format: 'url',
  };

  if (params.negativePrompt) body.negative_prompt = params.negativePrompt;
  if (params.seed !== undefined) body.seed = params.seed;
  if (params.imageUrl) body.image = params.imageUrl; // img2img

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), (params.timeout || 120) * 1000);

  try {
    const res = await fetch(`${cleanBase}/images/generations`, {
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
      throw new Error(`Image API error (${res.status}): ${errorText}`);
    }

    const data = await res.json();

    // OpenAI-compatible response: { data: [{ url, revised_prompt? }] }
    const imageUrl = data.data?.[0]?.url || data.data?.[0]?.b64_json || '';
    const revisedPrompt = data.data?.[0]?.revised_prompt;

    return {
      url: imageUrl,
      provider: model || 'unknown',
      revisedPrompt,
    };
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') {
      throw new Error('Image generation request timed out');
    }
    throw error;
  }
}

// Mock fallback for development
async function mockImage(prompt: string, model: string): Promise<{ url: string; provider: string }> {
  // Simulate network delay
  await new Promise((r) => setTimeout(r, 500 + Math.random() * 1000));

  return {
    url: `https://images.unsplash.com/photo-${Math.floor(Math.random() * 1000000000)}?w=800&h=800&fit=crop`,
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

    // Extract nodeId and sessionId from request for WebSocket broadcasting
    const nodeId = params.nodeId || '';
    const sessionId = params.sessionId || req.headers.get('x-session-id') || '';

    let result: { url: string; provider: string; revisedPrompt?: string };

    // Route to real provider if credentials are present
    if (provider && apiKey && baseUrl) {
      result = await forwardToProvider(baseUrl, apiKey, model || provider, prompt, params);
    } else {
      // Fallback to mock
      result = await mockImage(prompt, model || 'mock');
    }

    // Broadcast completion via WebSocket
    if (sessionId && nodeId) {
      broadcastComplete(sessionId, nodeId, {
        url: result.url,
        provider: result.provider,
        type: 'image',
      });
    }

    return apiSuccess({
      url: result.url,
      provider: result.provider,
      revisedPrompt: result.revisedPrompt,
      duration: 0,
      jobId: `img-${Date.now()}`,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Image generation failed');
  }
}
