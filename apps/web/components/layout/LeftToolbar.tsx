'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  FileText,
  Image,
  Video,
  Music,
  Code,
  Box,
  Library,
  History,
  Plus,
} from 'lucide-react';

interface ToolbarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  shortcut?: string;
}

const nodeTypes: ToolbarItem[] = [
  { id: 'text', label: '文本', icon: <FileText className="w-4 h-4" />, shortcut: 'T' },
  { id: 'image', label: '图片', icon: <Image className="w-4 h-4" />, shortcut: 'I' },
  { id: 'video', label: '视频', icon: <Video className="w-4 h-4" />, shortcut: 'V' },
  { id: 'audio', label: '音频', icon: <Music className="w-4 h-4" />, shortcut: 'A' },
  { id: 'script', label: '脚本', icon: <Code className="w-4 h-4" />, shortcut: 'S' },
];

const toolGroups: { label: string; items: ToolbarItem[] }[] = [
  {
    label: '工具箱',
    items: [
      { id: 'toolbox', label: '工具箱', icon: <Box className="w-4 h-4" /> },
      { id: 'materials', label: '我的素材', icon: <Library className="w-4 h-4" /> },
      { id: 'history', label: '历史素材', icon: <History className="w-4 h-4" /> },
    ],
  },
];

interface LeftToolbarProps {
  onAddNode: (type: string) => void;
}

export function LeftToolbar({ onAddNode }: LeftToolbarProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <aside className="w-[280px] min-w-[280px] h-full bg-[#0a0a0f] border-r border-border flex flex-col">
        {/* Section: Add Nodes */}
        <div className="p-4">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            添加节点
          </h3>
          <div className="grid grid-cols-1 gap-1">
            {nodeTypes.map((item) => (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start gap-3 h-10 text-sm hover:bg-accent group"
                    onClick={() => onAddNode(item.id)}
                  >
                    <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                      {item.icon}
                    </span>
                    <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                      {item.label}
                    </span>
                    {item.shortcut && (
                      <span className="ml-auto text-[10px] text-muted-foreground/40 bg-secondary px-1.5 py-0.5 rounded">
                        {item.shortcut}
                      </span>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">
                  点击添加 {item.label} 节点
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>

        <Separator className="mx-4 w-auto" />

        {/* Section: Tools */}
        <ScrollArea className="flex-1 px-4 py-3">
          {toolGroups.map((group) => (
            <div key={group.label} className="mb-4">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                {group.label}
              </h3>
              <div className="grid grid-cols-1 gap-1">
                {group.items.map((item) => (
                  <Button
                    key={item.id}
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start gap-3 h-10 text-sm hover:bg-accent group"
                    onClick={() => onAddNode(item.id)}
                  >
                    <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                      {item.icon}
                    </span>
                    <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                      {item.label}
                    </span>
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </ScrollArea>

        {/* Bottom: Add Tool */}
        <div className="p-4 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-3 h-10 text-sm text-muted-foreground hover:text-foreground"
          >
            <Plus className="w-4 h-4" />
            添加工具
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}
