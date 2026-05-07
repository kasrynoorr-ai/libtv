'use client';

import { useState, useCallback } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { generate } from '@/lib/generation';

interface GenerationState {
  status: 'idle' | 'generating' | 'completed' | 'error';
  error?: string;
  result?: string;
  resultUrl?: string;
}

export function useAudioGeneration() {
  const [state, setState] = useState<GenerationState>({ status: 'idle' });
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  const generateAudio = useCallback(
    async (nodeId: string, prompt: string, modelId?: string, params?: Record<string, any>) => {
      if (!prompt.trim()) return;

      setState({ status: 'generating' });
      updateNodeData(nodeId, { status: 'generating', prompt, modelId });

      try {
        const result = await generate({ prompt, modelId, type: 'audio', params });
        if (result.success) {
          const content = result.data?.content || '';
          const url = result.data?.url || '';
          setState({ status: 'completed', result: content, resultUrl: url });
          updateNodeData(nodeId, {
            status: 'completed',
            generatedContent: content,
            generatedUrl: url,
            updatedAt: Date.now(),
          });
        } else {
          throw new Error(result.error || '生成失败');
        }
      } catch (error: any) {
        const msg = error.message || '生成失败';
        setState({ status: 'error', error: msg });
        updateNodeData(nodeId, { status: 'error', error: msg });
      }
    },
    [updateNodeData]
  );

  return { state, generateAudio };
}
