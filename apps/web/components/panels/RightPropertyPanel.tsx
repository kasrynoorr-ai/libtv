'use client';

import React, { useCallback, useState } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  X,
  Trash2,
  Copy,
  MousePointer2,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Code,
  Film,
  User,
  Sparkles,
  Loader2,
  ArrowUp,
  Languages,
  Settings2,
  Minus,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { CanvasNode, NodeType } from '@/types/canvas';
import type { AIModel } from '@/types/models';
import { AVAILABLE_MODELS } from '@/types/models';
import { ModelSelector } from '@/components/models/ModelSelector';
import { generate } from '@/lib/generation';

const NODE_ICONS: Record<NodeType, React.ReactNode> = {
  text: <FileText className="w-4 h-4 text-violet-400" />,
  image: <ImageIcon className="w-4 h-4 text-blue-400" />,
  video: <Video className="w-4 h-4 text-pink-400" />,
  audio: <Music className="w-4 h-4 text-emerald-400" />,
  script: <Code className="w-4 h-4 text-orange-400" />,
  video_composite: <Film className="w-4 h-4 text-cyan-400" />,
  character: <User className="w-4 h-4 text-emerald-400" />,
};

const NODE_LABELS: Record<NodeType, string> = {
  text: '文本节点',
  image: '图片节点',
  video: '视频节点',
  audio: '音频节点',
  script: '脚本节点',
  video_composite: '视频合成节点',
  character: '角色节点',
};

const NODE_TYPE_MODEL_IDS: Record<string, string[]> = {
  text: [
    'gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o',
    'ollama-llama3.1', 'ollama-qwen2.5', 'ollama-deepseek-r1', 'ollama-mistral', 'ollama-gemma2', 'ollama-phi4',
  ],
  script: [
    'gvlm-3.1', 'qwen-max', 'deepseek-v4', 'kimi-k2', 'gemini-2.0-flash', 'gpt-4o',
    'ollama-llama3.1', 'ollama-qwen2.5', 'ollama-deepseek-r1',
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

interface RightPropertyPanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function RightPropertyPanel({ isOpen, onToggle }: RightPropertyPanelProps) {
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const nodes = useCanvasStore((s) => s.nodes);
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);
  const deleteNode = useCanvasStore((s) => s.deleteNode);
  const duplicateNode = useCanvasStore((s) => s.duplicateNode);
  const edges = useCanvasStore((s) => s.edges);

  const selectedNode = selectedNodeId
    ? nodes.find((n) => n.id === selectedNodeId) || null
    : null;

  const handleDataChange = useCallback(
    (key: string, value: any) => {
      if (selectedNode) {
        updateNodeData(selectedNode.id, { [key]: value });
      }
    },
    [selectedNode, updateNodeData]
  );

  const handlePositionChange = useCallback(
    (axis: 'x' | 'y', value: string) => {
      if (!selectedNode) return;
      const num = parseInt(value, 10);
      if (isNaN(num)) return;
      updateNodePosition(selectedNode.id, {
        ...selectedNode.position,
        [axis]: num,
      });
    },
    [selectedNode, updateNodePosition]
  );

  if (!isOpen) return null;

  return (
    <aside className="w-[320px] min-w-[320px] h-full bg-[#13131f] border-l border-border flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 border-b border-border shrink-0">
        <h3 className="text-sm font-medium text-foreground">属性</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onToggle}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {!selectedNode ? (
        <EmptyState />
      ) : (
        <ScrollArea className="flex-1 px-4 py-4">
          <NodePropertiesPanel
            node={selectedNode}
            edges={edges}
            nodes={nodes}
            onDataChange={handleDataChange}
            onPositionChange={handlePositionChange}
            onDelete={deleteNode}
            onDuplicate={duplicateNode}
          />
        </ScrollArea>
      )}
    </aside>
  );
}

