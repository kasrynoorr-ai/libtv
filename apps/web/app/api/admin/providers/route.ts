import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * Provider & Model Management API
 *
 * GET  /api/admin/providers — list all providers with their models
 * POST /api/admin/providers — create/update a provider config / toggle model
 * DELETE /api/admin/providers?id=xxx — remove a provider
 * PATCH /api/admin/providers — test a provider connection
 */

interface ProviderConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  status: 'active' | 'inactive' | 'error';
  models: string[];
  modelDetails: Record<string, {
    name: string;
    type: string;
    capabilities: string[];
    parameters: any[];
    enabled: boolean;
  }>;
  createdAt: string;
  timeout: number;
  maxRetries: number;
}

// ─── Shared parameter helpers ──────────────────────────────────────────

const textParams = (defaultTemp = 0.7, defaultTokens = 4096, maxTokens = 16384) => [
  { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: defaultTemp },
  { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: maxTokens, step: 512, default: defaultTokens },
];

const imageParams = (resolutions = ['1K', '2K', '4K'], ratios = ['16:9', '9:16', '1:1', '3:2']) => [
  { key: 'resolution', label: '分辨率', type: 'select', options: resolutions, default: resolutions[0] },
  { key: 'aspectRatio', label: '比例', type: 'select', options: ratios, default: ratios[0] },
];

// ─── Default Providers ─────────────────────────────────────────────────

