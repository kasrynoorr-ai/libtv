'use client';

import React, { useState, useCallback, useMemo } from 'react';
import {
  Loader2,
  ArrowUp,
  Languages,
  Settings2,
  CheckCircle2,
  AlertCircle,
  Minus,
  Plus,
  Cloud,
  Cpu,
  Clock,
} from 'lucide-react';
import { AVAILABLE_MODELS, type AIModel } from '@/types/models';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { useModelStore } from '@/stores/useModelStore';
import { generate } from '@/lib/generation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { NodeType } from '@/types/canvas';

interface NodeActionBarProps {
  nodeId: string;
  nodeType: NodeType;
}

const NODE_TYPE_MODEL_IDS: Record<string, string[]> = {
  text: [
    'gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o',
    'ollama-llama3.1', 'ollama-qwen2.5', 'ollama-qwen2.5-coder', 'ollama-deepseek-coder-v2',
    'ollama-deepseek-r1', 'ollama-gemma4', 'ollama-gemma-4-31b', 'ollama-gemma-4-31b-jang', 'ollama-mistral', 'ollama-gemma2', 'ollama-phi4',
  ],
  script: [
    'gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o',
    'ollama-llama3.1', 'ollama-qwen2.5', 'ollama-qwen2.5-coder', 'ollama-deepseek-coder-v2', 'ollama-deepseek-r1', 'ollama-gemma4', 'ollama-gemma-4-31b', 'ollama-gemma-4-31b-jang',
  ],
  image: ['lib-nano-pro', 'lib-nano', 'jimeng-2.0'],
  video: ['seedance-2.0', 'kling-3.0'],
  audio: ['lib-tts-1', 'fish-speech-1.5'],
  video_composite: ['seedance-2.0'],
};

const ASPECT_RATIOS = [
  { label: '1:1', value: '1:1' },
  { label: '16:9', value: '16:9' },
  { label: '9:16', value: '9:16' },
  { label: '4:3', value: '4:3' },
  { label: '3:4', value: '3:4' },
];

const DURATIONS = [
  { label: '5s', value: '5' },
  { label: '10s', value: '10' },
  { label: '15s', value: '15' },
  { label: '30s', value: '30' },
];

