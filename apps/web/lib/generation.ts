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
 *   const result = await generate({ prompt: '...', modelId: 'ollama-qwen2.5-coder' });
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
 * Supports:
 *   - Exact match: modelId directly in provider.models or provider.modelDetails
 *   - Ollama prefix match: any `ollama-xxx` model automatically matches the
 *     'ollama' provider (even if the specific model isn't pre-configured)
 *   - Unprefixed fallback: strips `ollama-` prefix to match against provider model lists
 */
export function findProviderForModel(modelId: string): { providerId: string; apiKey: string; baseUrl: string } | null {
  try {
    const raw = localStorage.getItem(PROVIDERS_KEY);
    if (!raw) return null;
    const providers: ProviderConfig[] = JSON.parse(raw);

    // Priority 1: Exact match on model ID
    for (const p of providers) {
      if (p.models.includes(modelId) || p.modelDetails[modelId]) {
        return {
          providerId: p.id,
          apiKey: p.apiKey || '',
          baseUrl: p.baseUrl || '',
        };
      }
    }

    // Priority 2: Ollama models — any `ollama-xxx` model
    if (modelId.startsWith('ollama-')) {
      const rawName = getOllamaModelName(modelId); // e.g., 'qwen2.5-coder'

      // First try explicit match in Ollama provider
      for (const p of providers) {
        if (p.id === 'ollama' || p.name?.toLowerCase().includes('ollama')) {
          // Check if the raw model name is in the provider's model list or details
          if (p.models.includes(rawName) || p.modelDetails[rawName]) {
            return {
              providerId: p.id,
              apiKey: p.apiKey || '',
              baseUrl: p.baseUrl || 'http://localhost:11434',
            };
          }
        }
      }

      // Priority 3: Any Ollama provider — fallback match by provider ID
      for (const p of providers) {
        if (p.id === 'ollama' || p.name?.toLowerCase().includes('ollama')) {
          // Dynamic model: not pre-configured but still route to Ollama
          return {
            providerId: p.id,
            apiKey: p.apiKey || '',
            baseUrl: p.baseUrl || 'http://localhost:11434',
          };
        }
      }

      // Priority 4: No Ollama provider configured yet — use defaults
      return {
        providerId: 'ollama',
        apiKey: '',
        baseUrl: 'http://localhost:11434',
      };
    }

    // Priority 5: Any provider with matching base model name
    for (const p of providers) {
      // Check if any model in the provider's list matches the modelId
      const matchesProviderModel = p.models.some((m) => modelId.includes(m) || m.includes(modelId));
      if (matchesProviderModel) {
        return {
          providerId: p.id,
          apiKey: p.apiKey || '',
          baseUrl: p.baseUrl || 'http://localhost:11434',
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Extract the raw Ollama model name from the internal model ID.
 * Also checks localStorage for exact model names with tags (e.g. "qwen2.5-coder:7b")
 * that were saved by the OllamaPanel sync.
 *
 * E.g. 'ollama-qwen2.5-coder' → 'qwen2.5-coder' (or 'qwen2.5-coder:7b' if synced)
 *      'ollama-llama3.1'      → 'llama3.1'
 */
function getOllamaModelName(modelId: string): string {
  const base = modelId.replace(/^ollama-/, '');
  // Check if we have an exact match with tag from OllamaPanel sync
  try {
    const raw = localStorage.getItem('libtv_ollama_exact_names');
    if (raw) {
      const exactNames: Record<string, string> = JSON.parse(raw);
      if (exactNames[base]) {
        return exactNames[base]; // Return e.g. "qwen2.5-coder:7b" instead of "qwen2.5-coder"
      }
    }
  } catch {}
  return base;
}

/**
 * Generate content using the unified /api/generate endpoint.
 * Automatically resolves provider config and includes it in the request.
 */
export async function generate(options: GenerateOptions): Promise<GenerateResult> {
  const { prompt, modelId, type, params } = options;

  // Resolve provider config from localStorage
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
        // For Ollama: pass the raw model name (without ollama- prefix)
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
