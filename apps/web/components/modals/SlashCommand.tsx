'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';

interface CommandItem {
  id: string;
  label: string;
  description: string;
  icon: string;
  action: () => void;
}

interface SlashCommandProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (commandId: string) => void;
  position: { x: number; y: number };
}

const COMMANDS: CommandItem[] = [
  {
    id: 'ai-generate-scene',
    label: 'AI 生成场景',
    description: '根据描述自动生成分镜场景',
    icon: '✨',
    action: () => {},
  },
  {
    id: 'insert-shot',
    label: '插入分镜',
    description: '在当前光标位置插入分镜标记',
    icon: '🎬',
    action: () => {},
  },
  {
    id: 'add-character',
    label: '添加角色',
    description: '插入角色对话标记',
    icon: '👤',
    action: () => {},
  },
  {
    id: 'storyboard-9grid',
    label: '9 宫格分镜',
    description: '生成 9 宫格连贯分镜脚本',
    icon: '📐',
    action: () => {},
  },
  {
    id: 'script-polish',
    label: '剧本润色',
    description: 'AI 优化当前剧本内容',
    icon: '✏️',
    action: () => {},
  },
  {
    id: 'generate-image',
    label: '生成配图',
    description: '根据当前段落生成对应图片',
    icon: '🖼️',
    action: () => {},
  },
  {
    id: 'narrative-push',
    label: '剧情推演',
    description: 'AI 推演后续剧情发展',
    icon: '🔮',
    action: () => {},
  },
  {
    id: 'character-profile',
    label: '角色三视图',
    description: '生成角色多视角描述',
    icon: '👥',
    action: () => {},
  },
];

export function SlashCommand({
  isOpen,
  onClose,
  onSelect,
  position,
}: SlashCommandProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredCommands = COMMANDS.filter(
    (cmd) =>
      cmd.label.toLowerCase().includes(search.toLowerCase()) ||
      cmd.description.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setSearch('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredCommands.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredCommands.length - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (filteredCommands[selectedIndex]) {
            onSelect(filteredCommands[selectedIndex].id);
            onClose();
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    },
    [filteredCommands, selectedIndex, onSelect, onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed z-[100]"
      style={{ left: position.x, top: position.y }}
    >
      <div className="w-72 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Search Input */}
        <div className="p-2 border-b border-zinc-800">
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/40"
            placeholder="搜索命令..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
        </div>

        {/* Commands List */}
        <div className="max-h-64 overflow-y-auto p-1">
          {filteredCommands.map((cmd, index) => (
            <button
              key={cmd.id}
              className={`w-full flex items-start gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                index === selectedIndex
                  ? 'bg-violet-500/20 text-violet-300'
                  : 'hover:bg-zinc-800 text-muted-foreground'
              }`}
              onClick={() => {
                onSelect(cmd.id);
                onClose();
              }}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <span className="text-lg mt-0.5">{cmd.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{cmd.label}</p>
                <p className="text-xs text-muted-foreground/60 truncate">
                  {cmd.description}
                </p>
              </div>
            </button>
          ))}

          {filteredCommands.length === 0 && (
            <p className="text-xs text-muted-foreground/40 text-center py-4">
              没有匹配的命令
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