const DEFAULT_PROVIDERS: ProviderConfig[] = [
  // ── 1. LibLib AI ─────────────────────────────────────────────────────
  {
    id: 'liblib',
    name: 'LibLib AI',
    baseUrl: 'https://api.liblib.ai/v1',
    apiKey: 'sk-'.padEnd(52, '*'),
    status: 'active',
    models: ['gvlm-3.1', 'lib-nano-pro', 'lib-nano', 'seedance-2.0', 'lib-tts-1'],
    modelDetails: {
      'gvlm-3.1': {
        name: 'GVLM 3.1', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
        parameters: textParams(0.8, 4096, 8192), enabled: true,
      },
      'lib-nano-pro': {
        name: 'Lib Nano Pro', type: 'image',
        capabilities: ['text-to-image', 'image-to-image', 'upscale', 'outpaint'],
        parameters: imageParams(), enabled: true,
      },
      'lib-nano': {
        name: 'Lib Nano', type: 'image',
        capabilities: ['text-to-image'],
        parameters: imageParams(['1K', '2K'], ['16:9', '9:16', '1:1']), enabled: true,
      },
      'seedance-2.0': {
        name: 'Seedance 2.0 VIP', type: 'video',
        capabilities: ['text-to-video', 'image-to-video'],
        parameters: [
          { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P', '4K'], default: '720P' },
          { key: 'duration', label: '时长(秒)', type: 'select', options: ['5', '10', '15', '30'], default: '5' },
          { key: 'fps', label: '帧率', type: 'select', options: ['24', '30', '60'], default: '24' },
        ], enabled: true,
      },
      'lib-tts-1': {
        name: 'Lib TTS', type: 'audio',
        capabilities: ['text-to-speech', 'voice-clone', 'emotion'],
        parameters: [
          { key: 'voice', label: '音色', type: 'select', options: ['温柔女声', '磁性男声', '童声', '情感旁白'], default: '温柔女声' },
          { key: 'speed', label: '语速', type: 'slider', min: 0.5, max: 2, step: 0.1, default: 1.0 },
        ], enabled: true,
      },
    },
    createdAt: '2025-12-01T00:00:00Z', timeout: 60, maxRetries: 3,
  },

  // ── 2. 可灵 AI (Kling) ──────────────────────────────────────────────
  {
    id: 'kling',
    name: '可灵 AI (Kling)',
    baseUrl: 'https://api.klingai.com/v1',
    apiKey: 'sk-'.padEnd(48, '*'),
    status: 'active',
    models: ['kling-3.0'],
    modelDetails: {
      'kling-3.0': {
        name: '可灵 3.0', type: 'video',
        capabilities: ['text-to-video', 'image-to-video'],
        parameters: [
          { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P'], default: '720P' },
          { key: 'duration', label: '时长(秒)', type: 'select', options: ['5', '10'], default: '5' },
        ], enabled: true,
      },
    },
    createdAt: '2026-01-15T00:00:00Z', timeout: 120, maxRetries: 3,
  },

  // ── 3. OpenAI ────────────────────────────────────────────────────────
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    status: 'inactive',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'],
    modelDetails: {
      'gpt-4o': {
        name: 'GPT-4o', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'reasoning', 'polish'],
        parameters: textParams(0.8, 4096, 16384), enabled: false,
      },
      'gpt-4o-mini': {
        name: 'GPT-4o Mini', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'polish', 'fast-response'],
        parameters: textParams(0.8, 2048, 8192), enabled: false,
      },
      'gpt-4-turbo': {
        name: 'GPT-4 Turbo', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
        parameters: textParams(0.8, 4096, 16384), enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 2,
  },

  // ── 4. Fish Speech ───────────────────────────────────────────────────
  {
    id: 'fish-speech',
    name: 'Fish Speech',
    baseUrl: 'https://api.fish.audio/v1',
    apiKey: '',
    status: 'inactive',
    models: ['fish-speech-1.5'],
    modelDetails: {
      'fish-speech-1.5': {
        name: 'Fish Speech 1.5', type: 'audio',
        capabilities: ['text-to-speech', 'voice-clone'],
        parameters: [
          { key: 'voice', label: '音色', type: 'select', options: ['默认', '热情', '沉稳', '柔和'], default: '默认' },
          { key: 'speed', label: '语速', type: 'slider', min: 0.5, max: 1.5, step: 0.1, default: 1.0 },
        ], enabled: false,
      },
    },
    createdAt: '', timeout: 30, maxRetries: 2,
  },

  // ── 5. Qwen / 通义千问 (Alibaba) ────────────────────────────────────
  {
    id: 'qwen',
    name: '通义千问 (Qwen / Alibaba)',
    baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
    apiKey: '',
    status: 'inactive',
    models: ['qwen-max', 'qwen-plus', 'qwen-turbo', 'qwen2.5-72b'],
    modelDetails: {
      'qwen-max': {
        name: 'Qwen Max', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish', 'long-context'],
        parameters: textParams(0.7, 8192, 32768), enabled: false,
      },
      'qwen-plus': {
        name: 'Qwen Plus', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'polish'],
        parameters: textParams(0.7, 4096, 16384), enabled: false,
      },
      'qwen-turbo': {
        name: 'Qwen Turbo', type: 'text',
        capabilities: ['script-generation', 'fast-response'],
        parameters: textParams(0.7, 2048, 8192), enabled: false,
      },
      'qwen2.5-72b': {
        name: 'Qwen2.5 72B', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'reasoning', 'polish'],
        parameters: textParams(0.8, 4096, 16384), enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 3,
  },

  // ── 6. DeepSeek (深度求索) ──────────────────────────────────────────
  {
    id: 'deepseek',
    name: 'DeepSeek (深度求索)',
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey: '',
    status: 'inactive',
    models: ['deepseek-v4', 'deepseek-r1', 'deepseek-coder-v2'],
    modelDetails: {
      'deepseek-v4': {
        name: 'DeepSeek V4', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'reasoning', 'long-context'],
        parameters: textParams(0.7, 8192, 32768), enabled: false,
      },
      'deepseek-r1': {
        name: 'DeepSeek R1', type: 'text',
        capabilities: ['script-generation', 'reasoning', 'scene-description', 'polish'],
        parameters: textParams(0.6, 4096, 16384), enabled: false,
      },
      'deepseek-coder-v2': {
        name: 'DeepSeek Coder V2', type: 'text',
        capabilities: ['code-generation', 'script-format', 'polish'],
        parameters: textParams(0.6, 4096, 16384), enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 3,
  },

  // ── 7. Moonshot / Kimi (月之暗面) ──────────────────────────────────
  {
    id: 'moonshot',
    name: '月之暗面 (Moonshot / Kimi)',
    baseUrl: 'https://api.moonshot.cn/v1',
    apiKey: '',
    status: 'inactive',
    models: ['kimi-k2', 'kimi-k1.5-thinking', 'kimi-flash'],
    modelDetails: {
      'kimi-k2': {
        name: 'Kimi K2', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'long-context', 'polish'],
        parameters: textParams(0.8, 8192, 65536), enabled: false,
      },
      'kimi-k1.5-thinking': {
        name: 'Kimi K1.5 Thinking', type: 'text',
        capabilities: ['script-generation', 'reasoning', 'scene-description'],
        parameters: textParams(0.7, 4096, 32768), enabled: false,
      },
      'kimi-flash': {
        name: 'Kimi Flash', type: 'text',
        capabilities: ['script-generation', 'fast-response', 'polish'],
        parameters: textParams(0.8, 2048, 8192), enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 3,
  },

  // ── 8. Google / Gemini ─────────────────────────────────────────────
  {
    id: 'google',
    name: 'Google (Gemini)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: '',
    status: 'inactive',
    models: ['gemini-2.0-flash', 'gemini-2.0-pro', 'gemini-1.5-pro'],
    modelDetails: {
      'gemini-2.0-flash': {
        name: 'Gemini 2.0 Flash', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'fast-response', 'polish'],
        parameters: textParams(0.8, 4096, 16384), enabled: false,
      },
      'gemini-2.0-pro': {
        name: 'Gemini 2.0 Pro', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'reasoning', 'long-context', 'polish'],
        parameters: textParams(0.7, 8192, 32768), enabled: false,
      },
      'gemini-1.5-pro': {
        name: 'Gemini 1.5 Pro', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'long-context'],
        parameters: textParams(0.7, 4096, 16384), enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 3,
  },

  // ── 9. ByteDance / 火山引擎 (即梦·豆包) ───────────────────────────
  {
    id: 'bytedance',
    name: '火山引擎 (ByteDance / 即梦·豆包)',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    apiKey: '',
    status: 'inactive',
    models: ['doubao-pro', 'doubao-lite', 'jimeng-2.0', 'jimeng-video-1.0'],
    modelDetails: {
      'doubao-pro': {
        name: '豆包 Pro', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'polish', 'long-context'],
        parameters: textParams(0.8, 4096, 16384), enabled: false,
      },
      'doubao-lite': {
        name: '豆包 Lite', type: 'text',
        capabilities: ['script-generation', 'fast-response'],
        parameters: textParams(0.8, 2048, 8192), enabled: false,
      },
      'jimeng-2.0': {
        name: '即梦 Jimeng 2.0', type: 'image',
        capabilities: ['text-to-image', 'image-to-image', 'style-transfer'],
        parameters: [
          { key: 'resolution', label: '分辨率', type: 'select', options: ['1K', '2K', '4K'], default: '1K' },
          { key: 'aspectRatio', label: '比例', type: 'select', options: ['16:9', '9:16', '1:1', '4:3'], default: '1:1' },
          { key: 'style', label: '风格', type: 'select', options: ['写实', '动漫', '油画', '水彩', '3D'], default: '写实' },
        ], enabled: false,
      },
      'jimeng-video-1.0': {
        name: '即梦视频 Jimeng Video', type: 'video',
        capabilities: ['text-to-video', 'image-to-video'],
        parameters: [
          { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P'], default: '720P' },
          { key: 'duration', label: '时长(秒)', type: 'select', options: ['5', '10', '15'], default: '5' },
        ], enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 3,
  },

  // ── 10. Big Banana (大香蕉) ──────────────────────────────────────────
  {
    id: 'big-banana',
    name: '大香蕉 AI (Big Banana)',
    baseUrl: 'https://api.bigbanana.ai/v1',
    apiKey: '',
    status: 'inactive',
    models: ['bigbanana-70b', 'bigbanana-13b'],
    modelDetails: {
      'bigbanana-70b': {
        name: 'Big Banana 70B', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
        parameters: textParams(0.8, 4096, 16384), enabled: false,
      },
      'bigbanana-13b': {
        name: 'Big Banana 13B', type: 'text',
        capabilities: ['script-generation', 'fast-response'],
        parameters: textParams(0.8, 2048, 8192), enabled: false,
      },
    },
    createdAt: '', timeout: 60, maxRetries: 2,
  },

  // ── 11. 快乐马 / Haima ──────────────────────────────────────────────
  {
    id: 'haima',
    name: '快乐马 AI (Haima)',
    baseUrl: 'https://api.haima.ai/v1',
    apiKey: '',
    status: 'inactive',
    models: ['haima-13b', 'haima-7b'],
    modelDetails: {
      'haima-13b': {
        name: '快乐马 Haima 13B', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'polish'],
        parameters: textParams(0.8, 4096, 8192), enabled: false,
      },
      'haima-7b': {
        name: '快乐马 Haima 7B', type: 'text',
        capabilities: ['script-generation', 'fast-response'],
        parameters: textParams(0.8, 2048, 4096), enabled: false,
      },
    },
    createdAt: '', timeout: 30, maxRetries: 2,
  },

  // ── 12. Ollama (Local) ──────────────────────────────────────────────
  {
    id: 'ollama',
    name: 'Ollama (本地模型)',
    baseUrl: 'http://localhost:11434',
    apiKey: '',
    status: 'inactive',
    models: ['llama3.1', 'qwen2.5', 'qwen2.5-coder', 'deepseek-coder-v2', 'deepseek-r1-local', 'mistral', 'gemma2', 'gemma4', 'gemma-4-31b', 'gemma-4-31b-jang', 'phi-4'],
    modelDetails: {
      'llama3.1': {
        name: 'Llama 3.1 (Local)', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'polish'],
        parameters: textParams(0.8, 4096, 8192), enabled: false,
      },
      'qwen2.5': {
        name: 'Qwen2.5 (Local)', type: 'text',
        capabilities: ['script-generation', 'scene-description', 'dialogue'],
        parameters: textParams(0.7, 4096, 8192), enabled: false,
      },
      'qwen2.5-coder': {
        name: 'Qwen2.5 Coder (Local)', type: 'text',
        capabilities: ['script-generation', 'code-generation', 'scene-description', 'dialogue'],
        parameters: textParams(0.7, 8192, 16384), enabled: false,
      },
      'deepseek-coder-v2': {
        name: 'DeepSeek Coder V2 (Local)', type: 'text',
        capabilities: ['script-generation', 'code-generation', 'reasoning', 'polish'],
        parameters: textParams(0.6, 8192, 16384), enabled: false,
      },
      'deepseek-r1-local': {
        name: 'DeepSeek R1 (Local)', type: 'text',
        capabilities: ['script-generation', 'reasoning'],
        parameters: textParams(0.6, 4096, 8192), enabled: false,
      },
      'mistral': {
        name: 'Mistral (Local)', type: 'text',
        capabilities: ['script-generation', 'dialogue'],
        parameters: textParams(0.8, 2048, 8192), enabled: false,
      },
      'gemma2': {
        name: 'Gemma 2 (Local)', type: 'text',
        capabilities: ['script-generation', 'polish'],
        parameters: textParams(0.7, 2048, 4096), enabled: false,
      },
      'gemma4': {
        name: 'Gemma 4 (Local)', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'reasoning', 'polish'],
        parameters: textParams(0.7, 8192, 16384), enabled: false,
      },
      'gemma-4-31b': {
        name: 'Gemma 4 31B (Local)', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'reasoning', 'polish', 'long-context'],
        parameters: textParams(0.7, 16384, 32768), enabled: false,
      },
      'gemma-4-31b-jang': {
        name: 'Gemma 4 31B Jang (Local)', type: 'text',
        capabilities: ['script-generation', 'dialogue', 'reasoning', 'polish', 'long-context'],
        parameters: textParams(0.7, 16384, 32768), enabled: false,
      },
      'phi-4': {
        name: 'Phi-4 (Local)', type: 'text',
        capabilities: ['script-generation', 'reasoning'],
        parameters: textParams(0.6, 2048, 4096), enabled: false,
      },
    },
    createdAt: '', timeout: 120, maxRetries: 2,
  },
];

