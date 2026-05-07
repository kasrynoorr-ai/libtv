import { NextRequest, NextResponse } from 'next/server';

/**
 * Ollama Local Model Proxy API
 *
 * Ollama runs at http://localhost:11434 by default.
 * This proxy provides a unified interface for listing, generating,
 * and testing local models.
 *
 * GET  /api/ollama          — list local models from Ollama
 * POST /api/ollama/generate — generate text using a local model
 * POST /api/ollama/pull     — pull/download a model
 * POST /api/ollama/delete   — delete a model
 * POST /api/ollama/test     — test connection to Ollama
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

    return NextResponse.json({
      success: true,
      data: { models, total: models.length },
    });
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: 'Ollama 未运行或无法连接。请确保 Ollama 已启动 (ollama serve)',
      data: { models: getFallbackModels(), total: 0 },
    });
  }
}

// ─── POST — generate / pull / test ─────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, model, prompt, stream, options } = body;

    switch (action) {
      // ── Generate text ──────────────────────────────────────────────
      case 'generate': {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 60000);

        const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: model || 'llama3.1',
            prompt,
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
          throw new Error(`Ollama generate failed: ${res.status}`);
        }

        const result = await res.json();
        return NextResponse.json({
          success: true,
          data: {
            model: result.model,
            response: result.response,
            done: result.done,
            totalDuration: result.total_duration,
            tokensPerSecond: result.tokens_per_second || 0,
          },
        });
      }

      // ── Pull a model ───────────────────────────────────────────────
      case 'pull': {
        const pullRes = await fetch(`${OLLAMA_BASE}/api/pull`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: model, stream: false }),
        });

        if (!pullRes.ok) {
          throw new Error(`Failed to pull model: ${pullRes.status}`);
        }

        const pullResult = await pullRes.json();
        return NextResponse.json({
          success: true,
          data: {
            model: pullResult.model || model,
            status: pullResult.status || 'downloaded',
          },
        });
      }

      // ── Test connection ────────────────────────────────────────────
      case 'test': {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const testRes = await fetch(`${OLLAMA_BASE}/api/tags`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (testRes.ok) {
          const tagData = await testRes.json();
          return NextResponse.json({
            success: true,
            data: {
              status: 'active',
              models: (tagData.models || []).length,
              message: 'Ollama 连接正常',
            },
          });
        }
        throw new Error('Connection failed');
      }

      // ── Delete a model ─────────────────────────────────────────────
      case 'delete': {
        if (!model) {
          return NextResponse.json(
            { success: false, error: 'model name is required' },
            { status: 400 },
          );
        }
        const deleteRes = await fetch(`${OLLAMA_BASE}/api/delete`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: model }),
        });

        if (!deleteRes.ok) {
          const errorText = await deleteRes.text().catch(() => '');
          throw new Error(`Failed to delete model: ${deleteRes.status} ${errorText}`);
        }

        return NextResponse.json({
          success: true,
          data: { model, status: 'deleted' },
        });
      }

      default:
        return NextResponse.json(
          { success: false, error: `Unknown action: ${action}` },
          { status: 400 },
        );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Ollama 请求失败' },
      { status: 500 },
    );
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let size = bytes;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(1)} ${units[i]}`;
}

function getFallbackModels() {
  return [
    {
      name: 'llama3.1:latest',
      model: 'llama3.1',
      size: '4.7 GB',
      details: { family: 'llama', parameterSize: '8B', quantization: 'Q4_K_M' },
    },
    {
      name: 'qwen2.5:latest',
      model: 'qwen2.5',
      size: '4.9 GB',
      details: { family: 'qwen2', parameterSize: '7B', quantization: 'Q4_K_M' },
    },
    {
      name: 'deepseek-r1:latest',
      model: 'deepseek-r1',
      size: '4.7 GB',
      details: { family: 'deepseek', parameterSize: '7B', quantization: 'Q4_K_M' },
    },
    {
      name: 'mistral:latest',
      model: 'mistral',
      size: '4.1 GB',
      details: { family: 'llama', parameterSize: '7B', quantization: 'Q4_K_M' },
    },
    {
      name: 'gemma2:latest',
      model: 'gemma2',
      size: '5.3 GB',
      details: { family: 'gemma', parameterSize: '9B', quantization: 'Q4_K_M' },
    },
    {
      name: 'phi-4:latest',
      model: 'phi-4',
      size: '3.2 GB',
      details: { family: 'phi', parameterSize: '14B', quantization: 'Q4_K_M' },
    },
  ];
}
