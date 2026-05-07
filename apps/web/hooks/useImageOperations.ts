'use client';

import { useState, useCallback } from 'react';
import { useCanvasStore } from './useCanvasStore';
import { v4 as uuidv4 } from 'uuid';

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

export function useImageOperations() {
  const [state, setState] = useState<OperationState>({
    status: 'idle',
    progress: 0,
  });
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  const upscaleImage = useCallback(
    async ({ nodeId, imageUrl, scale }: UpscaleParams) => {
      setState({ status: 'processing', progress: 0 });
      const jobId = `upscale-${uuidv4().slice(0, 8)}`;

      // Mark node as processing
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
        const response = await fetch('/api/generate/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: `Upscale image ${scale}x`,
            model: 'mock',
            upscale: true,
            scale,
            imageUrl,
            nodeId,
          }),
        });

        if (!response.ok) throw new Error('Upscale request failed');
        const result = await response.json();

        // Simulate progress
        for (let progress = 10; progress <= 100; progress += 10) {
          await new Promise((r) => setTimeout(r, 300));
          setState({ status: 'processing', progress });
          updateNodeData(nodeId, {
            edits: [
              {
                type: 'upscale',
                scale,
                status: 'processing',
                jobId,
                progress,
              },
            ],
          });
        }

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
        const response = await fetch('/api/generate/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: prompt || `Outpaint image to ${targetRatio}`,
            model: 'mock',
            outpaint: true,
            targetRatio,
            imageUrl,
            nodeId,
          }),
        });

        if (!response.ok) throw new Error('Outpaint request failed');
        const result = await response.json();

        for (let progress = 10; progress <= 100; progress += 10) {
          await new Promise((r) => setTimeout(r, 400));
          setState({ status: 'processing', progress });
          updateNodeData(nodeId, {
            edits: [
              {
                type: 'outpaint',
                targetRatio,
                prompt,
                status: 'processing',
                jobId,
                progress,
              },
            ],
          });
        }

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