// ─── GET — list all providers ──────────────────────────────────────────

export async function GET() {
  try {
    const safeProviders = DEFAULT_PROVIDERS.map((p) => ({
      ...p,
      apiKey: p.apiKey
        ? p.apiKey.slice(0, 8) + '*'.repeat(Math.max(0, p.apiKey.length - 12)) + p.apiKey.slice(-4)
        : '',
    }));

    const activeCount = safeProviders.filter((p) => p.status === 'active').length;
    const totalModels = safeProviders.reduce((s, p) => s + Object.keys(p.modelDetails).length, 0);
    const enabledModels = safeProviders.reduce(
      (s, p) => s + Object.values(p.modelDetails).filter((m) => m.enabled).length, 0,
    );

    return apiSuccess({
      providers: safeProviders,
      total: safeProviders.length,
      stats: { active: activeCount, totalModels, enabledModels },
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch providers');
  }
}

// ─── POST — update / toggle-model ──────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, provider, providerId, modelId, enabled } = body;

    switch (action) {
      case 'update': {
        const idx = DEFAULT_PROVIDERS.findIndex((p) => p.id === provider.id);
        if (idx >= 0) {
          DEFAULT_PROVIDERS[idx] = { ...DEFAULT_PROVIDERS[idx], ...provider };
        } else {
          DEFAULT_PROVIDERS.push({ ...provider, createdAt: new Date().toISOString() });
        }
        return apiSuccess({ id: provider.id });
      }
      case 'toggle-model': {
        const prov = DEFAULT_PROVIDERS.find((p) => p.id === providerId);
        if (!prov) {
          return apiError('Provider not found', 404);
        }
        if (prov.modelDetails[modelId]) {
          prov.modelDetails[modelId].enabled = enabled;
        }
        return apiSuccess({ providerId, modelId, enabled });
      }
      default:
        return apiError(`Unknown action: ${action}`, 400);
    }
  } catch (error: any) {
    return handleApiError(error, 'Failed to update provider');
  }
}

