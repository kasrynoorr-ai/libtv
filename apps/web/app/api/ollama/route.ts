import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * Ollama Local Model Proxy API
 *
 * Ollama runs at http://localhost:11434 by default.
 * This proxy provides a unified interface for listing, generating,
 * and testing local models.
 *
 * GET  /api/ollama          — list local models from Ollama
 * POST /api/ollama          — generate / pull / test / delete
 */

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

// ─── GET — list models ─────────────────────────────────────────────────

export async function GET() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Ollama returned ${res.status}`);
    }

    const data = await res.json();
    const models = (data.models || []).map((m: any) => ({
      name: m.name,
      model: m.model || m.name,
      size: formatBytes(m.size),
      digest: m.digest ? m.digest.slice(0, 12) + '...' : '',
      modifiedAt: m.modified_at || '',
      details: {
        family: m.details?.family || '',
        parameterSize: m.details?.parameter_size || '',
        quantization: m.details?.quantization_level || '',
      },
    }));

    return apiSuccess({ models, total: models.length });
  } catch (error: unknown) {
    // When Ollama is not reachable, return empty list with clear message
    // Do NOT return fake models — they would cause confusing errors later
    return apiSuccess({
      models: [],
      total: 0,
      _note: 'Ollama 服务未运行或无法连接。请确保 Ollama 已启动 (ollama serve)',
    });
  }
}

// ─── POST — generate / pull / test / delete ────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, model, prompt, stream, options } = body;

    // Health check helper
    async function checkOllamaAlive(): Promise<boolean> {
      try {
        const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
          signal: AbortSignal.timeout(3000),
        });
        return res.ok;
      } catch {
        return false;
      }
    }

    // Use model name as-is. Ollama resolves the correct tag automatically.
    const resolveModel = (name: string): string => name;

    switch (action) {
      // ── Generate text using /api/chat ──────────────────────────
      case 'generate': {
        if (!model) {
          return apiError('model is required for generation', 400);
        }

        const alive = await checkOllamaAlive();
        if (!alive) {
          return apiError('Ollama 服务未运行。请执行 ollama serve 启动服务', 503);
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 60000);

        const messages: { role: string; content: string }[] = [
          { role: 'system', content: '你是一个有用的 AI 助手。请用中文回答。' },
        ];
        if (prompt) {
          messages.push({ role: 'user', content: prompt });
        }

        const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: resolveModel(model),
            messages,
            stream: stream || false,
            options: {
              temperature: options?.temperature ?? 0.7,
              num_predict: options?.maxTokens ?? 2048,
              ...options,
            },
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const errorText = await res.text().catch(() => '');
          if (res.status === 404) {
            throw new Error(`模型 "${model}" 未找到。请先拉取: ollama pull ${model}`);
          }
          throw new Error(`Ollama generate failed: ${res.status} ${errorText}`);
        }

        const result = await res.json();
        const content = result.message?.content || result.response || '';

        return apiSuccess({
          model: result.model,
          content,
          response: content,
          done: result.done,
          totalDuration: result.total_duration,
          tokensPerSecond: result.tokens_per_second || 0,
        });
      }

      // ── Pull a model ───────────────────────────────────────────
      case 'pull': {
        if (!model) {
          return apiError('model is required for pulling', 400);
        }

        const alive = await checkOllamaAlive();
        if (!alive) {
          return apiError('Ollama 服务未运行，无法拉取模型', 503);
        }

        const pullRes = await fetch(`${OLLAMA_BASE}/api/pull`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: resolveModel(model), stream: false }),
        });

        if (!pullRes.ok) {
          const errorText = await pullRes.text().catch(() => '');
          throw new Error(`拉取模型失败 (${pullRes.status}): ${errorText}`);
        }

        const pullResult = await pullRes.json();
        return apiSuccess({
          model: pullResult.model || model,
          status: pullResult.status || 'downloaded',
        });
      }

      // ── Test connection ────────────────────────────────────────
      case 'test': {
        const alive = await checkOllamaAlive();
        if (alive) {
          const tagRes = await fetch(`${OLLAMA_BASE}/api/tags`, {
            signal: AbortSignal.timeout(5000),
          });
          const tagData = await tagRes.json().catch(() => ({ models: [] }));
          return apiSuccess({
            status: 'active',
            models: (tagData.models || []).length,
            message: 'Ollama 连接正常',
          });
        }
        return apiError('Ollama 服务未运行。请执行 ollama serve 启动服务', 503);
      }

      // ── Delete a model ─────────────────────────────────────────
      case 'delete': {
        if (!model) {
          return apiError('model name is required', 400);
        }
        const alive = await checkOllamaAlive();
        if (!alive) {
          return apiError('Ollama 服务未运行，无法删除模型', 503);
        }

        const deleteRes = await fetch(`${OLLAMA_BASE}/api/delete`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: resolveModel(model) }),
        });

        if (!deleteRes.ok) {
          const errorText = await deleteRes.text().catch(() => '');
          throw new Error(`删除模型失败 (${deleteRes.status}): ${errorText}`);
        }

        return apiSuccess({ model, status: 'deleted' });
      }

      default:
        return apiError(`Unknown action: ${action}`, 400);
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.message?.includes('fetch failed') || (error as any)?.cause?.code === 'ECONNREFUSED') {
        return apiError('Ollama 服务未运行。请执行 ollama serve 启动服务', 503);
      }
    }
    return handleApiError(error, 'Ollama 请求失败');
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes) return '-';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(1)} ${units[i]}`;
}
