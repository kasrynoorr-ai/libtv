import { NextRequest, NextResponse } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';
import { ensureWebSocketServer, broadcastProgress, broadcastComplete, broadcastError } from '@/lib/websocket/server';

/**
 * POST /api/generate
 *
 * Unified generation proxy — routes to the correct AI model endpoint.
 *
 * Supports:
 *   - Ollama local models (via localhost:11434)
 *   - OpenAI-compatible APIs (OpenAI, Qwen, DeepSeek, Moonshot/Kimi, custom)
 *   - Google Gemini API
 *   - Legacy/mock fallback for image/video/audio types
 *
 * Request body:
 *   { prompt, modelId, params, provider?, apiKey?, baseUrl?, ollamaModel? }
 *
 * The client (lib/generation.ts) reads provider config from localStorage
 * and sends it along so this route can make the actual API call.
 */

const OLLAMA_BASE = 'http://localhost:11434';

// ─── Main POST handler ────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    // Ensure WebSocket server is running for real-time progress
    ensureWebSocketServer();

    const body = await req.json();
    const { prompt, modelId, params, provider, apiKey, baseUrl, ollamaModel } = body;

    if (!prompt) {
      return apiError('prompt is required', 400);
    }

    // ── 1. Ollama local models ───────────────────────────────────────
    if (provider === 'ollama' || modelId?.startsWith('ollama-')) {
      return handleOllama(prompt, ollamaModel || modelId?.replace('ollama-', '') || 'qwen2.5-coder', params);
    }

    // ── 2. OpenAI-compatible APIs (OpenAI, Qwen, DeepSeek, Moonshot, Custom) ──
    if (provider && apiKey && baseUrl) {
      return handleOpenAICompatible(baseUrl, modelId, apiKey, prompt, params, provider);
    }

    // ── 3. Google Gemini ─────────────────────────────────────────────
    if (provider === 'google' && apiKey) {
      return handleGemini(modelId, apiKey, prompt, params);
    }

    // ── 4. Fallback: route to type-specific endpoints (image/video/audio mock) ──
    // When modelId is known but no provider config, try legacy routing
    if (modelId) {
      const type = MODEL_TYPES[modelId];
      if (type) {
        const result = await generateMock(type, modelId, prompt, params);
        return NextResponse.json({ success: true, data: { ...result, modelId } });
      }
    }

    // ── 5. No model — infer from prompt ──────────────────────────────
    const inferredType = inferTypeFromPrompt(prompt);
    const result = await generateMock(inferredType, modelId || 'auto', prompt, params);
    return NextResponse.json({ success: true, data: { ...result, modelId: modelId || 'auto' } });
  } catch (error: unknown) {
    return handleApiError(error, 'Generation failed');
  }
}

// ─── Ollama Handler ──────────────────────────────────────────────────

/**
 * Call Ollama's /api/chat endpoint with a messages array.
 * Supports: system prompt, temperature, maxTokens, streaming.
 * Returns a unified response compatible with the rest of the app.
 */
async function handleOllama(prompt: string, model: string, params?: any) {
  try {
    // Use the model name as-is. Ollama resolves the correct tag automatically.
    // e.g. "qwen2.5-coder" finds "qwen2.5-coder:7b" if that's what's installed.
    // Do NOT append ":latest" — that breaks models installed with a specific tag.
    const cleanModel = model;

    const controller = new AbortController();
    // 2 min timeout for local models (can be slow on CPU)
    const timeout = setTimeout(() => controller.abort(), (params?.timeout || 120) * 1000);

    // Check if Ollama is reachable first
    const healthCheck = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    if (!healthCheck?.ok) {
      throw new Error(
        '无法连接到 Ollama 服务。请确保: (1) Ollama 已安装并运行 (ollama serve) (2) Ollama 在默认端口 11434',
      );
    }

    // Build chat messages — use Ollama's /api/chat for chat-tuned models
    // which handles system messages and conversation format properly
    const messages: { role: string; content: string }[] = [];

    // Add system prompt for video script generation tasks
    const sysPrompt = params?.type === 'script' || params?.type === 'text'
      ? '你是一个专业的视频创作助手。请根据用户的需求生成高质量的创意内容。用中文回答。'
      : '你是一个有用的 AI 助手。请用中文回答。';
    messages.push({ role: 'system', content: sysPrompt });

    // User prompt
    messages.push({ role: 'user', content: prompt });

    const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: cleanModel,
        messages,
        stream: false,
        options: {
          temperature: params?.temperature ?? 0.7,
          num_predict: params?.maxTokens ?? 4096,
        },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      // Detect common Ollama errors
      if (res.status === 404) {
        throw new Error(`模型 "${model}" 未找到。请先在 Ollama 中拉取: ollama pull ${model}`);
      }
      throw new Error(`Ollama 错误 (${res.status}): ${errorText}`);
    }

    const data = await res.json();

    // /api/chat returns { message: { role, content }, done, ... }
    const content = data.message?.content || data.response || '';

    return NextResponse.json({
      success: true,
      data: {
        content,
        modelId: `ollama-${model.split(':')[0]}`,
        type: 'text',
        jobId: `ollama-${Date.now()}`,
        status: 'completed',
        duration: Math.floor((data.total_duration || 0) / 1_000_000_000), // ns → s
        tokensPerSecond: data.tokens_per_second || 0,
        evalCount: data.eval_count || 0,
      },
    });
  } catch (error: any) {
    // Connection refused (Ollama not running)
    if (error?.cause?.code === 'ECONNREFUSED' || error?.message?.includes('fetch failed')) {
      return apiError(
        'Ollama 连接被拒绝。请确保 Ollama 服务已启动 (在终端执行 ollama serve)',
        503,
      );
    }
    // Timeout (model too slow or not loaded)
    if (error?.name === 'TimeoutError' || error?.message?.includes('aborted')) {
      return apiError(
        `Ollama 请求超时。模型 "${model}" 可能尚未加载到内存，请稍后再试或使用更小的模型`,
        504,
      );
    }
    return apiError(`Ollama 调用失败: ${error.message}`, 500);
  }
}