// ─── DELETE ─────────────────────────────────────────────────────────────

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return apiError('Provider ID required', 400);
    }
    const idx = DEFAULT_PROVIDERS.findIndex((p) => p.id === id);
    if (idx === -1) {
      return apiError('Provider not found', 404);
    }
    DEFAULT_PROVIDERS.splice(idx, 1);
    return apiSuccess({ id });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to delete provider');
  }
}

// ─── PATCH — test connection / ollama pull ─────────────────────────────

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { providerId, action: patchAction, modelName } = body;

    if (patchAction === 'test') {
      const provider = DEFAULT_PROVIDERS.find((p) => p.id === providerId);
      if (!provider) {
        return apiError('Provider not found', 404);
      }

      // Ollama gets special handling — try actual local connection
      if (providerId === 'ollama') {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          const res = await fetch('http://localhost:11434/api/tags', { signal: controller.signal });
          clearTimeout(timeout);
          if (res.ok) {
            const data = await res.json();
            const localModels = (data.models || []).map((m: any) => m.name);
            return apiSuccess({
              status: 'active',
              latency: '~5ms',
              localModels,
              message: `Ollama 已连接，发现 ${localModels.length} 个本地模型`,
            });
          }
        } catch {
          // Ollama not running — return inactive
        }
        return apiSuccess({
          status: 'inactive',
          latency: '-',
          message: 'Ollama 未运行。请确保 Ollama 已启动 (ollama serve)',
          localModels: [],
        });
      }

      // Mock connection test for other providers
      const latency = Math.floor(Math.random() * 200) + 50;
      const success = Math.random() > 0.2;
      return apiSuccess({
        status: success ? 'active' : 'error',
        latency: `${latency}ms`,
        message: success ? '连接成功' : '连接超时，请检查 API 密钥和端点配置',
      });
    }

    return apiError('Unknown action', 400);
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to test provider connection');
  }
}
