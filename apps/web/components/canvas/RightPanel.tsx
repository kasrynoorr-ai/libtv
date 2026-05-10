'use client';

import React from 'react';
import {
  X,
  Type,
  Image as ImageIcon,
  Video,
  Music,
  Code,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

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

        {/* Node data summary (read-only) */}
        <NodeInfo node={selectedNode} />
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

// ─── Node Info (read-only summary) ────────────────────────
function NodeInfo({ node }: { node: any }) {
  const data = node.data || {};
  const prompt = data.prompt || data.content || '';
  const modelId = data.modelId || '';
  const status = data.status || '';
  const generatedUrl = data.generatedUrl || data.previewUrl || '';
  const hasResult = !!(data.generatedContent || generatedUrl);

  return (
    <div className="space-y-3">
      {/* Status */}
      <div>
        <h4 className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1.5">状态</h4>
        {status === 'generating' ? (
          <div className="flex items-center gap-1.5 text-[11px] text-violet-400">
            <Loader2 className="w-3 h-3 animate-spin" />
            生成中...
          </div>
        ) : status === 'completed' ? (
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
            <CheckCircle2 className="w-3 h-3" />
            已完成
          </div>
        ) : status === 'error' ? (
          <div className="flex items-start gap-1.5 text-[11px] text-red-400">
            <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
            <span>{data.error || '生成失败'}</span>
          </div>
        ) : (
          <p className="text-[11px] text-zinc-600">等待生成</p>
        )}
      </div>

      {/* Model */}
      {modelId && (
        <div>
          <h4 className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">模型</h4>
          <p className="text-[11px] text-zinc-300">{modelId}</p>
        </div>
      )}

      {/* Prompt preview */}
      {prompt && (
        <div>
          <h4 className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">提示词</h4>
          <p className="text-[11px] text-zinc-400 line-clamp-3 leading-relaxed">{prompt}</p>
        </div>
      )}

      {/* Result preview */}
      {hasResult && (
        <div>
          <h4 className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">结果</h4>
          {data.generatedContent && (
            <pre className="text-[11px] text-zinc-400 whitespace-pre-wrap font-sans leading-relaxed max-h-20 overflow-y-auto bg-zinc-800/50 rounded-lg p-2">
              {data.generatedContent}
            </pre>
          )}
          {generatedUrl && (
            <div className="mt-1 rounded-lg overflow-hidden bg-zinc-800/50">
              {node.type === 'image' && (
                <img src={generatedUrl} alt="result" className="w-full h-auto object-contain max-h-32" />
              )}
              {node.type === 'video' && (
                <video src={generatedUrl} controls className="w-full max-h-32" />
              )}
              {node.type === 'audio' && (
                <audio src={generatedUrl} controls className="w-full px-2 py-3" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
