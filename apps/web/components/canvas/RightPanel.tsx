'use client';

import React, { useState, useCallback } from 'react';
import {
  X,
  Type,
  Image as ImageIcon,
  Video,
  Music,
  Code,
  WandSparkles,
  Loader2,
  ArrowUp,
  Languages,
  Settings2,
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { AVAILABLE_MODELS, type AIModel } from '@/types/models';
import { generate } from '@/lib/generation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { NodeType } from '@/types/canvas';

const NODE_TYPE_MODEL_IDS: Record<string, string[]> = {
  text: ['gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o'],
  script: ['gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o'],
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

const NODE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  text: Type,
  image: ImageIcon,
  video: Video,
  audio: Music,
  script: Code,
};

const NODE_LABELS: Record<string, string> = {
  text: '文本',
  image: '图片',
  video: '视频',
  audio: '音频',
  script: '脚本',
};

export function RightPanel() {
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const nodes = useCanvasStore((s) => s.nodes);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const edges = useCanvasStore((s) => s.edges);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!selectedNode) return null;

  return (
    <div className="w-72 h-full bg-zinc-900/95 backdrop-blur-xl border-l border-zinc-800 overflow-y-auto flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5">
          {(() => {
            const Icon = NODE_ICONS[selectedNode.type] || Type;
            return <Icon className="w-4 h-4 text-zinc-400" />;
          })()}
          <span className="text-sm font-medium text-zinc-300">
            {NODE_LABELS[selectedNode.type] || selectedNode.type}
          </span>
        </div>
        <button
          onClick={() => selectNode(null)}
          className="p-1 hover:bg-zinc-800 rounded transition-colors"
        >
          <X className="w-4 h-4 text-zinc-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-5">
        {/* Connected to info */}
        <ConnectionInfo nodeId={selectedNode.id} edges={edges} nodes={nodes} />

        {/* Type-specific panel */}
        {selectedNode.type === 'image' && <ImagePanel nodeId={selectedNode.id} />}
        {selectedNode.type === 'video' && <VideoPanel nodeId={selectedNode.id} />}
        {selectedNode.type === 'audio' && <AudioPanel nodeId={selectedNode.id} />}
        {selectedNode.type === 'text' && <TextPanel nodeId={selectedNode.id} />}
        {selectedNode.type === 'script' && <ScriptPanel nodeId={selectedNode.id} />}
      </div>
    </div>
  );
}

/** Shows what the node is connected to/from */
function ConnectionInfo({ nodeId, edges, nodes }: { nodeId: string; edges: any[]; nodes: any[] }) {
  const incoming = edges.filter((e) => e.target === nodeId);
  const outgoing = edges.filter((e) => e.source === nodeId);

  return (
    <div className="space-y-1">
      <h4 className="text-[10px] text-zinc-600 uppercase tracking-wider">连接</h4>
      {incoming.length === 0 && outgoing.length === 0 && (
        <p className="text-[11px] text-zinc-600">未连接</p>
      )}
      {incoming.map((edge) => {
        const srcNode = nodes.find((n) => n.id === edge.source);
        return (
          <p key={edge.id} className="text-[11px] text-zinc-500">
            来自 <span className="text-violet-400">{NODE_LABELS[srcNode?.type] || ''}</span>
          </p>
        );
      })}
      {outgoing.map((edge) => {
        const tgtNode = nodes.find((n) => n.id === edge.target);
        return (
          <p key={edge.id} className="text-[11px] text-zinc-500">
            输出到 <span className="text-cyan-400">{NODE_LABELS[tgtNode?.type] || ''}</span>
          </p>
        );
      })}
    </div>
  );
}

// ─── Image Panel ──────────────────────────────────────────
function ImagePanel({ nodeId }: { nodeId: string }) {
  return (
    <div className="space-y-4">
      <SectionTitle>图片生成设置</SectionTitle>
      <GenerationControls nodeId={nodeId} nodeType="image" showRatio />
    </div>
  );
}

// ─── Video Panel ──────────────────────────────────────────
function VideoPanel({ nodeId }: { nodeId: string }) {
  return (
    <div className="space-y-4">
      <SectionTitle>视频生成设置</SectionTitle>
      <GenerationControls nodeId={nodeId} nodeType="video" showRatio />
    </div>
  );
}

