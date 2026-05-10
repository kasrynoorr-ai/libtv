'use client';

import { useState, useCallback } from 'react';
import { useCanvasStore } from './useCanvasStore';
import { v4 as uuidv4 } from 'uuid';
import { findProviderForModel } from '@/lib/generation';

interface UpscaleParams {
  nodeId: string;
  imageUrl: string;
  scale: 2 | 4 | 8;
}

interface OutpaintParams {
  nodeId: string;
  imageUrl: string;
  targetRatio: string;
  prompt?: string;
}

interface OperationState {
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;
  error?: string;
}

/**
 * Hook for image operations (upscale, outpaint).
 * Resolves provider config from localStorage and sends it to the API route.
 */
export function useImageOperations() {
  const [state, setState] = useState<OperationState>({
    status: 'idle',
    progress: 0,
  });
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  /**
   * Resolve provider info for a model ID, falling back gracefully.
   */
  function resolveProvider(modelId: string) {
    try {
      return findProviderForModel(modelId);
    } catch {
      return null;
    }
  }

  const upscaleImage = useCallback(
    async ({ nodeId, imageUrl, scale }: UpscaleParams) => {
      setState({ status: 'processing', progress: 0 });
      const jobId = `upscale-${uuidv4().slice(0, 8)}`;

      updateNodeData(nodeId, {
        edits: [
          {
            type: 'upscale',
            scale,
            status: 'processing',
            jobId,
            progress: 0,
          },
        ],
        status: 'generating',
      });

      try {
        const providerInfo = resolveProvider('lib-nano-pro');

        const response = await fetch('/api/generate/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Upscale image ${scale}x`,
            model: providerInfo ? 'lib-nano-pro' : 'mock',
            upscale: true,
            scale,
            imageUrl,
            nodeId,
            // Pass provider info for real API routing
            ...(providerInfo && {
              provider: providerInfo.providerId,
              apiKey: providerInfo.apiKey,
              baseUrl: providerInfo.baseUrl,
            }),
          }),
        });

        if (!response.ok) throw new Error('Upscale request failed');
        const result = await response.json();

        if (result.success) {
          updateNodeData(nodeId, {
            src: result.data.url,
            previewUrl: result.data.url,
            edits: [
              {
                type: 'upscale',
                scale,
                status: 'completed',
                jobId,
                progress: 100,
                resultUrl: result.data.url,
              },
            ],
            status: 'completed',
          });
          setState({ status: 'completed', progress: 100 });
        } else {
          throw new Error(result.error || 'Upscale failed');
        }
      } catch (error: any) {
        updateNodeData(nodeId, {
          edits: [
            {
              type: 'upscale',
              scale,
              status: 'error',
              jobId,
              error: error.message,
            },
          ],
          status: 'error',
        });
        setState({ status: 'error', progress: 0, error: error.message });
      }
    },
    [updateNodeData]
  );

  const outpaintImage = useCallback(
    async ({ nodeId, imageUrl, targetRatio, prompt }: OutpaintParams) => {
      setState({ status: 'processing', progress: 0 });
      const jobId = `outpaint-${uuidv4().slice(0, 8)}`;

      updateNodeData(nodeId, {
        edits: [
          {
            type: 'outpaint',
            targetRatio,
            prompt,
            status: 'processing',
            jobId,
            progress: 0,
          },
        ],
        status: 'generating',
      });

      try {
        const providerInfo = resolveProvider('lib-nano-pro');

        const response = await fetch('/api/generate/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: prompt || `Outpaint image to ${targetRatio}`,
            model: providerInfo ? 'lib-nano-pro' : 'mock',
            outpaint: true,
            targetRatio,
            imageUrl,
            nodeId,
            // Pass provider info for real API routing
            ...(providerInfo && {
              provider: providerInfo.providerId,
              apiKey: providerInfo.apiKey,
              baseUrl: providerInfo.baseUrl,
            }),
          }),
        });

        if (!response.ok) throw new Error('Outpaint request failed');
        const result = await response.json();

        if (result.success) {
          updateNodeData(nodeId, {
            src: result.data.url,
            previewUrl: result.data.url,
            edits: [
              {
                type: 'outpaint',
                targetRatio,
                prompt,
                status: 'completed',
                jobId,
                progress: 100,
                resultUrl: result.data.url,
              },
            ],
            status: 'completed',
          });
          setState({ status: 'completed', progress: 100 });
        } else {
          throw new Error(result.error || 'Outpaint failed');
        }
      } catch (error: any) {
        updateNodeData(nodeId, {
          edits: [
            {
              type: 'outpaint',
              targetRatio,
              prompt,
              status: 'error',
              jobId,
              error: error.message,
            },
          ],
          status: 'error',
        });
        setState({ status: 'error', progress: 0, error: error.message });
      }
    },
    [updateNodeData]
  );

  return { state, upscaleImage, outpaintImage };
}
