'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ToolboxPanel } from './ToolboxPanel';
import { AssetLibrary } from './AssetLibrary';
import {
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Code,
  ChevronRight,
  Wrench,
  FolderOpen,
  History,
  Plus,
} from 'lucide-react';

interface LeftToolbarProps {
  onAddNode: (type: string) => void;
}

const NODE_TYPES = [
  { id: 'text', label: '文本', icon: <FileText className="w-4 h-4 text-violet-400" /> },
  { id: 'image', label: '图片', icon: <ImageIcon className="w-4 h-4 text-blue-400" /> },
  { id: 'video', label: '视频', icon: <Video className="w-4 h-4 text-pink-400" /> },
  { id: 'audio', label: '音频', icon: <Music className="w-4 h-4 text-emerald-400" /> },
  { id: 'script', label: '脚本', icon: <Code className="w-4 h-4 text-orange-400" /> },
];

type PanelView = 'nodes' | 'toolbox' | 'materials' | 'history';

export function LeftToolbar({ onAddNode }: LeftToolbarProps) {
  const [activePanel, setActivePanel] = useState<PanelView | null>(null);

  const handleNodeClick = (type: string) => {
    onAddNode(type);
    setActivePanel(null);
  };

  const handlePanelToggle = (panel: PanelView) => {
    setActivePanel(activePanel === panel ? null : panel);
  };

  const toolbarItems = [
    { id: 'toolbox' as PanelView, label: '工具箱', icon: <Wrench className="w-4 h-4" /> },
    { id: 'materials' as PanelView, label: '我的素材', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'history' as PanelView, label: '历史素材', icon: <History className="w-4 h-4" /> },
  ];

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-full">
        {/* Icon bar - fixed 48px */}
        <div className="w-12 min-w-[48px] h-full bg-[#13131f] border-r border-border flex flex-col items-center py-2 gap-1">
          {/* Node type buttons */}
          <div className="flex flex-col items-center gap-0.5">
            {NODE_TYPES.map((type) => (
              <Tooltip key={type.id}>
                <TooltipTrigger asChild>
                  <button
                    className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-accent transition-colors"
                    onClick={() => handleNodeClick(type.id)}
                  >
                    {type.icon}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">
                  <p>添加{type.label}节点</p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>

          <Separator className="w-6 my-1" />

          {/* Tool panels */}
          {toolbarItems.map((item) => (
            <Tooltip key={item.id}>
              <TooltipTrigger asChild>
                <button
                  className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
                    activePanel === item.id
                      ? 'bg-violet-500/20 text-violet-400'
                      : 'hover:bg-accent text-muted-foreground'
                  }`}
                  onClick={() => handlePanelToggle(item.id)}
                >
                  {item.icon}
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="text-xs">
                <p>{item.label}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        {/* Expanded panel - 240px */}
        {activePanel && (
          <div className="w-60 min-w-[240px] h-full bg-[#13131f] border-r border-border overflow-hidden">
            <div className="flex items-center justify-between px-3 h-10 border-b border-border">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {activePanel === 'toolbox' && '工具箱'}
                {activePanel === 'materials' && '我的素材'}
                {activePanel === 'history' && '历史素材'}
              </span>
              <button
                className="p-1 hover:bg-accent rounded"
                onClick={() => setActivePanel(null)}
              >
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
            <ScrollArea className="h-[calc(100%-40px)]">
              {activePanel === 'toolbox' && <ToolboxPanel />}
              {activePanel === 'materials' && <AssetLibrary mode="my-assets" />}
              {activePanel === 'history' && <AssetLibrary mode="history" />}
            </ScrollArea>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
