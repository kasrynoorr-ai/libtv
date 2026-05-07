'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useNodeOperations } from '@/hooks/useNodeOperations';
import {
  LayoutGrid,
  Image as ImageIcon,
  Video,
  Lightbulb,
  RotateCw,
  WandSparkles,
  Eraser,
  Scissors,
  Grid3x3,
  ZoomIn,
  Expand,
  Layers,
  Sliders,
} from 'lucide-react';

interface ToolItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  description?: string;
}

const toolCategories = [
  {
    id: 'storyboard',
    label: '分镜工具',
    icon: <LayoutGrid className="w-4 h-4" />,
    tools: [
      { id: 'storyboard-9', label: '9 宫格分镜', icon: <Grid3x3 className="w-4 h-4" />, description: '9 宫格连贯分镜' },
      { id: 'storyboard-25', label: '25 宫格连贯分镜', icon: <Grid3x3 className="w-4 h-4" />, description: '25 宫格分镜' },
      { id: 'storyboard-4', label: '剧情推演 4 宫格', icon: <Layers className="w-4 h-4" />, description: '剧情推演' },
    ],
  },
  {
    id: 'image-tools',
    label: '图像工具',
    icon: <ImageIcon className="w-4 h-4" />,
    tools: [
      { id: 'upscale-2x', label: '高清放大 2x', icon: <ZoomIn className="w-4 h-4" />, description: '2 倍无损放大' },
      { id: 'upscale-4x', label: '高清放大 4x', icon: <ZoomIn className="w-4 h-4" />, description: '4 倍无损放大' },
      { id: 'outpaint', label: '扩图', icon: <Expand className="w-4 h-4" />, description: 'AI 扩图' },
      { id: 'multi-angle', label: '多角度', icon: <RotateCw className="w-4 h-4" />, description: '15 个环绕点位' },
      { id: 'lighting', label: '打光', icon: <Lightbulb className="w-4 h-4" />, description: '26 个主光位' },
      { id: 'inpaint', label: '重绘', icon: <WandSparkles className="w-4 h-4" />, description: '局部重绘' },
      { id: 'erase', label: '擦除', icon: <Eraser className="w-4 h-4" />, description: '智能擦除' },
      { id: 'cutout', label: '抠图', icon: <Scissors className="w-4 h-4" />, description: '一键抠图' },
    ],
  },
  {
    id: 'video-tools',
    label: '视频工具',
    icon: <Video className="w-4 h-4" />,
    tools: [
      { id: 'video-upscale', label: '视频高清放大', icon: <ZoomIn className="w-4 h-4" /> },
      { id: 'fps-30', label: '帧率提升 30fps', icon: <Sliders className="w-4 h-4" /> },
      { id: 'fps-60', label: '帧率提升 60fps', icon: <Sliders className="w-4 h-4" /> },
    ],
  },
];

export function ToolboxPanel() {
  const { createNodeAtCenter } = useNodeOperations();

  const handleToolClick = (toolId: string) => {
    console.log(`[Toolbox] Tool selected: ${toolId}`);
    // Map tools to node creation or actions
    if (toolId.includes('upscale') || toolId === 'outpaint') {
      createNodeAtCenter('image');
    } else {
      createNodeAtCenter('text');
    }
  };

  return (
    <div className="p-4">
      <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
        工具箱
      </h3>

      <Accordion type="multiple" className="space-y-1">
        {toolCategories.map((category) => (
          <AccordionItem key={category.id} value={category.id} className="border-none">
            <AccordionTrigger className="py-2 text-xs font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-accent px-2">
              <span className="flex items-center gap-2">
                {category.icon}
                {category.label}
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-2 gap-1 pt-1">
                {category.tools.map((tool) => (
                  <Button
                    key={tool.id}
                    variant="ghost"
                    size="sm"
                    className="h-16 flex flex-col items-center justify-center gap-1 text-[10px] hover:bg-accent"
                    onClick={() => handleToolClick(tool.id)}
                  >
                    <span className="text-muted-foreground">{tool.icon}</span>
                    <span className="text-muted-foreground leading-tight text-center">
                      {tool.label}
                    </span>
                  </Button>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
