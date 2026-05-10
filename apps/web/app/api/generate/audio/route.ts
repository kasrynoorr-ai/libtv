import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * POST /api/generate/audio
 * Proxy endpoint for audio / TTS generation.
 * Routes to real AI provider when provider config is provided;
 * falls back to mock for development.
 *
 * Request body:
 *   { prompt, model, provider?, apiKey?, baseUrl?, voice?, speed?, ... }
 */

async function forwardToProvider(
  baseUrl: string,
  apiKey: string,
  model: string,
  prompt: string,
  params: Record<string, any>
): Promise<{ url: string; provider: string; duration: number }> {
  const cleanBase = baseUrl.replace(/\/+$/, '');

  const voice = params.voice || 'alloy';
  const speed = params.speed || 1.0;

  // Build request body — OpenAI TTS compatible format
  const body: Record<string, any> = {
    model: model || 'tts-1',
    input: prompt,
    voice,
    speed,
    response_format: 'mp3',
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), (params.timeout || 120) * 1000);

  try {
    // Try OpenAI-compatible TTS endpoint first, fall back to /v1/tts
    const endpoints = ['/v1/audio/speech', '/v1/tts', '/tts'];
    let res: Response | null = null;
    let usedEndpoint = '';

    for (const ep of endpoints) {
      try {
        const testRes = await fetch(`${cleanBase}${ep}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        if (testRes.ok || testRes.status !== 404) {
          res = testRes;
          usedEndpoint = ep;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!res) {
      // Final attempt with the primary endpoint
      res = await fetch(`${cleanBase}/v1/audio/speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    }

    clearTimeout(timeout);

    if (!res || !res.ok) {
      const errorText = res ? await res.text().catch(() => '') : 'No response';
      throw new Error(`Audio API error (${res?.status || 'unknown'}): ${errorText}`);
    }

    // TTS endpoints typically return the audio binary directly.
    // We need to either return a data URL or store the audio.
    // For now, return a blob URL marker — the client will handle playback.
    const audioBuffer = await res.arrayBuffer();
    const base64Audio = Buffer.from(audioBuffer).toString('base64');
    const dataUrl = `data:audio/mp3;base64,${base64Audio}`;

    // Estimate duration based on prompt length and speed
    const estimatedDuration = Math.max(2, Math.ceil(prompt.length / 5 / speed));

    return {
      url: dataUrl,
      provider: model || 'unknown',
      duration: estimatedDuration,
    };
  } catch (error: any) {
    clearTimeout(timeout);
    if (error?.name === 'AbortError') {
      throw new Error('Audio generation request timed out');
    }
    throw error;
  }
}

// Mock fallback for development
async function mockAudio(prompt: string, model: string): Promise<{ url: null; provider: string; duration: number }> {
  await new Promise((r) => setTimeout(r, 300 + Math.random() * 500));

  return {
    url: null,
    provider: model || 'mock',
    duration: Math.max(3, Math.floor(prompt.length / 5)),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, model, provider, apiKey, baseUrl, ...params } = body;

    if (!prompt) {
      return apiError('文本内容不能为空', 400);
    }

    let result: { url: string | null; provider: string; duration: number };

    // Route to real provider if credentials are present
    if (provider && apiKey && baseUrl) {
      result = await forwardToProvider(baseUrl, apiKey, model || provider, prompt, params);
    } else {
      // Fallback to mock
      result = await mockAudio(prompt, model || 'mock');
    }

    return apiSuccess({
      url: result.url,
      provider: result.provider,
      voice: params.voice || 'alloy',
      duration: result.duration,
      format: 'mp3',
      jobId: `audio-${Date.now()}`,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Audio generation failed');
  }
}
