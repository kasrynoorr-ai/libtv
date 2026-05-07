'use client';

import React, { useState, useCallback, useEffect } from 'react';
import {
  Sparkles,
  Loader2,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  WandSparkles,
  Copy,
  Check,
} from 'lucide-react';
import { AVAILABLE_MODELS, type AIModel, type ModelParameter } from '@/types/models';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { generate } from '@/lib/generation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import type { NodeType } from '@/types/canvas';

interface NodeGenerationPanelProps {
  nodeId: string;
  nodeType: NodeType;
}

/** Models available per node type — matching the LeftSidebar model assignments */
const NODE_TYPE_MODEL_IDS: Record<string, string[]> = {
  text: ['gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o'],
  script: ['gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o'],
  image: ['lib-nano-pro', 'lib-nano', 'jimeng-2.0'],
  video: ['seedance-2.0', 'kling-3.0'],
  audio: ['lib-tts-1', 'fish-speech-1.5'],
  video_composite: ['seedance-2.0'],
};

export function NodeGenerationPanel({ nodeId, nodeType }: NodeGenerationPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [paramValues, setParamValues] = useState<Record<string, any>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [output, setOutput] = useState('');
  const [outputUrl, setOutputUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const nodeData = useCanvasStore((s) => s.nodes.find((n) => n.id === nodeId)?.data);

  const availableModelIds = NODE_TYPE_MODEL_IDS[nodeType] || NODE_TYPE_MODEL_IDS.text!;
  const availableModels = availableModelIds
    .map((id) => AVAILABLE_MODELS.find((m) => m.id === id))
    .filter(Boolean) as AIModel[];

  const selectedModel = availableModels.find((m) => m.id === selectedModelId);

  // Rehydrate from node data on mount
  useEffect(() => {
    if (nodeData?.aiPrompt && !prompt) setPrompt(nodeData.aiPrompt);
    if (nodeData?.aiModelId && !selectedModelId) setSelectedModelId(nodeData.aiModelId);
    if (nodeData?.generatedContent && !output) {
      setOutput(nodeData.generatedContent);
      setExpanded(true);
    }
    if (nodeData?.generatedUrl && !outputUrl) {
      setOutputUrl(nodeData.generatedUrl);
      setExpanded(true);
    }
  }, []);

  const getParamValue = useCallback(
    (param: ModelParameter): any => {
      return paramValues[param.key] !== undefined ? paramValues[param.key] : param.default;
    },
    [paramValues]
  );

  const handleParamChange = useCallback((key: string, value: any) => {
    setParamValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleModelChange = useCallback((modelId: string) => {
    setSelectedModelId(modelId);
    setParamValues({});
    setError('');
  }, []);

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
    setOutput('');
    setOutputUrl('');

    updateNodeData(nodeId, {
      status: 'generating',
      aiPrompt: prompt,
      aiModelId: selectedModelId,
      aiParams: paramValues,
    });

    try {
      const result = await generate({
        prompt,
        modelId: selectedModelId,
        type: selectedModel?.type as any,
        params: paramValues,
      });

      if (result.success) {
        const content = result.data?.content || '';
        const url = result.data?.url || '';
        setOutput(content);
        setOutputUrl(url);
        updateNodeData(nodeId, {
          status: 'completed',
          generatedContent: content,
          generatedUrl: url,
          updatedAt: Date.now(),
        });
      } else {
        throw new Error(result.error || '生成失败');
      }
    } catch (err: any) {
      const msg = err.message || '生成失败，请重试';
      setError(msg);
      updateNodeData(nodeId, { status: 'error', error: msg });
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, selectedModelId, selectedModel, paramValues, nodeId, updateNodeData]);

  const handleCopy = useCallback(async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }, [output]);

  const placeholderText = getPromptPlaceholder(nodeType);
  const canGenerate = prompt.trim().length > 0 && selectedModelId.length > 0 && !isGenerating;

  return (
    <div className="border-t border-zinc-800/50">
      {/* ── Toggle header ─────────────────────────────────────── */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-zinc-800/30 transition-colors group"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
        )}
        <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
        <span className="text-xs font-medium text-zinc-400 group-hover:text-zinc-300">
          AI 生成
        </span>
        {isGenerating && (
          <Loader2 className="w-3 h-3 animate-spin text-violet-400 ml-auto shrink-0" />
        )}
        {output && !isGenerating && (
          <CheckCircle2 className="w-3 h-3 text-emerald-500 ml-auto shrink-0" />
        )}
      </button>

      {/* ── Expanded panel ────────────────────────────────────── */}
      {expanded && (
        <div className="px-3 pb-3 space-y-2.5">
          {/* Model selector */}
          <div>
            <label className="text-[10px] text-zinc-600 mb-1 block">AI 模型</label>
            <Select value={selectedModelId} onValueChange={handleModelChange}>
              <SelectTrigger className="h-8 text-xs bg-zinc-800 border-zinc-700">
                <SelectValue placeholder="选择模型" />
              </SelectTrigger>
              <SelectContent>
                {availableModels.map((model) => (
                  <SelectItem key={model.id} value={model.id} className="text-xs">
                    <span className="flex items-center gap-2">
                      {model.name}
                      {model.isBeta && (
                        <span className="text-[9px] text-amber-400 font-medium">Beta</span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Parameter controls */}
          {selectedModel && selectedModel.parameters.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] text-zinc-600 block">参数设置</span>
              {selectedModel.parameters.map((param) => (
                <div key={param.key}>
                  {param.type === 'slider' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-zinc-500">{param.label}</span>
                        <span className="text-[10px] text-zinc-400 font-mono">
                          {getParamValue(param)}
                          {param.key === 'temperature'
                            ? ''
                            : param.key === 'speed'
                              ? 'x'
                              : ''}
                        </span>
                      </div>
                      <Slider
                        min={param.min ?? 0}
                        max={param.max ?? 100}
                        step={param.step ?? 1}
                        value={[getParamValue(param)]}
                        onValueChange={([v]: number[]) => handleParamChange(param.key, v)}
                      />
                    </div>
                  )}
                  {param.type === 'select' && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-zinc-500 shrink-0">{param.label}</span>
                      <Select
                        value={String(getParamValue(param))}
                        onValueChange={(v: string) => handleParamChange(param.key, v)}
                      >
                        <SelectTrigger className="h-7 text-[10px] bg-zinc-800 border-zinc-700 max-w-[120px]">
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
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Prompt input */}
          <div>
            <label className="text-[10px] text-zinc-600 mb-1 block">提示词</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={placeholderText}
              rows={3}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg text-xs text-zinc-300 p-2.5 resize-none outline-none focus:border-violet-500/50 transition-colors placeholder:text-zinc-600"
            />
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs font-medium text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <WandSparkles className="w-3.5 h-3.5" />
                开始生成
              </>
            )}
          </button>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-1.5 text-[10px] text-red-400 bg-red-500/10 rounded-lg px-2.5 py-1.5">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {error}
            </div>
          )}

          {/* Text output */}
          {output && (
            <div className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-zinc-700/50">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span className="text-[10px] text-zinc-500">生成结果</span>
                </div>
                <button
                  onClick={handleCopy}
                  className="p-1 hover:bg-zinc-700 rounded transition-colors"
                  title="复制"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-zinc-500" />
                  )}
                </button>
              </div>
              <pre className="text-[11px] text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed max-h-36 overflow-y-auto p-2.5">
                {output}
              </pre>
            </div>
          )}

          {/* Media output */}
          {outputUrl && (
            <div className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg overflow-hidden">
              {nodeType === 'image' && (
                <img src={outputUrl} alt="generated" className="w-full h-auto" />
              )}
              {nodeType === 'video' && (
                <video src={outputUrl} controls className="w-full h-auto" />
              )}
              {nodeType === 'audio' && (
                <audio src={outputUrl} controls className="w-full px-2 py-3" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getPromptPlaceholder(type: NodeType): string {
  switch (type) {
    case 'text':
      return '输入文本生成提示词，如：写一篇关于人工智能的介绍...';
    case 'script':
      return '输入剧本生成提示词，如：一个发生在未来的科幻故事，主角是一名AI科学家...';
    case 'image':
      return '输入图片描述，如：夕阳下的城市天际线，赛博朋克风格...';
    case 'video':
      return '输入视频描述，如：一只猫在草地上追逐蝴蝶...';
    case 'audio':
      return '输入需要配音或生成的文本内容...';
    default:
      return '输入提示词...';
  }
}
