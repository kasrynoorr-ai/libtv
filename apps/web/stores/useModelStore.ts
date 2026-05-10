'use client';

import { create } from 'zustand';

export type ProviderMode = 'cloud' | 'ollama';

/**
 * Model switching store — "CC Switch" for toggling between
 * Ollama local models and cloud API models.
 */
interface ModelState {
  /** Current provider mode */
  provider: ProviderMode;
  /** Currently selected model ID */
  currentModel: string;

  /** Actions */
  toggleProvider: () => void;
  setModel: (model: string) => void;
  setProvider: (provider: ProviderMode) => void;
}

// Default model per mode
const DEFAULT_MODELS: Record<ProviderMode, string> = {
  cloud: 'gvlm-3.1',
  ollama: 'ollama-qwen2.5-coder',
};

export const useModelStore = create<ModelState>((set) => ({
  provider: 'ollama',
  currentModel: 'ollama-qwen2.5',

  toggleProvider: () =>
    set((state) => {
      const newProvider = state.provider === 'cloud' ? 'ollama' : 'cloud';
      return {
        provider: newProvider,
        currentModel: DEFAULT_MODELS[newProvider],
      };
    }),

  setModel: (model) => set({ currentModel: model }),

  setProvider: (provider) =>
    set({
      provider,
      currentModel: DEFAULT_MODELS[provider],
    }),
}));