/** Empty state when no node is selected */
function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
      <MousePointer2 className="w-8 h-8 text-muted-foreground/30 mb-4" />
      <p className="text-sm text-muted-foreground mb-2">请选择一个节点</p>
      <p className="text-xs text-muted-foreground/50 leading-relaxed">
        点击画布上的节点查看和编辑属性
      </p>
      <Separator className="my-6 w-12" />
      <div className="w-full space-y-2">
        <h4 className="text-xs text-muted-foreground/50 uppercase tracking-wider mb-3">
          快捷键
        </h4>
        {[
          { key: 'Space + 拖拽', desc: '平移画布' },
          { key: '滚轮', desc: '缩放画布' },
          { key: 'Delete', desc: '删除选中节点/连线' },
          { key: 'Ctrl+D', desc: '复制选中节点' },
          { key: 'Escape', desc: '取消选中' },
        ].map((shortcut) => (
          <div
            key={shortcut.key}
            className="flex items-center justify-between text-xs"
          >
            <kbd className="px-1.5 py-0.5 bg-secondary rounded text-[10px] text-muted-foreground font-mono">
              {shortcut.key}
            </kbd>
            <span className="text-muted-foreground/60">{shortcut.desc}</span>
          </div>
        ))}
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
      <h5 className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">连接</h5>
      {incoming.length === 0 && outgoing.length === 0 && (
        <p className="text-[11px] text-muted-foreground/50">未连接</p>
      )}
      {incoming.map((edge) => {
        const srcNode = nodes.find((n) => n.id === edge.source);
        return (
          <p key={edge.id} className="text-[11px] text-muted-foreground/60">
            来自 <span className="text-violet-400">{NODE_LABELS[srcNode?.type as NodeType] || ''}</span>
          </p>
        );
      })}
      {outgoing.map((edge) => {
        const tgtNode = nodes.find((n) => n.id === edge.target);
        return (
          <p key={edge.id} className="text-[11px] text-muted-foreground/60">
            输出到 <span className="text-cyan-400">{NODE_LABELS[tgtNode?.type as NodeType] || ''}</span>
          </p>
        );
      })}
    </div>
  );
}

