'use client';

import { useState, useCallback } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

interface GenerationState {
  status: 'idle' | 'generating' | 'completed' | 'error';
  progress: number;
  error?: string;
}

export function useVideoGeneration() {
  const [state, setState] = useState<GenerationState>({
    status: 'idle',
    progress: 0,
  });

  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  const generate = useCallback(
    async (nodeId: string, prompt: string) => {
      if (!prompt.trim()) return;

      setState({ status: 'generating', progress: 0 });
      updateNodeData(nodeId, { status: 'generating', prompt });

      try {
        const response = await fetch('/api/generate/video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, model: 'mock', duration: 10 }),
        });

        if (!response.ok) {
          throw new Error('Video generation failed');
        }

        const result = await response.json();

        // Simulate progress with longer delays for video
        for (let i = 5; i <= 100; i += 5) {
          await new Promise((r) => setTimeout(r, 300));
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
      } catch (error: any) {
        updateNodeData(nodeId, { status: 'error', error: error.message });
        setState({ status: 'error', progress: 0, error: error.message });
      }
    },
    [updateNodeData]
  );

  return { state, generate };
}
