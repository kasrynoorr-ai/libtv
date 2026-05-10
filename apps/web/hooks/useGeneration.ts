'use client';

import { useState, useCallback, useRef } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { findProviderForModel } from '@/lib/generation';

/** Generation type discriminator */
export type GenerationType = 'image' | 'video';

/** State machine for generation lifecycle */
export interface GenerationState {
  status: 'idle' | 'generating' | 'completed' | 'error';
  progress: number;
  error?: string;
}

/** Per-generation-type config (e.g. endpoint, progress simulation) */
interface GenerationTypeConfig {
  endpoint: string;
  defaultModel: string;
  progressSteps: number;
  progressInterval: number;
  extraPayload?: Record<string, unknown>;
}

const TYPE_CONFIGS: Record<GenerationType, GenerationTypeConfig> = {
  image: {
    endpoint: '/api/generate/image',
    defaultModel: 'lib-nano-pro',
    progressSteps: 10,
    progressInterval: 200,
  },
  video: {
    endpoint: '/api/generate/video',
    defaultModel: 'seedance-2.0',
    progressSteps: 20,
    progressInterval: 300,
    extraPayload: { duration: 10 },
  },
};

/**
 * Unified generation hook for both image and video.
 *
 * Resolves provider config from localStorage and passes it to the API route
 * so the server can forward to real AI providers instead of returning mock data.
 */
export function useGeneration(type: GenerationType) {
  const config = TYPE_CONFIGS[type];
  const [state, setState] = useState<GenerationState>({
    status: 'idle',
    progress: 0,
  });

  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const cancelledRef = useRef(false);

  const generate = useCallback(
    async (nodeId: string, prompt: string, model?: string) => {
      if (!prompt.trim()) return;

      cancelledRef.current = false;

      setState({ status: 'generating', progress: 0 });
      updateNodeData(nodeId, { status: 'generating', prompt });

      try {
        // Resolve provider config from localStorage
        const resolvedModel = model || config.defaultModel;
        let providerInfo: { providerId: string; apiKey: string; baseUrl: string } | null = null;

        try {
          providerInfo = findProviderForModel(resolvedModel);
        } catch {
          // Provider lookup is best-effort
        }

        // Build request with provider info
        const requestBody: Record<string, any> = {
          prompt,
          model: resolvedModel,
          ...(config.extraPayload ?? {}),
        };

        if (providerInfo) {
          requestBody.provider = providerInfo.providerId;
          requestBody.apiKey = providerInfo.apiKey;
          requestBody.baseUrl = providerInfo.baseUrl;
        }

        const response = await fetch(config.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          throw new Error(`${type} generation failed`);
        }

        const result = await response.json();

        // Simple progress simulation — overridden by WebSocket in Phase 2
        for (let i = config.progressSteps; i <= 100; i += config.progressSteps) {
          if (cancelledRef.current) break;
          await new Promise((r) => setTimeout(r, config.progressInterval));
          setState({ status: 'generating', progress: i });
        }

        if (result.success) {
          updateNodeData(nodeId, {
            status: 'completed',
            src: result.data.url,
            previewUrl: result.data.url,
          });
          setState({ status: 'completed', progress: 100 });
        } else {
          throw new Error(result.error || 'Generation failed');
        }
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        updateNodeData(nodeId, { status: 'error', error: message });
        setState({ status: 'error', progress: 0, error: message });
      }
    },
    [config, type, updateNodeData]
  );

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    setState({ status: 'idle', progress: 0 });
  }, []);

  const reset = useCallback(() => {
    cancelledRef.current = true;
    setState({ status: 'idle', progress: 0 });
  }, []);

  return { state, generate, cancel, reset } as const;
}
