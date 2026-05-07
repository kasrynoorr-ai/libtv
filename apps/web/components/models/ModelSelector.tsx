'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Brain,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Settings,
  ExternalLink,
  Loader2,
  Zap,
  Server,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  type: string;
  capabilities: string[];
  parameters: Record<string, any>;
  enabled: boolean;
}

interface ModelSelectorProps {
  /** Node type to filter models for (text, image, video, audio, script) */
  nodeType: string;
  /** Currently selected model ID */
  selectedModelId?: string;
  /** Callback when model is selected */
  onSelect: (modelId: string, model: ModelOption) => void;
  /** Show in compact mode (for sidebar) vs full mode (for property panel) */
  compact?: boolean;
  /** Show the dashboard link */
  showDashboardLink?: boolean;
}

/** Map node types to model types they can use */
const NODE_TO_MODEL_TYPES: Record<string, string[]> = {
  text: ['text'],
  script: ['text'],
  image: ['image'],
  video: ['video'],
  video_composite: ['video'],
  audio: ['audio'],
};

const TYPE_LABELS: Record<string, string> = {
  text: '文本',
  image: '图片',
  video: '视频',
  audio: '音频',
};

const TYPE_COLORS: Record<string, string> = {
  text: 'violet',
  image: 'cyan',
  video: 'emerald',
  audio: 'amber',
};