// ─── Audio Panel ──────────────────────────────────────────
function AudioPanel({ nodeId }: { nodeId: string }) {
  return (
    <div className="space-y-4">
      <SectionTitle>音频生成设置</SectionTitle>
      <GenerationControls nodeId={nodeId} nodeType="audio" />
    </div>
  );
}

// ─── Text Panel ───────────────────────────────────────────
function TextPanel({ nodeId }: { nodeId: string }) {
  return (
    <div className="space-y-4">
      <SectionTitle>文本生成设置</SectionTitle>
      <GenerationControls nodeId={nodeId} nodeType="text" />
    </div>
  );
}

// ─── Script Panel ─────────────────────────────────────────
function ScriptPanel({ nodeId }: { nodeId: string }) {
  return (
    <div className="space-y-4">
      <SectionTitle>剧本生成设置</SectionTitle>
      <GenerationControls nodeId={nodeId} nodeType="script" />
    </div>
  );
}

// ─── Shared Generation Controls ───────────────────────────
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="text-[11px] font-medium text-zinc-400">{children}</h4>
  );
}

function GenerationControls({
  nodeId,
  nodeType,
  showRatio,
}: {
  nodeId: string;
  nodeType: NodeType;
  showRatio?: boolean;
}) {
  const [prompt, setPrompt] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [batchCount, setBatchCount] = useState(1);
  const [temperature, setTemperature] = useState(0.8);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [resultUrl, setResultUrl] = useState('');

  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  const availableModelIds = NODE_TYPE_MODEL_IDS[nodeType] || NODE_TYPE_MODEL_IDS.text!;
  const availableModels = availableModelIds
    .map((id) => AVAILABLE_MODELS.find((m) => m.id === id))
    .filter(Boolean) as AIModel[];

  const selectedModel = availableModels.find((m) => m.id === selectedModelId);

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
        const encoded = encodeURIComponent(prompt);
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encoded}`,
          { mode: 'cors' }
        );
        const data = await res.json();
        if (data?.[0]?.[0]?.[0]) setPrompt(data[0][0][0]);
      } catch {}
    }
  }, [prompt]);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) { setError('请输入提示词'); return; }
    if (!selectedModelId) { setError('请选择 AI 模型'); return; }

    setIsGenerating(true);
    setError('');
    setResult('');
    setResultUrl('');
    updateNodeData(nodeId, { status: 'generating', prompt, modelId: selectedModelId });

    try {
      const genResult = await generate({
        prompt,
        modelId: selectedModelId,
        type: selectedModel?.type as any,
        params: { aspectRatio: showRatio ? aspectRatio : undefined, batchCount, temperature },
      });
      if (genResult.success) {
        const content = genResult.data?.content || '';
        const url = genResult.data?.url || '';
        setResult(content);
        setResultUrl(url);
        updateNodeData(nodeId, { status: 'completed', generatedContent: content, generatedUrl: url, updatedAt: Date.now() });
      } else {
        throw new Error(genResult.error || '生成失败');
      }
    } catch (err: any) {
      setError(err.message || '生成失败');
      updateNodeData(nodeId, { status: 'error', error: err.message });
    } finally {
      setIsGenerating(false);
    }
  }, [prompt, selectedModelId, selectedModel, showRatio, aspectRatio, batchCount, temperature, nodeId, updateNodeData]);

  return (
    <div className="space-y-3">
      {/* Model */}
      <div>
        <label className="text-[10px] text-zinc-600 mb-1 block">AI 模型</label>
        <Select value={selectedModelId} onValueChange={setSelectedModelId}>
          <SelectTrigger className="h-8 text-xs bg-zinc-800 border-zinc-700">
            <SelectValue placeholder="选择模型" />
          </SelectTrigger>
          <SelectContent>
            {availableModels.map((model) => (
              <SelectItem key={model.id} value={model.id} className="text-xs">
                {model.name}
                {model.isBeta && <span className="text-[9px] text-amber-400 ml-1">Beta</span>}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Aspect ratio */}
      {showRatio && (
        <div>
          <label className="text-[10px] text-zinc-600 mb-1 block">画面比例</label>
          <div className="flex gap-1.5 flex-wrap">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio.value}
                onClick={() => setAspectRatio(ratio.value)}
                className={`px-2.5 py-1 text-[10px] rounded-md border transition-colors ${
                  aspectRatio === ratio.value
                    ? 'bg-violet-500/20 border-violet-500/40 text-violet-300'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700'
                }`}
              >
                {ratio.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Prompt */}
      <div>
        <label className="text-[10px] text-zinc-600 mb-1 block">提示词</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            nodeType === 'image' ? '描述画面内容...' :
            nodeType === 'video' ? '描述视频内容...' :
            nodeType === 'audio' ? '输入配音文本...' :
            '输入提示词...'
          }
          rows={3}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg text-xs text-zinc-300 p-2.5 resize-none outline-none focus:border-violet-500/50 transition-colors placeholder:text-zinc-600"
        />
      </div>

      {/* Action buttons row */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Translate */}
        <button
          onClick={handleTranslate}
          className="h-7 px-2 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 transition-colors flex items-center gap-1"
        >
          <Languages className="w-3 h-3 text-zinc-400" />
          <span className="text-[10px] text-zinc-400">翻译</span>
        </button>

        {/* Advanced */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`h-7 px-2 rounded-md border transition-colors flex items-center gap-1 ${
            showAdvanced ? 'bg-violet-500/20 border-violet-500/30' : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
          }`}
        >
          <Settings2 className={`w-3 h-3 ${showAdvanced ? 'text-violet-400' : 'text-zinc-400'}`} />
          <span className={`text-[10px] ${showAdvanced ? 'text-violet-400' : 'text-zinc-400'}`}>高级</span>
        </button>

        <div className="flex-1" />

        {/* Batch count */}
        <div className="flex items-center gap-1 bg-zinc-800 rounded-md h-7 border border-zinc-700 px-1.5">
          <button onClick={() => setBatchCount(Math.max(1, batchCount - 1))} className="text-zinc-400 hover:text-zinc-200">
            <Minus className="w-2.5 h-2.5" />
          </button>
          <span className="text-[10px] text-zinc-400 min-w-[12px] text-center font-mono">{batchCount}</span>
          <button onClick={() => setBatchCount(Math.min(4, batchCount + 1))} className="text-zinc-400 hover:text-zinc-200">
            <Plus className="w-2.5 h-2.5" />
          </button>
        </div>

        {/* Generate */}
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !prompt.trim() || !selectedModelId}
          className="h-7 px-3 rounded-md bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5"
        >
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
          ) : (
            <ArrowUp className="w-3.5 h-3.5 text-white" />
          )}
          <span className="text-[10px] text-white font-medium">生成</span>
        </button>
      </div>

      {/* Advanced panel */}
      {showAdvanced && (
        <div className="bg-zinc-800/50 rounded-lg p-3 space-y-2 border border-zinc-700/50">
          <div className="flex items-center gap-3">
            <span className="text-[10px] text-zinc-500 w-12">创造性</span>
            <input
              type="range"
              min="0" max="2" step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className="flex-1 accent-violet-500 h-1"
            />
            <span className="text-[10px] text-zinc-400 font-mono w-6 text-right">{temperature.toFixed(1)}</span>
          </div>
          {selectedModel?.parameters?.map((param) => (
            <div key={param.key} className="flex items-center gap-3">
              <span className="text-[10px] text-zinc-500 w-12 shrink-0">{param.label}</span>
              {param.type === 'slider' && (
                <>
                  <input type="range" min={param.min ?? 0} max={param.max ?? 100} step={param.step ?? 1}
                    defaultValue={param.default as number} className="flex-1 accent-violet-500 h-1" />
                  <span className="text-[10px] text-zinc-400 font-mono w-6 text-right">{param.default}</span>
                </>
              )}
              {param.type === 'select' && (
                <Select defaultValue={String(param.default)}>
                  <SelectTrigger className="h-6 text-[10px] bg-zinc-800 border-zinc-700 max-w-[100px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(param.options || []).map((opt) => (
                      <SelectItem key={opt} value={opt} className="text-[10px]">{opt}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-1.5 text-[10px] text-red-400 bg-red-500/10 rounded-lg px-2.5 py-1.5">
          <AlertCircle className="w-3 h-3 shrink-0" />
          {error}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg overflow-hidden">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-zinc-700/50">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span className="text-[10px] text-zinc-500">生成完毕</span>
          </div>
          <pre className="text-[11px] text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed max-h-36 overflow-y-auto p-2.5">
            {result}
          </pre>
          {resultUrl && (
            <div className="border-t border-zinc-700/50">
              {nodeType === 'image' && <img src={resultUrl} alt="result" className="w-full h-auto" />}
              {nodeType === 'video' && <video src={resultUrl} controls className="w-full" />}
              {nodeType === 'audio' && <audio src={resultUrl} controls className="w-full px-2 py-3" />}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