// ─── Provider-specific model name maps ──────────────────────────────
// Internal model IDs → actual API model names per provider

const PROVIDER_MODEL_MAP: Record<string, Record<string, string>> = {
  deepseek: {
    'deepseek-v4': 'deepseek-chat',
    'deepseek-r1': 'deepseek-reasoner',
    'deepseek-coder-v2': 'deepseek-coder',
  },
  qwen: {
    'qwen-max': 'qwen-max',
    'qwen-plus': 'qwen-plus',
    'qwen-turbo': 'qwen-turbo',
    'qwen2.5-72b': 'qwen2.5-72b-instruct',
  },
  moonshot: {
    'kimi-k2': 'kimi-k2',
    'kimi-k1.5-thinking': 'kimi-k1.5-thinking',
    'kimi-flash': 'kimi-flash',
  },
};

function resolveModelName(provider: string | undefined, modelId: string | undefined): string {
  if (!modelId) return 'gpt-4o';
  if (provider && PROVIDER_MODEL_MAP[provider]) {
    return PROVIDER_MODEL_MAP[provider][modelId] || modelId;
  }
  return modelId;
}

// ─── OpenAI-Compatible Handler ────────────────────────────────────────

async function handleOpenAICompatible(
  baseUrl: string,
  modelId: string | undefined,
  apiKey: string,
  prompt: string,
  params?: any,
  provider?: string,
) {
  // Clean up baseUrl — ensure it ends without trailing slash
  const cleanBase = baseUrl.replace(/\/+$/, '');

  // Use the mapped model name for the actual API call
  const apiModel = resolveModelName(provider, modelId);

  // Build the chat completion request
  const messages: any[] = [];

  // Add system prompt for script/text generation tasks
  if (params?.type === 'script' || params?.type === 'text') {
    messages.push({
      role: 'system',
      content: '你是一个专业的视频脚本创作助手。请根据用户的需求生成高质量的创意内容。用中文回答。',
    });
  }

  messages.push({ role: 'user', content: prompt });

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), (params?.timeout || 60) * 1000);

    const res = await fetch(`${cleanBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: apiModel,
        messages,
        temperature: params?.temperature ?? 0.7,
        max_tokens: params?.maxTokens ?? 4096,
        stream: false,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      throw new Error(`API error (${res.status}): ${errorText}`);
    }

    const data = await res.json();

    const content = data.choices?.[0]?.message?.content || '';
    const usage = data.usage || {};

    return NextResponse.json({
      success: true,
      data: {
        content,
        modelId,
        type: params?.type || 'text',
        jobId: `api-${Date.now()}`,
        status: 'completed',
        duration: 0,
        usage: {
          promptTokens: usage.prompt_tokens,
          completionTokens: usage.completion_tokens,
          totalTokens: usage.total_tokens,
        },
      },
    });
  } catch (error: any) {
    return apiError(`API 调用失败: ${error.message}`, 500);
  }
}

// ─── Google Gemini Handler ───────────────────────────────────────────

async function handleGemini(
  modelId: string | undefined,
  apiKey: string,
  prompt: string,
  params?: any,
) {
  // Gemini uses a different API format
  // URL: https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}
  const apiModel = modelId || 'gemini-2.0-flash';
  const geminiModelName = {
    'gemini-2.0-flash': 'gemini-2.0-flash',
    'gemini-2.0-pro': 'gemini-2.0-pro',
    'gemini-1.5-pro': 'gemini-1.5-pro',
  }[apiModel] || 'gemini-2.0-flash';

  // Gemini base URL from provider config or default
  const cleanBase = 'https://generativelanguage.googleapis.com/v1beta';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    const res = await fetch(
      `${cleanBase}/models/${geminiModelName}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: params?.temperature ?? 0.8,
            maxOutputTokens: params?.maxTokens ?? 4096,
          },
        }),
        signal: controller.signal,
      },
    );
    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text().catch(() => '');
      throw new Error(`Gemini error (${res.status}): ${errorText}`);
    }

    const data = await res.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    return NextResponse.json({
      success: true,
      data: {
        content,
        modelId: apiModel,
        type: 'text',
        jobId: `gemini-${Date.now()}`,
        status: 'completed',
        duration: 0,
      },
    });
  } catch (error: any) {
    return apiError(`Gemini 调用失败: ${error.message}`, 500);
  }
}

