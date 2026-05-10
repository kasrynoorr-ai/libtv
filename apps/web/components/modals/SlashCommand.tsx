'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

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

/** Calculate canvas center position for new nodes */
function getCanvasCenter() {
  const { viewport } = useCanvasStore.getState();
  const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
  const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
  return { x: centerX, y: centerY };
}

const COMMANDS: CommandItem[] = [
  {
    id: 'ai-generate-scene',
    label: 'AI 生成场景',
    description: '根据描述自动生成分镜场景',
    icon: '✨',
    action: () => {
      const { addNode, updateNodeData } = useCanvasStore.getState();
      const center = getCanvasCenter();
      // Create a script node for the scene
      const scriptNode = addNode('script', { x: center.x - 240, y: center.y - 240 });
      if (scriptNode) {
        updateNodeData(scriptNode.id, {
          rows: [
            { shotType: '远景', visualDesc: '场景建立镜头', cameraMove: '固定', duration: 5, dialog: '', emotion: '中立' },
            { shotType: '中景', visualDesc: '主体入场', cameraMove: '推', duration: 4, dialog: '', emotion: '期待' },
          ],
        });
      }
      // Create an image node as visual reference
      addNode('image', { x: center.x + 40, y: center.y - 240 });
    },
  },
  {
    id: 'insert-shot',
    label: '插入分镜',
    description: '在当前光标位置插入分镜标记',
    icon: '🎬',
    action: () => {
      const { addNode, updateNodeData } = useCanvasStore.getState();
      const center = getCanvasCenter();
      const node = addNode('image', { x: center.x - 140, y: center.y - 100 });
      if (node) {
        updateNodeData(node.id, {
          prompt: '新分镜 - 输入描述',
          storyboardIndex: Date.now(),
        });
      }
    },
  },
  {
    id: 'add-character',
    label: '添加角色',
    description: '插入角色对话标记',
    icon: '👤',
    action: () => {
      const { addNode, updateNodeData } = useCanvasStore.getState();
      const center = getCanvasCenter();
      const node = addNode('character', { x: center.x - 130, y: center.y - 140 });
      if (node) {
        updateNodeData(node.id, {
          name: '新角色',
          gender: '未知',
          age: '成年',
          appearance: '描述外貌特征...',
          personality: '描述性格特点...',
          voice: '描述声音特点...',
        });
      }
    },
  },
  {
    id: 'storyboard-9grid',
    label: '9 宫格分镜',
    description: '生成 9 宫格连贯分镜脚本',
    icon: '📐',
    action: () => {
      const { addNode, updateNodeData, viewport } = useCanvasStore.getState();
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
      const cols = 3;
      const rows = 3;
      const spacingX = 320;
      const spacingY = 440;
      const startX = centerX - spacingX;
      const startY = centerY - spacingY;

      const prompts = [
        '远景 establishing shot',
        '中景 master shot',
        '过肩 shot over shoulder',
        '中特写 medium close-up',
        '特写 close-up',
        '大特写 extreme close-up',
        '低角度 low angle',
        '俯拍 high angle',
        '主观 POV shot',
      ];

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const idx = row * cols + col;
          const node = addNode('image', {
            x: startX + col * spacingX,
            y: startY + row * spacingY,
          });
          if (node) {
            updateNodeData(node.id, {
              prompt: prompts[idx] || `分镜 ${idx + 1}`,
              storyboardIndex: idx,
            });
          }
        }
      }
    },
  },
  {
    id: 'script-polish',
    label: '剧本润色',
    description: 'AI 优化当前剧本内容',
    icon: '✏️',
    action: () => {
      const { nodes, updateNodeData } = useCanvasStore.getState();
      // Find the first script node and mark it for AI polish
      const scriptNode = nodes.find((n) => n.type === 'script');
      if (scriptNode) {
        updateNodeData(scriptNode.id, {
          aiPolish: true,
          status: 'polishing',
          polishAt: new Date().toISOString(),
        });
      } else {
        // No script node exists — create one with placeholder content
        const center = getCanvasCenter();
        const { addNode } = useCanvasStore.getState();
        const newNode = addNode('script', { x: center.x - 240, y: center.y - 240 });
        if (newNode) {
          updateNodeData(newNode.id, {
            aiPolish: true,
            status: 'polishing',
            polishAt: new Date().toISOString(),
          });
        }
      }
    },
  },
  {
    id: 'generate-image',
    label: '生成配图',
    description: '根据当前段落生成对应图片',
    icon: '🖼️',
    action: () => {
      const { addNode, updateNodeData } = useCanvasStore.getState();
      const center = getCanvasCenter();
      const node = addNode('image', { x: center.x - 140, y: center.y - 100 });
      if (node) {
        updateNodeData(node.id, {
          prompt: '输入配图描述...',
          status: 'idle',
        });
      }
    },
  },
  {
    id: 'narrative-push',
    label: '剧情推演',
    description: 'AI 推演后续剧情发展',
    icon: '🔮',
    action: () => {
      const { addNode, updateNodeData } = useCanvasStore.getState();
      const center = getCanvasCenter();
      // Create branching narrative nodes
      const branches = [
        { label: '剧情分支 A', x: center.x - 300, y: center.y - 100 },
        { label: '剧情分支 B', x: center.x - 50, y: center.y - 100 },
        { label: '剧情分支 C', x: center.x + 200, y: center.y - 100 },
      ];

      branches.forEach((branch) => {
        const node = addNode('text', { x: branch.x, y: branch.y });
        if (node) {
          updateNodeData(node.id, {
            content: `## ${branch.label}\n\nAI 推演剧情发展...\n\n- 冲突升级\n- 角色转变\n- 情节转折`,
            isNarrative: true,
          });
        }
      });
    },
  },
  {
    id: 'character-profile',
    label: '角色三视图',
    description: '生成角色多视角描述',
    icon: '👥',
    action: () => {
      const { addNode, updateNodeData } = useCanvasStore.getState();
      const center = getCanvasCenter();
      const node = addNode('character', { x: center.x - 130, y: center.y - 140 });
      if (node) {
        const now = Date.now();
        updateNodeData(node.id, {
          name: '新角色',
          gender: '待设定',
          age: '待设定',
          appearance: '正面: \n侧面: \n背面: \n\n身高: \n体型: \n发型: \n服装: ',
          personality: '性格特质: \n背景故事: \n动机: \n缺点: \n成长弧: ',
          voice: '声线: \n语调: \n语速: \n特色: ',
          profiles: ['正面', '侧面', '背面'],
          createdAt: now,
        });
      }
    },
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

  const handleExecute = useCallback(
    (cmd: CommandItem) => {
      // Execute the command's action
      cmd.action();
      // Notify parent for backward compatibility
      onSelect(cmd.id);
      onClose();
    },
    [onSelect, onClose]
  );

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
            handleExecute(filteredCommands[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    },
    [filteredCommands, selectedIndex, handleExecute, onClose]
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
              onClick={() => handleExecute(cmd)}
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