export function ModelSelector({
  nodeType,
  selectedModelId,
  onSelect,
  compact = false,
  showDashboardLink = false,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const compatibleTypes = NODE_TO_MODEL_TYPES[nodeType] || ['text'];
  const selectedModel = models.find((m) => m.id === selectedModelId);

  useEffect(() => {
    const fetchModels = async () => {
      setLoading(true);
      try {
        // Fetch from provider registry API
        const res = await fetch('/api/admin/providers');
        const data = await res.json();
        if (data.success) {
          const allModels: ModelOption[] = [];
          for (const provider of data.data.providers) {
            if (provider.status !== 'active') continue;
            for (const [modelId, model] of Object.entries(provider.modelDetails || {})) {
              const m = model as any;
              if (!m.enabled) continue;
              if (compatibleTypes.includes(m.type)) {
                allModels.push({
                  id: modelId,
                  name: m.name,
                  provider: provider.name,
                  type: m.type,
                  capabilities: m.capabilities || [],
                  parameters: m.parameters?.reduce((acc: any, p: any) => {
                    acc[p.key] = p.default;
                    return acc;
                  }, {}) || {},
                  enabled: true,
                });
              }
            }
          }
          setModels(allModels);
        }
      } catch (e) {
        console.error('Failed to fetch models', e);
        // Fallback: use static model list
        setModels(getFallbackModels(compatibleTypes));
      }
      setLoading(false);
    };
    fetchModels();
  }, [nodeType]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (model: ModelOption) => {
    onSelect(model.id, model);
    setIsOpen(false);
  };

  const color = TYPE_COLORS[compatibleTypes[0]] || 'violet';

  if (compact) {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => !loading && setIsOpen(!isOpen)}
          className={`w-full flex items-center gap-1.5 px-2 py-1 rounded text-[11px] transition-colors ${
            selectedModel
              ? `bg-${color}-500/10 text-${color}-400`
              : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300'
          }`}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Brain className="w-3 h-3 shrink-0" />
          )}
          <span className="truncate flex-1 text-left">
            {loading ? '加载中...' : selectedModel?.name || '选择模型'}
          </span>
          {!loading && <ChevronDown className="w-2.5 h-2.5 shrink-0 opacity-50" />}
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-50 py-1 max-h-48 overflow-y-auto">
            {models.length === 0 ? (
              <p className="px-3 py-2 text-[10px] text-zinc-500">无可用模型</p>
            ) : (
              models.map((model) => (
                <button
                  key={model.id}
                  onClick={() => handleSelect(model)}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-zinc-700 transition-colors ${
                    selectedModelId === model.id ? 'bg-zinc-700/50' : ''
                  }`}
                >
                  <CheckCircle2 className={`w-3 h-3 ${
                    selectedModelId === model.id ? `text-${color}-400` : 'text-transparent'
                  }`} />
                  <div className="min-w-0 flex-1">
                    <span className="text-xs text-zinc-300 truncate block">{model.name}</span>
                    <span className="text-[9px] text-zinc-500">{model.provider}</span>
                  </div>
                </button>
              ))
            )}
            {showDashboardLink && (
              <button
                onClick={() => { router.push('/dashboard?tab=providers'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left border-t border-zinc-700 text-[10px] text-violet-400 hover:bg-zinc-700"
              >
                <Settings className="w-3 h-3" />
                管理提供商
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // Full mode (for property panel)
  return (
    <div className="space-y-2" ref={dropdownRef}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-500">AI 模型</span>
        {showDashboardLink && (
          <button
            onClick={() => router.push('/dashboard?tab=models')}
            className="text-[10px] text-violet-500 hover:text-violet-400 flex items-center gap-1"
          >
            <Settings className="w-3 h-3" /> 管理
          </button>
        )}
      </div>

      <div className="relative">
        <button
          onClick={() => !loading && setIsOpen(!isOpen)}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-colors ${
            isOpen
              ? 'border-violet-500/50 bg-violet-500/5'
              : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-600'
          }`}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 text-zinc-500 animate-spin" />
          ) : selectedModel ? (
            <Brain className={`w-4 h-4 text-${color}-400`} />
          ) : (
            <Brain className="w-4 h-4 text-zinc-500" />
          )}
          <div className="flex-1 text-left">
            {loading ? (
              <span className="text-xs text-zinc-500">加载中...</span>
            ) : selectedModel ? (
              <>
                <span className="text-xs font-medium text-zinc-200">{selectedModel.name}</span>
                <span className="text-[10px] text-zinc-500 ml-2">{selectedModel.provider}</span>
              </>
            ) : (
              <span className="text-xs text-zinc-500">选择模型</span>
            )}
          </div>
          {!loading && <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />}
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl z-50 py-2 max-h-72 overflow-y-auto">
            {/* Compatible model types indicator */}
            <div className="px-3 pb-2 border-b border-zinc-700/50 mb-1">
              <p className="text-[10px] text-zinc-600">兼容模型类型: {compatibleTypes.map(t => TYPE_LABELS[t] || t).join(', ')}</p>
            </div>

            {models.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <Server className="w-6 h-6 text-zinc-700 mx-auto mb-2" />
                <p className="text-xs text-zinc-500">暂无可用模型</p>
                <button
                  onClick={() => { router.push('/dashboard?tab=providers'); setIsOpen(false); }}
                  className="text-[10px] text-violet-500 hover:text-violet-400 mt-1"
                >
                  配置提供商 →
                </button>
              </div>
            ) : (
              <>
                {models.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => handleSelect(model)}
                    className={`w-full flex items-start gap-3 px-3 py-2.5 text-left hover:bg-zinc-700/50 transition-colors ${
                      selectedModelId === model.id ? 'bg-zinc-700/30' : ''
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedModelId === model.id
                        ? `bg-${color}-500/10`
                        : 'bg-zinc-800'
                    }`}>
                      <Brain className={`w-3.5 h-3.5 ${
                        selectedModelId === model.id ? `text-${color}-400` : 'text-zinc-500'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-zinc-300">{model.name}</span>
                        <span className="text-[9px] px-1 py-0.5 rounded bg-zinc-800 text-zinc-500">
                          {TYPE_LABELS[model.type] || model.type}
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{model.provider}</p>
                      {/* Capabilities preview */}
                      {model.capabilities.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {model.capabilities.slice(0, 3).map((cap) => (
                            <span key={cap} className="text-[8px] px-1 py-0.5 rounded bg-zinc-800/80 text-zinc-500">
                              {cap.replace(/-/g, ' ')}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {selectedModelId === model.id && (
                      <CheckCircle2 className={`w-4 h-4 text-${color}-400 shrink-0 mt-1`} />
                    )}
                  </button>
                ))}
              </>
            )}

            {/* Dashboard link */}
            <div className="border-t border-zinc-700/50 mt-1 pt-1 px-2">
              <button
                onClick={() => { router.push('/dashboard?tab=providers'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] text-violet-400 hover:bg-zinc-700 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                在管理后台配置更多模型
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Selected model status */}
      {selectedModel && !isOpen && (
        <div className="flex items-center gap-2 text-[10px] text-zinc-500">
          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
          <span>{selectedModel.provider}</span>
          <span className="text-zinc-700">·</span>
          <span>{selectedModel.capabilities.length} 项能力</span>
        </div>
      )}
    </div>
  );
}

/** Fallback models when API is unavailable */
function getFallbackModels(types: string[]): ModelOption[] {
  const allFallback: Record<string, ModelOption> = {
    // ── Text Models ──
    'gvlm-3.1': {
      id: 'gvlm-3.1', name: 'GVLM 3.1', provider: 'LibLib AI',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'qwen-max': {
      id: 'qwen-max', name: 'Qwen Max', provider: '通义千问 (Alibaba)',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish', 'long-context'],
      parameters: { temperature: 0.7, maxTokens: 8192 }, enabled: true,
    },
    'qwen-plus': {
      id: 'qwen-plus', name: 'Qwen Plus', provider: '通义千问 (Alibaba)',
      type: 'text', capabilities: ['script-generation', 'dialogue', 'polish'],
      parameters: { temperature: 0.7, maxTokens: 4096 }, enabled: true,
    },
    'qwen-turbo': {
      id: 'qwen-turbo', name: 'Qwen Turbo', provider: '通义千问 (Alibaba)',
      type: 'text', capabilities: ['script-generation', 'fast-response'],
      parameters: { temperature: 0.7, maxTokens: 2048 }, enabled: true,
    },
    'qwen2.5-72b': {
      id: 'qwen2.5-72b', name: 'Qwen2.5 72B', provider: '通义千问 (Alibaba)',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'reasoning', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'deepseek-v4': {
      id: 'deepseek-v4', name: 'DeepSeek V4', provider: 'DeepSeek (深度求索)',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'reasoning', 'long-context'],
      parameters: { temperature: 0.7, maxTokens: 8192 }, enabled: true,
    },
    'deepseek-r1': {
      id: 'deepseek-r1', name: 'DeepSeek R1', provider: 'DeepSeek (深度求索)',
      type: 'text', capabilities: ['script-generation', 'reasoning', 'scene-description', 'polish'],
      parameters: { temperature: 0.6, maxTokens: 4096 }, enabled: true,
    },
    'deepseek-coder-v2': {
      id: 'deepseek-coder-v2', name: 'DeepSeek Coder V2', provider: 'DeepSeek (深度求索)',
      type: 'text', capabilities: ['code-generation', 'script-format', 'polish'],
      parameters: { temperature: 0.6, maxTokens: 4096 }, enabled: true,
    },
    'kimi-k2': {
      id: 'kimi-k2', name: 'Kimi K2', provider: '月之暗面 (Moonshot)',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'long-context', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 8192 }, enabled: true,
    },
    'kimi-k1.5-thinking': {
      id: 'kimi-k1.5-thinking', name: 'Kimi K1.5 Thinking', provider: '月之暗面 (Moonshot)',
      type: 'text', capabilities: ['script-generation', 'reasoning', 'scene-description'],
      parameters: { temperature: 0.7, maxTokens: 4096 }, enabled: true,
    },
    'kimi-flash': {
      id: 'kimi-flash', name: 'Kimi Flash', provider: '月之暗面 (Moonshot)',
      type: 'text', capabilities: ['script-generation', 'fast-response', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 2048 }, enabled: true,
    },
    'gemini-2.0-flash': {
      id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', provider: 'Google',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'fast-response', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'gemini-2.0-pro': {
      id: 'gemini-2.0-pro', name: 'Gemini 2.0 Pro', provider: 'Google',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'reasoning', 'long-context', 'polish'],
      parameters: { temperature: 0.7, maxTokens: 8192 }, enabled: true,
    },
    'gemini-1.5-pro': {
      id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'Google',
      type: 'text', capabilities: ['script-generation', 'dialogue', 'long-context'],
      parameters: { temperature: 0.7, maxTokens: 4096 }, enabled: true,
    },
    'gpt-4o': {
      id: 'gpt-4o', name: 'GPT-4o', provider: 'OpenAI',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'reasoning', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'gpt-4o-mini': {
      id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI',
      type: 'text', capabilities: ['script-generation', 'dialogue', 'polish', 'fast-response'],
      parameters: { temperature: 0.8, maxTokens: 2048 }, enabled: true,
    },
    'gpt-4-turbo': {
      id: 'gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'bigbanana-70b': {
      id: 'bigbanana-70b', name: 'Big Banana 70B', provider: '大香蕉 AI',
      type: 'text', capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'haima-13b': {
      id: 'haima-13b', name: '快乐马 Haima 13B', provider: '快乐马 AI',
      type: 'text', capabilities: ['script-generation', 'dialogue', 'polish'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },
    'doubao-pro': {
      id: 'doubao-pro', name: '豆包 Pro', provider: '火山引擎 (ByteDance)',
      type: 'text', capabilities: ['script-generation', 'dialogue', 'polish', 'long-context'],
      parameters: { temperature: 0.8, maxTokens: 4096 }, enabled: true,
    },

    // ── Image Models ──
    'lib-nano-pro': {
      id: 'lib-nano-pro', name: 'Lib Nano Pro', provider: 'LibLib AI',
      type: 'image', capabilities: ['text-to-image', 'image-to-image', 'upscale', 'outpaint'],
      parameters: { resolution: '2K', aspectRatio: '16:9' }, enabled: true,
    },
    'lib-nano': {
      id: 'lib-nano', name: 'Lib Nano', provider: 'LibLib AI',
      type: 'image', capabilities: ['text-to-image'],
      parameters: { resolution: '1K', aspectRatio: '1:1' }, enabled: true,
    },
    'jimeng-2.0': {
      id: 'jimeng-2.0', name: '即梦 Jimeng 2.0', provider: '火山引擎 (ByteDance)',
      type: 'image', capabilities: ['text-to-image', 'image-to-image', 'style-transfer'],
      parameters: { resolution: '1K', aspectRatio: '1:1' }, enabled: true,
    },

    // ── Video Models ──
    'seedance-2.0': {
      id: 'seedance-2.0', name: 'Seedance 2.0 VIP', provider: 'LibLib AI',
      type: 'video', capabilities: ['text-to-video', 'image-to-video'],
      parameters: { resolution: '720P', duration: '5', fps: '24' }, enabled: true,
    },
    'kling-3.0': {
      id: 'kling-3.0', name: '可灵 3.0', provider: '可灵 AI',
      type: 'video', capabilities: ['text-to-video', 'image-to-video'],
      parameters: { resolution: '720P', duration: '5' }, enabled: true,
    },

    // ── Audio Models ──
    'lib-tts-1': {
      id: 'lib-tts-1', name: 'Lib TTS', provider: 'LibLib AI',
      type: 'audio', capabilities: ['text-to-speech', 'voice-clone', 'emotion'],
      parameters: { voice: '温柔女声', speed: 1.0 }, enabled: true,
    },
    'fish-speech-1.5': {
      id: 'fish-speech-1.5', name: 'Fish Speech 1.5', provider: 'Fish Speech',
      type: 'audio', capabilities: ['text-to-speech', 'voice-clone'],
      parameters: { voice: '默认', speed: 1.0 }, enabled: true,
    },
  };

  return Object.values(allFallback).filter((m) => types.includes(m.type));
}
