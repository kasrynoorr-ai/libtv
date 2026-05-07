/**
 * Client-side generation API helper.
 *
 * Wraps calls to /api/generate and automatically persists
 * records to localStorage for the Generation History dashboard.
 *
 * Provider configs are read from localStorage and included
 * in the API request so the server can forward to real APIs
 * (Ollama, OpenAI, DeepSeek, etc.) instead of returning mock data.
 *
 * Usage:
 *   import { generate } from '@/lib/generation';
 *   const result = await generate({ prompt: '...', modelId: 'ollama-qwen2.5' });
 */

export interface GenerateOptions {
  prompt: string;
  modelId?: string;
  type?: 'text' | 'image' | 'video' | 'audio';
  params?: Record<string, any>;
}

export interface GenerateResult {
  success: boolean;
  data?: {
    jobId: string;
    status: string;
    url?: string | null;
    content?: string;
    type: string;
    modelId: string;
    duration: number;
  };
  error?: string;
}

const HISTORY_KEY = 'libtv_gen_history';

interface GenRecord {
  id: string;
  type: string;
  prompt: string;
  model: string;
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  duration: number;
  url?: string | null;
}

interface ProviderModel {
  id: string;
  name: string;
  type: string;
  capabilities: string[];
  parameters: any[];
  enabled: boolean;
}

interface ProviderConfig {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  status: string;
  models: string[];
  modelDetails: Record<string, ProviderModel>;
  timeout: number;
  maxRetries: number;
}

const PROVIDERS_KEY = 'libtv_providers';

function loadHistory(): GenRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(records: GenRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  } catch {}
}

/**
 * Find the provider configuration for a given model ID
 * by scanning localStorage provider configs.
 *
 * For Ollama models (prefixed with 'ollama-'), also tries matching
 * against the provider's model list using the unprefixed name.
 */
function findProviderForModel(modelId: string): { providerId: string; apiKey: string; baseUrl: string } | null {
  try {
    const raw = localStorage.getItem(PROVIDERS_KEY);
    if (!raw) return null;
    const providers: ProviderConfig[] = JSON.parse(raw);

    for (const p of providers) {
      // Exact match
      if (p.models.includes(modelId) || p.modelDetails[modelId]) {
        return {
          providerId: p.id,
          apiKey: p.apiKey || '',
          baseUrl: p.baseUrl || '',
        };
      }
      // Ollama: also match unprefixed name (e.g., 'ollama-qwen2.5' → check 'qwen2.5')
      if (modelId.startsWith('ollama-') && (p.id === 'ollama' || p.name?.toLowerCase().includes('ollama'))) {
        const rawName = getOllamaModelName(modelId);
        if (p.models.includes(rawName) || p.modelDetails[rawName]) {
          return {
            providerId: p.id,
            apiKey: p.apiKey || '',
            baseUrl: p.baseUrl || `http://localhost:11434`,
          };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extract the raw model name from an Ollama model ID.
 * E.g. 'ollama-qwen2.5' → 'qwen2.5', 'ollama-llama3.1' → 'llama3.1'
 */
function getOllamaModelName(modelId: string): string {
  return modelId.replace('ollama-', '');
}

/**
 * Generate content using the unified /api/generate endpoint.
 * Automatically resolves provider config and includes it in the request.
 */
export async function generate(options: GenerateOptions): Promise<GenerateResult> {
  const { prompt, modelId, type, params } = options;

  // Find provider config from localStorage
  let providerInfo = null;
  if (modelId) {
    providerInfo = findProviderForModel(modelId);
  }

  // Create an initial "processing" record
  const recordId = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const record: GenRecord = {
    id: recordId,
    type: type || (modelId ? inferTypeFromModelId(modelId) : 'text'),
    prompt: prompt.slice(0, 200),
    model: modelId || 'auto',
    status: 'processing',
    createdAt: new Date().toISOString(),
    duration: 0,
  };

  // Add to history immediately
  const history = loadHistory();
  saveHistory([record, ...history]);

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        modelId,
        params: { ...params, type },
        // Provider info for server-side API routing
        provider: providerInfo?.providerId,
        apiKey: providerInfo?.apiKey,
        baseUrl: providerInfo?.baseUrl,
        // For Ollama: use the raw model name
        ollamaModel: modelId?.startsWith('ollama-') ? getOllamaModelName(modelId) : undefined,
      }),
    });

    const result: GenerateResult = await res.json();

    // Update record in history
    const updated = loadHistory();
    const idx = updated.findIndex((r) => r.id === recordId);
    if (idx >= 0) {
      updated[idx] = {
        ...updated[idx],
        status: result.success ? 'completed' : 'failed',
        duration: result.data?.duration || 0,
        url: result.data?.url || null,
      };
      saveHistory(updated);
    }

    return result;
  } catch (error: any) {
    // Mark as failed
    const updated = loadHistory();
    const idx = updated.findIndex((r) => r.id === recordId);
    if (idx >= 0) {
      updated[idx].status = 'failed';
      saveHistory(updated);
    }

    return {
      success: false,
      error: error.message || '生成失败',
    };
  }
}

/**
 * Quick helpers for specific generation types.
 */
export const generateImage = (prompt: string, params?: Record<string, any>) =>
  generate({ prompt, type: 'image', params });

export const generateVideo = (prompt: string, params?: Record<string, any>) =>
  generate({ prompt, type: 'video', params });

export const generateAudio = (prompt: string, params?: Record<string, any>) =>
  generate({ prompt, type: 'audio', params });

export const generateText = (prompt: string, modelId?: string, params?: Record<string, any>) =>
  generate({ prompt, modelId, type: 'text', params });

function inferTypeFromModelId(modelId: string): string {
  if (modelId.startsWith('ollama-')) return 'text';
  const map: Record<string, string> = {
    'lib-nano-pro': 'image',
    'lib-nano': 'image',
    'jimeng-2.0': 'image',
    'seedance-2.0': 'video',
    'kling-3.0': 'video',
    'jimeng-video-1.0': 'video',
    'lib-tts-1': 'audio',
    'fish-speech-1.5': 'audio',
  };
  return map[modelId] || 'text';
}