/** Node properties editing panel + generation controls */
function NodePropertiesPanel({
  node,
  edges,
  nodes,
  onDataChange,
  onPositionChange,
  onDelete,
  onDuplicate,
}: {
  node: CanvasNode;
  edges: any[];
  nodes: any[];
  onDataChange: (key: string, value: any) => void;
  onPositionChange: (axis: 'x' | 'y', value: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => CanvasNode | null;
}) {
  return (
    <div className="space-y-5">
      {/* Node Info Header */}
      <div className="flex items-center gap-3 pb-2">
        {NODE_ICONS[node.type]}
        <div>
          <h4 className="text-sm font-medium text-foreground">
            {NODE_LABELS[node.type]}
          </h4>
          <p className="text-[10px] font-mono text-muted-foreground">
            {node.id.slice(0, 8)}
          </p>
        </div>
      </div>

      <Separator />

      {/* Connection Info */}
      <ConnectionInfo nodeId={node.id} edges={edges} nodes={nodes} />

      <Separator />

      {/* Position */}
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          位置
        </h5>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-[10px] text-muted-foreground">X</Label>
            <Input
              type="number"
              value={Math.round(node.position.x)}
              onChange={(e) => onPositionChange('x', e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <div>
            <Label className="text-[10px] text-muted-foreground">Y</Label>
            <Input
              type="number"
              value={Math.round(node.position.y)}
              onChange={(e) => onPositionChange('y', e.target.value)}
              className="h-8 text-xs"
            />
          </div>
        </div>
      </div>

      <Separator />

      {/* Node-specific properties AND generation controls */}
      <NodeTypeSpecificPanel node={node} onDataChange={onDataChange} />

      <Separator />

      {/* Actions */}
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          操作
        </h5>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 gap-2 h-8"
            onClick={() => onDuplicate(node.id)}
          >
            <Copy className="w-3 h-3" />
            复制
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="flex-1 gap-2 h-8"
            onClick={() => onDelete(node.id)}
          >
            <Trash2 className="w-3 h-3" />
            删除
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Type-specific property editors + AI generation controls */
function NodeTypeSpecificPanel({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  switch (node.type) {
    case 'text':
      return <TextNodeProperties node={node} onDataChange={onDataChange} />;
    case 'image':
      return <ImageNodeProperties node={node} onDataChange={onDataChange} />;
    case 'video':
      return <VideoNodeProperties node={node} onDataChange={onDataChange} />;
    case 'audio':
      return <AudioNodeProperties node={node} onDataChange={onDataChange} />;
    case 'script':
      return <ScriptNodeProperties node={node} onDataChange={onDataChange} />;
    case 'video_composite':
      return <VideoCompositeProperties />;
    case 'character':
      return <CharacterNodeProperties node={node} onDataChange={onDataChange} />;
    default:
      return null;
  }
}

// ─── Shared Generation Controls ───────────────────────────

/** Renders AI generation controls for a given node type */
function GenerationSection({
  nodeId,
  nodeType,
}: {
  nodeId: string;
  nodeType: NodeType;
}) {
  const [prompt, setPrompt] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [batchCount, setBatchCount] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [temperature, setTemperature] = useState(0.8);

  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const nodeData = useCanvasStore((s) => s.nodes.find((n) => n.id === nodeId)?.data);

  const availableModelIds = NODE_TYPE_MODEL_IDS[nodeType] || NODE_TYPE_MODEL_IDS.text!;
  const availableModels = availableModelIds
    .map((id) => AVAILABLE_MODELS.find((m) => m.id === id))
    .filter(Boolean) as AIModel[];

  const selectedModel = availableModels.find((m) => m.id === selectedModelId);
  const hasAspectRatio = nodeType === 'image' || nodeType === 'video';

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
    if (!prompt.trim()) { setError('请输入提示词'); return; }
    if (!selectedModelId) { setError('请选择 AI 模型'); return; }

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
  }, [prompt, selectedModelId, selectedModel, hasAspectRatio, aspectRatio, batchCount, temperature, nodeId, updateNodeData]);

  // Rehydrate from node data
  React.useEffect(() => {
    if (nodeData?.prompt && !prompt) setPrompt(nodeData.prompt);
    if (nodeData?.modelId && !selectedModelId) setSelectedModelId(nodeData.modelId);
    if (nodeData?.generatedContent && !result) setResult(nodeData.generatedContent);
    if (nodeData?.generatedUrl && !resultUrl) setResultUrl(nodeData.generatedUrl);
  }, []);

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
    <div className="space-y-4">
      <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
        AI 生成
      </h5>

      {/* Model */}
      <div>
        <label className="text-[10px] text-muted-foreground mb-1 block">模型</label>
        <Select value={selectedModelId} onValueChange={setSelectedModelId}>
          <SelectTrigger className="h-8 text-xs bg-zinc-900 border-zinc-800">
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
      {hasAspectRatio && (
        <div>
          <label className="text-[10px] text-muted-foreground mb-1 block">画面比例</label>
          <div className="flex gap-1.5 flex-wrap">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio.value}
                onClick={() => setAspectRatio(ratio.value)}
                className={`px-2.5 py-1 text-[10px] rounded-md border transition-colors ${
                  aspectRatio === ratio.value
                    ? 'bg-violet-500/20 border-violet-500/40 text-violet-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800'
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
        <label className="text-[10px] text-muted-foreground mb-1 block">提示词</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={getPlaceholder()}
          rows={3}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-foreground p-2.5 resize-none outline-none focus:border-violet-500/50 transition-colors placeholder:text-muted-foreground/40"
        />
      </div>

      {/* Action buttons row */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Translate */}
        <button
          onClick={handleTranslate}
          className="h-7 px-2 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition-colors flex items-center gap-1"
        >
          <Languages className="w-3 h-3 text-zinc-400" />
          <span className="text-[10px] text-zinc-400">翻译</span>
        </button>

        {/* Advanced */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`h-7 px-2 rounded-md border transition-colors flex items-center gap-1 ${
            showAdvanced
              ? 'bg-violet-500/20 border-violet-500/30'
              : 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800'
          }`}
        >
          <Settings2 className={`w-3 h-3 ${showAdvanced ? 'text-violet-400' : 'text-zinc-400'}`} />
          <span className={`text-[10px] ${showAdvanced ? 'text-violet-400' : 'text-zinc-400'}`}>高级</span>
        </button>

        <div className="flex-1" />

        {/* Batch count */}
        <div className="flex items-center gap-1 bg-zinc-900 rounded-md h-7 border border-zinc-800 px-1.5">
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
        <div className="bg-zinc-900/50 rounded-lg p-3 space-y-2 border border-zinc-800/50">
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
                  <SelectTrigger className="h-6 text-[10px] bg-zinc-900 border-zinc-800 max-w-[100px]">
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
      {(result || resultUrl) && (
        <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-lg overflow-hidden">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 border-b border-zinc-800/50">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span className="text-[10px] text-zinc-500">生成完毕</span>
          </div>
          {result && (
            <pre className="text-[11px] text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed max-h-36 overflow-y-auto p-2.5">
              {result}
            </pre>
          )}
          {resultUrl && (
            <div className="border-t border-zinc-800/50">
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

// ─── Type-specific property editors ───────────────────────

function TextNodeProperties({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  const [content, setContent] = useState(node.data?.content || '');

  return (
    <div className="space-y-3">
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          文本内容
        </h5>
        <textarea
          className="w-full h-28 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm text-foreground resize-none outline-none focus:border-zinc-600"
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            onDataChange('content', e.target.value);
          }}
          placeholder="在此输入文本内容..."
        />
      </div>

      {/* AI Generation */}
      <GenerationSection nodeId={node.id} nodeType="text" />
    </div>
  );
}

function ImageNodeProperties({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Prompt */}
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          图片编辑
        </h5>
        <textarea
          className="w-full h-24 bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm text-foreground resize-none outline-none focus:border-zinc-600"
          placeholder="输入图片编辑提示词..."
          onChange={(e) => onDataChange('editPrompt', e.target.value)}
        />
      </div>

      {/* AI Generation */}
      <GenerationSection nodeId={node.id} nodeType="image" />
    </div>
  );
}

function VideoNodeProperties({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  return (
    <div className="space-y-4">
      {/* First Frame URL */}
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          首帧图 URL
        </h5>
        <Input
          placeholder="输入首帧图片 URL..."
          className="h-8 text-xs bg-zinc-900 border-zinc-800"
          onChange={(e) => onDataChange('firstFrameUrl', e.target.value)}
        />
      </div>

      {/* Duration */}
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          时长
        </h5>
        <div className="grid grid-cols-4 gap-1">
          {['5s', '10s', '15s', '30s'].map((d) => (
            <Button
              key={d}
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => onDataChange('duration', parseInt(d))}
            >
              {d}
            </Button>
          ))}
        </div>
      </div>

      {/* AI Generation */}
      <GenerationSection nodeId={node.id} nodeType="video" />
    </div>
  );
}

function AudioNodeProperties({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          音频 URL
        </h5>
        <Input
          placeholder="输入音频 URL..."
          className="h-8 text-xs bg-zinc-900 border-zinc-800"
          onChange={(e) => onDataChange('src', e.target.value)}
        />
      </div>

      {/* AI Generation */}
      <GenerationSection nodeId={node.id} nodeType="audio" />
    </div>
  );
}

function ScriptNodeProperties({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          分镜脚本
        </h5>
        <p className="text-xs text-muted-foreground/50">
          完整的分镜编辑器将在后续版本中实现。脚本节点支持 AI 生成剧本、分镜脚本编辑等功能。
        </p>
      </div>

      {/* AI Generation */}
      <GenerationSection nodeId={node.id} nodeType="script" />
    </div>
  );
}

function CharacterNodeProperties({
  node,
  onDataChange,
}: {
  node: CanvasNode;
  onDataChange: (key: string, value: any) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          角色信息
        </h5>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-muted-foreground mb-1 block">名称</label>
            <Input
              value={node.data?.name || ''}
              onChange={(e) => onDataChange('name', e.target.value)}
              className="h-8 text-xs bg-zinc-900 border-zinc-800"
              placeholder="角色名称"
            />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground mb-1 block">定妆照 URL</label>
            <Input
              value={node.data?.imageUrl || ''}
              onChange={(e) => onDataChange('imageUrl', e.target.value)}
              className="h-8 text-xs bg-zinc-900 border-zinc-800"
              placeholder="角色图片 URL..."
            />
          </div>
        </div>
      </div>

      <Separator />

      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          角色描述
        </h5>
        <textarea
          value={node.data?.description || ''}
          onChange={(e) => onDataChange('description', e.target.value)}
          className="w-full h-20 bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-foreground resize-none outline-none focus:border-zinc-600 placeholder:text-muted-foreground/40"
          placeholder="角色描述 (将作为 Prompt 注入到连接的节点)..."
        />
      </div>

      <Separator />

      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          一致性参数
        </h5>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-muted-foreground mb-1 block">一致性种子 (sref)</label>
            <Input
              value={node.data?.consistencySeed || ''}
              onChange={(e) => onDataChange('consistencySeed', e.target.value)}
              className="h-8 text-xs bg-zinc-900 border-zinc-800 font-mono"
              placeholder="sref code"
            />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground mb-1 block">画面比例</label>
            <select
              value={node.data?.aspectRatio || '16:9'}
              onChange={(e) => onDataChange('aspectRatio', e.target.value)}
              className="w-full h-8 text-xs bg-zinc-900 border border-zinc-800 rounded-md px-2 text-foreground outline-none"
            >
              <option value="1:1">1:1</option>
              <option value="16:9">16:9</option>
              <option value="9:16">9:16</option>
              <option value="4:3">4:3</option>
              <option value="3:4">3:4</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

function VideoCompositeProperties() {
  return (
    <div className="space-y-3">
      <div>
        <h5 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          视频合成
        </h5>
        <p className="text-xs text-muted-foreground/50">
          视频合成节点支持多视频轨道合成、过渡效果等功能。将在后续版本中实现完整功能。
        </p>
      </div>
    </div>
  );
}