export function NodeActionBar({ nodeId, nodeType }: NodeActionBarProps) {
  const [prompt, setPrompt] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState('5');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [batchCount, setBatchCount] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [temperature, setTemperature] = useState(0.8);

  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const nodeData = useCanvasStore((s) => s.nodes.find((n) => n.id === nodeId)?.data);
  const provider = useModelStore((s) => s.provider);
  const toggleProvider = useModelStore((s) => s.toggleProvider);

  const availableModelIds = NODE_TYPE_MODEL_IDS[nodeType] || NODE_TYPE_MODEL_IDS.text!;

  // Filter models by provider mode.
  // For node types with NO ollama models (image/video/audio), always show cloud models
  // regardless of the provider toggle.
  const hasOllamaModels = availableModelIds.some((id) => id.startsWith('ollama-'));
  const filteredModelIds = useMemo(() => {
    return availableModelIds.filter((id) => {
      // If this node type has no ollama models, show all models always
      if (!hasOllamaModels) return true;
      // Otherwise filter by provider toggle
      if (provider === 'ollama') return id.startsWith('ollama-');
      return !id.startsWith('ollama-');
    });
  }, [availableModelIds, provider, hasOllamaModels]);

  const availableModels = filteredModelIds
    .map((id) => AVAILABLE_MODELS.find((m) => m.id === id))
    .filter(Boolean) as AIModel[];

  const selectedModel = availableModels.find((m) => m.id === selectedModelId);
  const hasAspectRatio = nodeType === 'image' || nodeType === 'video';
  const hasDuration = nodeType === 'video';

  // Handle translation
  const handleTranslate = useCallback(async () => {
    if (!prompt.trim()) return;
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: prompt, source: 'auto', target: 'en' }),
      });
      const data = await res.json();
      if (data.translated) setPrompt(data.translated);
    } catch {
      try {
        // Fallback: use browser built-in translation
        const encoded = encodeURIComponent(prompt);
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encoded}`,
          { mode: 'cors' }
        );
        const data = await res.json();
        if (data?.[0]?.[0]?.[0]) setPrompt(data[0][0][0]);
      } catch {
        // Translation unavailable
      }
    }
  }, [prompt]);

  // Handle generate
  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      setError('请输入提示词');
      return;
    }
    if (!selectedModelId) {
      setError('请选择 AI 模型');
      return;
    }

    setIsGenerating(true);
    setError('');
    setResult('');
    setResultUrl('');

    updateNodeData(nodeId, {
      status: 'generating',
      prompt,
      modelId: selectedModelId,
    });

    try {
      const genResult = await generate({
        prompt,
        modelId: selectedModelId,
        type: selectedModel?.type as any,
        params: {
          aspectRatio: hasAspectRatio ? aspectRatio : undefined,
          duration: hasDuration ? duration : undefined,
          batchCount,
          temperature,
        },
      });

      if (genResult.success) {
        const content = genResult.data?.content || '';
        const url = genResult.data?.url || '';
        setResult(content);
        setResultUrl(url);
        updateNodeData(nodeId, {
          status: 'completed',
          generatedContent: content,
          generatedUrl: url,
          updatedAt: Date.now(),
        });
      } else {
        throw new Error(genResult.error || '生成失败');
      }
    } catch (err: any) {
      const msg = err.message || '生成失败';
      setError(msg);
      updateNodeData(nodeId, { status: 'error', error: msg });
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, selectedModelId, selectedModel, hasAspectRatio, aspectRatio, hasDuration, duration, batchCount, temperature, nodeId, updateNodeData]);

  // Rehydrate from node data
  React.useEffect(() => {
    if (nodeData?.prompt && !prompt) setPrompt(nodeData.prompt);
    if (nodeData?.modelId && !selectedModelId) setSelectedModelId(nodeData.modelId);
    if (nodeData?.generatedContent && !result) setResult(nodeData.generatedContent);
    if (nodeData?.generatedUrl && !resultUrl) setResultUrl(nodeData.generatedUrl);
  }, []);

  // Reset selected model when provider toggles and current model isn't in filtered list
  // (the guard condition prevents infinite loops — once model is set to a valid value,
  //  the effect becomes a no-op)
  React.useEffect(() => {
    if (selectedModelId && filteredModelIds.length > 0 && !filteredModelIds.includes(selectedModelId)) {
      setSelectedModelId(filteredModelIds[0] || '');
    }
  }, [provider, filteredModelIds, selectedModelId]);

  const getPlaceholder = () => {
    switch (nodeType) {
      case 'text': return '输入文本内容...';
      case 'script': return '描述剧本内容...';
      case 'image': return '描述画面内容...';
      case 'video': return '描述视频内容...';
      case 'audio': return '输入配音文本...';
      default: return '输入提示词...';
    }
  };

  return (
    <div className="border-t border-zinc-800/50 bg-zinc-900/40">
      {/* ── Prompt Input Row ─────────────────────────────── */}
      <div className="px-2 pt-1.5 pb-1">
        <div className="flex items-end gap-2">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={getPlaceholder()}
            rows={1}
            className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg text-xs text-zinc-300 px-2.5 py-2 resize-none outline-none focus:border-violet-500/50 transition-colors placeholder:text-zinc-600 min-h-[34px] max-h-[80px] leading-relaxed"
            onInput={(e) => {
              // Auto-resize
              const el = e.currentTarget;
              el.style.height = 'auto';
              el.style.height = Math.min(el.scrollHeight, 80) + 'px';
            }}
          />
          {isGenerating ? (
            <div className="w-[34px] h-[34px] rounded-lg bg-violet-600 flex items-center justify-center shrink-0">
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            </div>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || !selectedModelId}
              className="w-[34px] h-[34px] rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center shrink-0"
              title="生成"
            >
              <ArrowUp className="w-4 h-4 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* ── Controls Row ────────────────────────────────── */}
      <div className="flex items-center gap-1.5 px-2 pb-1.5 flex-wrap">
        {/* Model selector */}
        <Select value={selectedModelId} onValueChange={setSelectedModelId}>
          <SelectTrigger className="h-6 text-[10px] bg-zinc-800 border-zinc-700 w-auto min-w-[70px] max-w-[110px]">
            <SelectValue placeholder="模型" />
          </SelectTrigger>
          <SelectContent>
            {availableModels.length === 0 ? (
              <div className="px-2 py-3 text-[10px] text-zinc-500 text-center">
                {provider === 'ollama' ? '未检测到本地模型' : '暂无可用模型'}
              </div>
            ) : (
              availableModels.map((model) => (
                <SelectItem key={model.id} value={model.id} className="text-[10px]">
                  {model.name}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>

        {/* CC Switch: Cloud ↔ Ollama toggle */}
        <button
          onClick={toggleProvider}
          className={`h-6 px-1.5 rounded-md border transition-colors flex items-center gap-1 ${
            provider === 'cloud'
              ? 'bg-sky-500/20 border-sky-500/30'
              : 'bg-emerald-500/20 border-emerald-500/30'
          }`}
          title={provider === 'cloud' ? '切换为本地模型' : '切换为云端模型'}
        >
          {provider === 'cloud' ? (
            <Cloud className="w-3 h-3 text-sky-400" />
          ) : (
            <Cpu className="w-3 h-3 text-emerald-400" />
          )}
          <span className={`text-[9px] ${provider === 'cloud' ? 'text-sky-400' : 'text-emerald-400'}`}>
            {provider === 'cloud' ? '云端' : '本地'}
          </span>
        </button>

        {/* Aspect Ratio - for image/video */}
        {hasAspectRatio && (
          <Select value={aspectRatio} onValueChange={setAspectRatio}>
            <SelectTrigger className="h-6 text-[10px] bg-zinc-800 border-zinc-700 w-[60px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ASPECT_RATIOS.map((ratio) => (
                <SelectItem key={ratio.value} value={ratio.value} className="text-[10px]">
                  {ratio.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* Duration - for video only */}
        {hasDuration && (
          <div className="flex items-center gap-1 bg-zinc-800 border border-zinc-700 rounded-md h-6 px-1.5">
            <Clock className="w-2.5 h-2.5 text-zinc-500 shrink-0" />
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="bg-transparent text-[10px] text-zinc-300 outline-none w-10 cursor-pointer"
            >
              {DURATIONS.map((d) => (
                <option key={d.value} value={d.value} className="bg-zinc-800">
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex-1" />

        {/* Translate button */}
        <button
          onClick={handleTranslate}
          className="h-6 px-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 transition-colors flex items-center gap-1"
          title="翻译提示词为英文"
        >
          <Languages className="w-3 h-3 text-zinc-400" />
          <span className="text-[9px] text-zinc-400 hidden sm:inline">翻译</span>
        </button>

        {/* Advanced settings */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`h-6 px-1.5 rounded-md border transition-colors flex items-center gap-1 ${
            showAdvanced
              ? 'bg-violet-500/20 border-violet-500/30'
              : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
          }`}
          title="高级设置"
        >
          <Settings2
            className={`w-3 h-3 ${showAdvanced ? 'text-violet-400' : 'text-zinc-400'}`}
          />
          <span
            className={`text-[9px] ${showAdvanced ? 'text-violet-400' : 'text-zinc-400'} hidden sm:inline`}
          >
            高级
          </span>
        </button>

        {/* Batch count */}
        <div className="flex items-center gap-0.5 bg-zinc-800 rounded-md h-6 border border-zinc-700 px-1.5">
          <button
            onClick={() => setBatchCount(Math.max(1, batchCount - 1))}
            className="text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <Minus className="w-2.5 h-2.5" />
          </button>
          <span className="text-[9px] text-zinc-400 min-w-[10px] text-center font-mono">
            {batchCount}
          </span>
          <button
            onClick={() => setBatchCount(Math.min(4, batchCount + 1))}
            className="text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <Plus className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* ── Advanced Settings Panel ──────────────────────── */}
      {showAdvanced && (
        <div className="px-3 py-2 border-t border-zinc-800/50 space-y-2">
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-zinc-500 w-16 shrink-0">创造性</span>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="flex-1 accent-violet-500 h-1 max-w-[120px]"
            />
            <span className="text-[10px] text-zinc-400 font-mono w-6 text-right">
              {temperature.toFixed(1)}
            </span>
          </div>
          {selectedModel?.parameters?.map((param) => (
            <div key={param.key} className="flex items-center gap-3">
              <span className="text-[10px] text-zinc-500 w-16 shrink-0">{param.label}</span>
              {param.type === 'slider' && (
                <>
                  <input
                    type="range"
                    min={param.min ?? 0}
                    max={param.max ?? 100}
                    step={param.step ?? 1}
                    defaultValue={param.default as number}
                    className="flex-1 accent-violet-500 h-1 max-w-[120px]"
                  />
                  <span className="text-[10px] text-zinc-400 font-mono w-6 text-right">
                    {param.default}
                  </span>
                </>
              )}
              {param.type === 'select' && (
                <Select defaultValue={String(param.default)}>
                  <SelectTrigger className="h-6 text-[10px] bg-zinc-800 border-zinc-700 max-w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(param.options || []).map((opt) => (
                      <SelectItem key={opt} value={opt} className="text-[10px]">
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Error ────────────────────────────────────────── */}
      {error && (
        <div className="px-3 pb-1.5">
          <div className="flex items-center gap-1 text-[10px] text-red-400 bg-red-500/10 rounded px-2 py-1">
            <AlertCircle className="w-2.5 h-2.5 shrink-0" />
            {error}
          </div>
        </div>
      )}

      {/* ── Result ───────────────────────────────────────── */}
      {(result || resultUrl) && (
        <div className="border-t border-zinc-800/50 px-3 py-1.5">
          <div className="flex items-center gap-1.5 mb-1">
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
            <span className="text-[9px] text-zinc-500">生成完毕</span>
          </div>
          {result && (
            <pre className="text-[10px] text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed max-h-20 overflow-y-auto">
              {result}
            </pre>
          )}
          {resultUrl && (
            <div className="mt-1 rounded-lg overflow-hidden max-h-28">
              {nodeType === 'image' && (
                <img src={resultUrl} alt="result" className="w-full h-auto object-contain max-h-28" />
              )}
              {nodeType === 'video' && (
                <video src={resultUrl} controls className="w-full max-h-28" />
              )}
              {nodeType === 'audio' && (
                <audio src={resultUrl} controls className="w-full" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
