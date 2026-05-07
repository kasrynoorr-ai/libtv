'use client';

import React, { useCallback, useState } from 'react';
import { Code, Trash2, Loader2, FileText, ListTree, Palette, Sparkles, Table2 } from 'lucide-react';
import { PortHandle } from '@/components/canvas/PortHandle';
import { NodeActionBar } from '@/components/canvas/NodeActionBar';
import { ScriptEditor } from './ScriptEditor';
import { ScriptOutline } from './ScriptOutline';
import { CreativeView } from './CreativeView';
import { ScenePreview } from './ScenePreview';
import { ScriptNodeTable } from './ScriptNodeTable';
import type { NodeComponentProps } from '@/types/canvas';
import type { Scene } from '@/types/nodes/ScriptNode';
import type { ScriptTableData } from '@/types/nodes';
import { useCanvasStore } from '@/hooks/useCanvasStore';

type TabId = 'editor' | 'outline' | 'creative' | 'table';

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'editor', label: '编辑器', icon: FileText },
  { id: 'outline', label: '大纲', icon: ListTree },
  { id: 'creative', label: '创意', icon: Palette },
  { id: 'table', label: '分镜', icon: Table2 },
];

export function ScriptNode({
  node,
  selected,
  onSelect,
  onMove,
  onStartConnection,
  onEndConnection,
  onDelete,
}: NodeComponentProps) {
  const [activeTab, setActiveTab] = useState<TabId>('editor');
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);
  const isGenerating = node.data?.status === 'generating';
  const scenes: Scene[] = node.data?.scenes || [];
  const characters = node.data?.characters || [];
  const metadata = node.data?.metadata || {};

  const handleContentChange = useCallback(
    (content: Record<string, any>) => {
      updateNodeData(node.id, { content, updatedAt: Date.now() });
    },
    [node.id, updateNodeData]
  );

  const handleScenesChange = useCallback(
    (newScenes: Scene[]) => {
      updateNodeData(node.id, { scenes: newScenes, updatedAt: Date.now() });
    },
    [node.id, updateNodeData]
  );

  const handleAISuggestion = useCallback(
    async (type: string, context: string) => {
      updateNodeData(node.id, { status: 'generating' });

      try {
        const sessionRes = await fetch('/api/skill/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: `script-gen-${node.id.slice(0, 8)}` }),
        });
        const sessionData = await sessionRes.json();
        const sessionId = sessionData.data?.sessionId;

        const response = await fetch('/api/skill/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            type: 'script',
            prompt: context,
            context: {
              nodeId: node.id,
              metadata: node.data?.metadata || {},
              command: type,
            },
          }),
        });

        const result = await response.json();

        if (result.success) {
          const nodeData = result.data?.node || {};
          updateNodeData(node.id, {
            status: 'completed',
            content: nodeData.data?.content || node.data?.content,
            scenes: nodeData.data?.scenes || node.data?.scenes || [],
            updatedAt: Date.now(),
          });
        } else {
          throw new Error(result.error || 'AI generation failed');
        }
      } catch (error: any) {
        updateNodeData(node.id, {
          status: 'error',
          error: error.message,
        });
      }
    },
    [node.id, updateNodeData]
  );

  return (
    <div
      className={`absolute rounded-xl bg-[#1a1a2e] border transition-all duration-150 ${
        selected
          ? 'border-[#8b5cf6] shadow-[0_0_15px_rgba(139,92,246,0.3)]'
          : 'border-[#2a2a40] hover:border-[#3a3a5c]'
      }`}
      style={{
        left: node.position.x,
        top: node.position.y,
        width: node.width,
        height: node.height,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b border-[#2a2a40] cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => {
          e.stopPropagation();
          const startPos = { x: e.clientX, y: e.clientY };
          const nodeStartPos = { ...node.position };

          const handleMouseMove = (me: MouseEvent) => {
            const dx = me.clientX - startPos.x;
            const dy = me.clientY - startPos.y;
            onMove(node.id, {
              x: nodeStartPos.x + dx / ((window as any).__canvasViewport?.zoom || 1),
              y: nodeStartPos.y + dy / ((window as any).__canvasViewport?.zoom || 1),
            });
          };

          const handleMouseUp = () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
          };

          document.addEventListener('mousemove', handleMouseMove);
          document.addEventListener('mouseup', handleMouseUp);
        }}
      >
        <div className="flex items-center gap-2">
          <Code className="w-3.5 h-3.5 text-orange-400" />
          <span className="text-xs font-medium text-muted-foreground">脚本</span>
          {isGenerating && (
            <Loader2 className="w-3 h-3 animate-spin text-violet-400" />
          )}
        </div>
        <div className="flex items-center gap-1">
          {/* Quick generate button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveTab('editor');
            }}
            className="opacity-0 hover:opacity-100 transition-opacity p-1 rounded text-zinc-500 hover:text-orange-400"
            title="AI 生成"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <button
            className="opacity-0 hover:opacity-100 transition-opacity p-1 hover:bg-zinc-700 rounded"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(node.id);
            }}
          >
            <Trash2 className="w-3 h-3 text-muted-foreground hover:text-red-400" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#2a2a40] bg-[#16162a]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab(tab.id);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium border-b-2 transition-all ${
                isActive
                  ? 'text-orange-400 border-orange-400 bg-orange-500/5'
                  : 'text-zinc-500 border-transparent hover:text-zinc-300 hover:bg-zinc-800/30'
              }`}
            >
              <Icon className="w-3 h-3" />
              {tab.label}
            </button>
          );
        })}
        <div className="flex-1" />
        {/* Scene count badge */}
        {scenes.length > 0 && (
          <span className="text-[9px] text-zinc-600 self-center mr-2 bg-zinc-800 px-1.5 py-0.5 rounded">
            {scenes.length} 场
          </span>
        )}
      </div>

      {/* Tab Content */}
      <div className="h-[calc(100%-70px)] flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-3">
          {/* ─── Editor Tab ───────────────────────────────────────────── */}
          {activeTab === 'editor' && (
            <div className="space-y-3">
              <ScriptEditor
                nodeId={node.id}
                initialContent={node.data?.content || null}
                onChange={handleContentChange}
                onAISuggestion={handleAISuggestion}
              />

              {/* Scene Preview */}
              {scenes.length > 0 && <ScenePreview scenes={scenes} />}
            </div>
          )}

          {/* ─── Outline Tab ──────────────────────────────────────────── */}
          {activeTab === 'outline' && (
            <ScriptOutline
              scenes={scenes}
              onScenesChange={handleScenesChange}
              characters={characters}
            />
          )}

          {/* ─── Creative Tab ─────────────────────────────────────────── */}
          {activeTab === 'creative' && (
            <CreativeView
              metadata={{
                genre: metadata?.genre,
                duration: metadata?.duration,
              }}
              editable
            />
          )}

          {/* ─── Table Tab (分镜头表格) ──────────────────────────────── */}
          {activeTab === 'table' && (
            <ScriptNodeTable
              nodeId={node.id}
              data={node.data as ScriptTableData}
            />
          )}

          {/* Error state (shown across all tabs) */}
          {node.data?.status === 'error' && (
            <div className="text-[11px] text-red-400 bg-red-500/10 rounded-lg px-3 py-2 mt-3">
              生成失败: {node.data?.error || '未知错误'}
            </div>
          )}
        </div>

        {/* AI Action Bar at the bottom */}
        <NodeActionBar nodeId={node.id} nodeType="script" />
      </div>

      {/* Ports */}
      <PortHandle
        nodeId={node.id}
        handleId="script-input"
        position="left"
        type="script"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
      <PortHandle
        nodeId={node.id}
        handleId="script-output"
        position="right"
        type="script"
        onStartConnection={onStartConnection}
        onEndConnection={onEndConnection}
      />
    </div>
  );
}
