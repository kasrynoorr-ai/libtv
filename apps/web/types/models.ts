/**
 * AI model type definitions — aligned with LibTV model selector UI.
 * Expanded with 30+ models including Qwen, DeepSeek, Kimi, Gemini, etc.
 */

export interface AIModel {
  id: string;
  name: string;
  provider: 'liblib' | 'openai' | 'custom' | 'qwen' | 'deepseek' | 'moonshot' | 'google' | 'bytedance' | 'ollama';
  type: 'text' | 'image' | 'video' | 'audio';
  capabilities: string[];
  parameters: ModelParameter[];
  isBeta?: boolean;
}

export interface ModelParameter {
  key: string;
  label: string;
  type: 'select' | 'slider' | 'input' | 'boolean';
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  default: any;
}

export const AVAILABLE_MODELS: AIModel[] = [
  // ===== Text / Script Models =====

  // --- LibLib ---
  {
    id: 'gvlm-3.1',
    name: 'GVLM 3.1',
    provider: 'liblib',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
    ],
  },

  // --- Qwen (通义千问 / Alibaba) ---
  {
    id: 'qwen-max',
    name: 'Qwen Max',
    provider: 'qwen',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish', 'long-context'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 32768, step: 512, default: 8192 },
    ],
  },
  {
    id: 'qwen-plus',
    name: 'Qwen Plus',
    provider: 'qwen',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },
  {
    id: 'qwen-turbo',
    name: 'Qwen Turbo',
    provider: 'qwen',
    type: 'text',
    capabilities: ['script-generation', 'fast-response'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 2048 },
    ],
  },
  {
    id: 'qwen2.5-72b',
    name: 'Qwen2.5 72B',
    provider: 'qwen',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'reasoning', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },

  // --- DeepSeek (深度求索) ---
  {
    id: 'deepseek-v4',
    name: 'DeepSeek V4',
    provider: 'deepseek',
    type: 'text',
    isBeta: true,
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'reasoning', 'long-context'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 32768, step: 512, default: 8192 },
    ],
  },
  {
    id: 'deepseek-r1',
    name: 'DeepSeek R1',
    provider: 'deepseek',
    type: 'text',
    capabilities: ['script-generation', 'reasoning', 'scene-description', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.6 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },
  {
    id: 'deepseek-coder-v2',
    name: 'DeepSeek Coder V2',
    provider: 'deepseek',
    type: 'text',
    capabilities: ['code-generation', 'script-format', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.6 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },

  // --- Moonshot / Kimi (月之暗面) ---
  {
    id: 'kimi-k2',
    name: 'Kimi K2',
    provider: 'moonshot',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'long-context', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 65536, step: 1024, default: 8192 },
    ],
  },
  {
    id: 'kimi-k1.5-thinking',
    name: 'Kimi K1.5 Thinking',
    provider: 'moonshot',
    type: 'text',
    capabilities: ['script-generation', 'reasoning', 'scene-description'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 32768, step: 512, default: 4096 },
    ],
  },
  {
    id: 'kimi-flash',
    name: 'Kimi Flash',
    provider: 'moonshot',
    type: 'text',
    capabilities: ['script-generation', 'fast-response', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 2048 },
    ],
  },

  // ===== Ollama Local Models =====
  {
    id: 'ollama-llama3.1',
    name: 'Llama 3.1 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
    ],
  },
  {
    id: 'ollama-qwen2.5',
    name: 'Qwen2.5 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
    ],
  },
  {
    id: 'ollama-qwen2.5-coder',
    name: 'Qwen2.5 Coder (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'code-generation', 'scene-description', 'dialogue'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 8192 },
    ],
  },
  {
    id: 'ollama-deepseek-coder-v2',
    name: 'DeepSeek Coder V2 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'code-generation', 'reasoning', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.6 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 8192 },
    ],
  },
  {
    id: 'ollama-deepseek-r1',
    name: 'DeepSeek R1 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'reasoning'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.6 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
    ],
  },
  {
    id: 'ollama-gemma4',
    name: 'Gemma 4 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'reasoning', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 8192 },
    ],
  },
  {
    id: 'ollama-gemma-4-31b',
    name: 'Gemma 4 31B (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'reasoning', 'polish', 'long-context'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 32768, step: 1024, default: 16384 },
    ],
  },
  {
    id: 'ollama-gemma-4-31b-jang',
    name: 'Gemma 4 31B Jang (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'reasoning', 'polish', 'long-context'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 32768, step: 1024, default: 16384 },
    ],
  },
  {
    id: 'ollama-mistral',
    name: 'Mistral (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'dialogue'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 2048 },
    ],
  },
  {
    id: 'ollama-gemma2',
    name: 'Gemma 2 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 4096, step: 256, default: 2048 },
    ],
  },
  {
    id: 'ollama-phi4',
    name: 'Phi-4 (本地)',
    provider: 'ollama',
    type: 'text',
    capabilities: ['script-generation', 'reasoning'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.6 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
    ],
  },

  // --- Google / Gemini ---
  {
    id: 'gemini-2.0-flash',
    name: 'Gemini 2.0 Flash',
    provider: 'google',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'fast-response', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },
  {
    id: 'gemini-2.0-pro',
    name: 'Gemini 2.0 Pro',
    provider: 'google',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'reasoning', 'long-context', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 32768, step: 512, default: 8192 },
    ],
  },
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    provider: 'google',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'long-context'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.7 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },

  // --- OpenAI ---
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'openai',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'reasoning', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'openai',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'polish', 'fast-response'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 2048 },
    ],
  },
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    provider: 'openai',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },

  // --- Big Banana (大香蕉) ---
  {
    id: 'bigbanana-70b',
    name: 'Big Banana 70B',
    provider: 'custom',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 16384, step: 512, default: 4096 },
    ],
  },
  {
    id: 'bigbanana-13b',
    name: 'Big Banana 13B',
    provider: 'custom',
    type: 'text',
    capabilities: ['script-generation', 'fast-response'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 2048 },
    ],
  },

  // --- 快乐马 / Haima ---
  {
    id: 'haima-13b',
    name: '快乐马 Haima 13B',
    provider: 'custom',
    type: 'text',
    capabilities: ['script-generation', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 8192, step: 256, default: 4096 },
    ],
  },
  {
    id: 'haima-7b',
    name: '快乐马 Haima 7B',
    provider: 'custom',
    type: 'text',
    capabilities: ['script-generation', 'fast-response'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 4096, step: 256, default: 2048 },
    ],
  },

  // ===== Image Models =====

  // --- LibLib ---
  {
    id: 'lib-nano-pro',
    name: 'Lib Nano Pro',
    provider: 'liblib',
    type: 'image',
    capabilities: ['text-to-image', 'image-to-image', 'upscale', 'outpaint'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['1K', '2K', '4K'], default: '2K' },
      { key: 'aspectRatio', label: '比例', type: 'select', options: ['16:9', '9:16', '1:1', '3:2'], default: '16:9' },
    ],
  },
  {
    id: 'lib-nano',
    name: 'Lib Nano',
    provider: 'liblib',
    type: 'image',
    capabilities: ['text-to-image'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['1K', '2K'], default: '1K' },
      { key: 'aspectRatio', label: '比例', type: 'select', options: ['16:9', '9:16', '1:1'], default: '1:1' },
    ],
  },

  // --- ByteDance / Jimeng (即梦) ---
  {
    id: 'jimeng-2.0',
    name: '即梦 Jimeng 2.0',
    provider: 'bytedance',
    type: 'image',
    capabilities: ['text-to-image', 'image-to-image', 'style-transfer'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['1K', '2K', '4K'], default: '1K' },
      { key: 'aspectRatio', label: '比例', type: 'select', options: ['16:9', '9:16', '1:1', '4:3'], default: '1:1' },
      { key: 'style', label: '风格', type: 'select', options: ['写实', '动漫', '油画', '水彩', '3D'], default: '写实' },
    ],
  },

  // ===== Video Models =====

  {
    id: 'seedance-2.0',
    name: 'Seedance 2.0 VIP',
    provider: 'liblib',
    type: 'video',
    capabilities: ['text-to-video', 'image-to-video'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P', '4K'], default: '720P' },
      { key: 'duration', label: '时长', type: 'select', options: ['5', '10', '15', '30'], default: '5' },
      { key: 'fps', label: '帧率', type: 'select', options: ['24', '30', '60'], default: '24' },
    ],
  },
  {
    id: 'kling-3.0',
    name: '可灵 3.0',
    provider: 'custom',
    type: 'video',
    capabilities: ['text-to-video', 'image-to-video'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P'], default: '720P' },
      { key: 'duration', label: '时长', type: 'select', options: ['5', '10'], default: '5' },
    ],
  },

  // ===== Audio Models =====

  {
    id: 'lib-tts-1',
    name: 'Lib TTS',
    provider: 'liblib',
    type: 'audio',
    capabilities: ['text-to-speech', 'voice-clone', 'emotion'],
    parameters: [
      { key: 'voice', label: '音色', type: 'select', options: ['温柔女声', '磁性男声', '童声', '情感旁白'], default: '温柔女声' },
      { key: 'speed', label: '语速', type: 'slider', min: 0.5, max: 2, step: 0.1, default: 1.0 },
    ],
  },
  {
    id: 'fish-speech-1.5',
    name: 'Fish Speech 1.5',
    provider: 'custom',
    type: 'audio',
    capabilities: ['text-to-speech', 'voice-clone'],
    parameters: [
      { key: 'voice', label: '音色', type: 'select', options: ['默认', '热情', '沉稳', '柔和'], default: '默认' },
      { key: 'speed', label: '语速', type: 'slider', min: 0.5, max: 1.5, step: 0.1, default: 1.0 },
    ],
  },
];
