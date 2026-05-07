'use client';

import React from 'react';
import { Type, Image, Video, AudioWaveform, FileText, User, X } from 'lucide-react';
import type { NodeType } from '@/types/canvas';

interface ConnectionContextMenuProps {
  /** Canvas-space position where the menu appears */
  position: { x: number; y: number };
  /** Source node type name for the menu header */
  sourceNodeName: string;
  /** Called when a node type is selected */
  onSelect: (type: NodeType) => void;
  /** Called when menu is closed */
  onClose: () => void;
  /** Current viewport for coordinate conversion */
  viewport: { x: number; y: number; zoom: number };
}

const MENU_ITEMS: { type: NodeType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: 'text', label: '文本', icon: Type },
  { type: 'image', label: '图片', icon: Image },
  { type: 'video', label: '视频', icon: Video },
  { type: 'audio', label: '音频', icon: AudioWaveform },
  { type: 'script', label: '脚本', icon: FileText },
  { type: 'character', label: '角色', icon: User },
];

export function ConnectionContextMenu({
  position,
  sourceNodeName,
  onSelect,
  onClose,
  viewport,
}: ConnectionContextMenuProps) {
  // Convert canvas position to screen position for rendering
  const screenX = position.x * viewport.zoom + viewport.x;
  const screenY = position.y * viewport.zoom + viewport.y;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50" onClick={onClose} />

      {/* Menu */}
      <div
        className="fixed z-50 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden min-w-[180px] animate-in fade-in zoom-in-95 duration-150"
        style={{
          left: screenX,
          top: screenY,
        }}
      >
        {/* Header */}
        <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
              引用该节点生成
            </span>
            <button
              onClick={onClose}
              className="p-0.5 hover:bg-zinc-800 rounded transition-colors"
            >
              <X className="w-3 h-3 text-zinc-500" />
            </button>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            从 <span className="text-violet-400 font-medium">{sourceNodeName}</span> 输出
          </p>
        </div>

        {/* Node type options */}
        <div className="py-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.type}
                onClick={() => onSelect(item.type)}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-violet-500/10 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                  <Icon className="w-4 h-4 text-zinc-400 group-hover:text-zinc-200" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-zinc-300 group-hover:text-zinc-100">
                    {item.label}
                  </div>
                  <p className="text-[10px] text-zinc-600">
                    {item.type === 'text' && '添加文本内容'}
                    {item.type === 'image' && '添加或生成图片'}
                    {item.type === 'video' && '添加或生成视频'}
                    {item.type === 'audio' && '添加音频或配音'}
                    {item.type === 'script' && '剧本创作'}
                    {item.type === 'character' && '角色参考'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