// ─── Mock Generator (Fallback) ───────────────────────────────────────

async function generateMock(type: string, modelId: string, prompt: string, params?: any) {
  // Simulate processing delay
  await new Promise((r) => setTimeout(r, 500 + Math.random() * 1000));

  const mockResults: Record<string, any> = {
    text: {
      content: `# 生成内容\n\n${prompt}\n\n— 由 LibTV AI (${modelId}) 生成`,
      type: 'text',
      status: 'completed',
      jobId: `mock-${Date.now()}`,
    },
    image: {
      type: 'image',
      url: null,
      status: 'completed',
      jobId: `mock-${Date.now()}`,
      resolution: params?.resolution || '2K',
    },
    video: {
      type: 'video',
      url: null,
      status: 'completed',
      jobId: `mock-${Date.now()}`,
      duration: params?.duration || 5,
    },
    audio: {
      type: 'audio',
      url: null,
      status: 'completed',
      jobId: `mock-${Date.now()}`,
    },
    script: {
      content: generateScriptContent(prompt),
      type: 'text',
      status: 'completed',
      jobId: `mock-${Date.now()}`,
    },
  };

  const result = mockResults[type] || mockResults.text;
  return { ...result, modelId };
}

function generateScriptContent(prompt: string): string {
  return `## 《${prompt.slice(0, 20)}》分镜脚本

### 场景 1：开场
**时长**: 15秒
**画面**: 城市夜景，广角镜头缓慢推进
**对白**: 无
**音效**: 环境音 + 低音背景音乐
**运镜**: 无人机航拍，从远到近

### 场景 2：主角登场
**时长**: 20秒
**画面**: 主角背影，站在天台边缘
**对白**: "这是一个关于选择的故事..."
**音效**: 风声，渐强的弦乐
**运镜**: 环绕镜头

### 场景 3：回忆
**时长**: 30秒
**画面**: 闪回，暖色调，慢动作
**对白**: 独白
**音效**: 回忆音效（混响）
**运镜**: 手持跟拍

### 场景 4：转折
**时长**: 25秒
**画面**: 快速剪辑，冷暖色调交替
**对白**: 对话
**音效**: 紧张的打击乐
**运镜**: 快速推拉

### 场景 5：结尾
**时长**: 20秒
**画面**: 日出，主角微笑
**对白**: "明天又是新的一天"
**音效**: 温暖钢琴声
**运镜**: 缓慢拉远`;

  // Note: This is a fallback mock. Real script generation
  // will come from Ollama or external AI APIs.
}

// ─── Model Routing Table ─────────────────────────────────────────────

const MODEL_TYPES: Record<string, string> = {
  'gvlm-3.1': 'text',
  'lib-nano-pro': 'image',
  'lib-nano': 'image',
  'seedance-2.0': 'video',
  'kling-3.0': 'video',
  'lib-tts-1': 'audio',
  'fish-speech-1.5': 'audio',
  'jimeng-2.0': 'image',
  'jimeng-video-1.0': 'video',
};

function inferTypeFromPrompt(prompt: string): string {
  const promptLower = prompt.toLowerCase();
  if (/\b(draw|generate|create|picture|image|photo|illustration|render|2k|4k|16:9|portrait|landscape|画面|图片|图像)\b/.test(promptLower)) {
    return 'image';
  }
  if (/\b(video|animation|movie|clip|footage|motion|cinematic|slow-motion|time-lapse|视频|动画|影片)\b/.test(promptLower)) {
    return 'video';
  }
  if (/\b(speak|say|voice|audio|narration|tts|pronounce|read aloud|音频|配音|朗读|语音)\b/.test(promptLower)) {
    return 'audio';
  }
  if (/\b(script|screenplay|story|剧本|脚本|分镜)\b/.test(promptLower)) {
    return 'script';
  }
  return 'text';
}
