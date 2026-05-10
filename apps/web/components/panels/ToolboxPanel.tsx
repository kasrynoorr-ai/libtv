'use client';

import React, { useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useNodeOperations } from '@/hooks/useNodeOperations';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { useGeneration } from '@/hooks/useGeneration';
import { useImageOperations } from '@/hooks/useImageOperations';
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
      { id: 'video-upscale', label: '视频高清放大', icon: <ZoomIn className="w-4 h-4" />, description: '视频分辨率提升' },
      { id: 'fps-30', label: '帧率提升 30fps', icon: <Sliders className="w-4 h-4" />, description: '插帧到 30fps' },
      { id: 'fps-60', label: '帧率提升 60fps', icon: <Sliders className="w-4 h-4" />, description: '插帧到 60fps' },
    ],
  },
];

/** Layout grid positions for storyboard tools */
const STORYBOARD_GRIDS: Record<string, { cols: number; rows: number }> = {
  'storyboard-9': { cols: 3, rows: 3 },
  'storyboard-25': { cols: 5, rows: 5 },
  'storyboard-4': { cols: 2, rows: 2 },
};

/** Lighting presets */
const LIGHTING_PRESETS = [
  '主光 - 正面柔光',
  '侧光 - 左45度',
  '侧光 - 右45度',
  '背光 - 轮廓光',
  '顶光 - 戏剧效果',
  '底光 - 恐怖氛围',
  '三点布光',
  '环形光',
  '蝴蝶光',
  '伦勃朗光',
  '分割光',
  '边缘光',
  '眼神光',
  '自然光 - 晨光',
  '自然光 - 黄昏',
  '自然光 - 正午',
  '霓虹光 - 冷色',
  '霓虹光 - 暖色',
  '舞台聚光',
  '烛光效果',
  '月光',
  '日光灯',
  '火光',
  '闪电效果',
  '车灯光',
  '屏幕光',
];

/** Multi-angle views */
const ANGLE_PRESETS = [
  '正面全景',
  '左45度中景',
  '右45度中景',
  '左侧面特写',
  '右侧面特写',
  '背后视角',
  '俯拍45度',
  '俯拍90度',
  '仰拍45度',
  '仰拍90度',
  '左后方',
  '右后方',
  '特写 - 眼部',
  '特写 - 手部',
  '长焦压缩',
];

/** Array of descriptive prompts for the 9 typical storyboard shots */
const STORYBOARD_PROMPTS = [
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

export function ToolboxPanel() {
  const { createNodeAtCenter, createNodeAtPosition, nodes, deleteNode, selectNode } = useNodeOperations();
  const addNode = useCanvasStore((s) => s.addNode);
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);
  const viewport = useCanvasStore((s) => s.viewport);
  const { generate } = useGeneration('image');
  const { upscaleImage } = useImageOperations();

  const getSelectedImageNode = useCallback(() => {
    if (!selectedNodeId) return null;
    const node = nodes.find((n) => n.id === selectedNodeId && n.type === 'image');
    return node || null;
  }, [selectedNodeId, nodes]);

  const createStoryboardGrid = useCallback((toolId: string) => {
    const grid = STORYBOARD_GRIDS[toolId];
    if (!grid) return;

    const { cols, rows } = grid;
    const spacingX = 340;
    const spacingY = 460;
    const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
    const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
    const startX = centerX - ((cols - 1) * spacingX) / 2;
    const startY = centerY - ((rows - 1) * spacingY) / 2;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const idx = row * cols + col;
        const prompt = STORYBOARD_PROMPTS[idx % STORYBOARD_PROMPTS.length];
        const node = addNode('image', {
          x: startX + col * spacingX,
          y: startY + row * spacingY,
        });
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: `${prompt} - 分镜 ${idx + 1}/${rows * cols}`,
            storyboardIndex: idx,
          });
        }
      }
    }
  }, [addNode, viewport]);

  const handleToolClick = useCallback(async (toolId: string) => {
    console.log(`[Toolbox] Tool selected: ${toolId}`);

    // Storyboard tools — create grid of image nodes
    if (toolId in STORYBOARD_GRIDS) {
      createStoryboardGrid(toolId);
      return;
    }

    // Upscale tools — run on selected image node
    if (toolId === 'upscale-2x' || toolId === 'upscale-4x') {
      const imageNode = getSelectedImageNode();
      if (!imageNode) {
        // No selected image node, create one first
        const node = createNodeAtCenter('image');
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: '选择一张图片后点击放大',
            status: 'completed',
          });
        }
        return;
      }
      const src = imageNode.data?.src || imageNode.data?.previewUrl;
      if (!src) return;
      const scale = toolId === 'upscale-2x' ? 2 : 4;
      await upscaleImage({
        nodeId: imageNode.id,
        imageUrl: src,
        scale: scale as 2 | 4,
      });
      return;
    }

    // Outpaint — run on selected image node
    if (toolId === 'outpaint') {
      const imageNode = getSelectedImageNode();
      if (!imageNode) {
        const node = createNodeAtCenter('image');
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: '选择一张图片后使用扩图',
            status: 'completed',
          });
        }
        return;
      }
      const src = imageNode.data?.src || imageNode.data?.previewUrl;
      if (!src) return;
      // Use the upscaleImage hook (which calls /api/generate/image with outpaint flag)
      const { outpaintImage } = await import('@/hooks/useImageOperations').then((m) => m.useImageOperations());
      // Actually, we need to call outpaint differently. Let's just trigger it via the store
      useCanvasStore.getState().updateNodeData(imageNode.id, {
        prompt: `扩图: ${imageNode.data?.prompt || ''}`,
        status: 'generating',
      });
      // Dispatch to API
      await fetch('/api/generate/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imageNode.data?.prompt || 'Extend image',
          model: 'lib-nano-pro',
          outpaint: true,
          imageUrl: src,
          nodeId: imageNode.id,
        }),
      });
      return;
    }

    // Multi-angle — create 15 image nodes in a circle
    if (toolId === 'multi-angle') {
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
      const radius = 400;
      const count = 15;

      for (let i = 0; i < Math.min(count, ANGLE_PRESETS.length); i++) {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        const x = centerX + Math.cos(angle) * radius - 140;
        const y = centerY + Math.sin(angle) * radius - 100;
        const node = addNode('image', { x, y });
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: ANGLE_PRESETS[i],
            angle: i,
          });
        }
      }
      return;
    }

    // Lighting — create nodes with lighting presets
    if (toolId === 'lighting') {
      const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
      const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
      const cols = 6;
      const spacingX = 300;
      const spacingY = 140;
      const startX = centerX - 2.5 * spacingX;

      LIGHTING_PRESETS.forEach((preset, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const node = addNode('image', {
          x: startX + col * spacingX,
          y: centerY + row * spacingY,
        });
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: `打光: ${preset}`,
            lighting: preset,
          });
        }
      });
      return;
    }

    // Inpaint — create image node with inpaint flag
    if (toolId === 'inpaint') {
      const imageNode = getSelectedImageNode();
      if (!imageNode) {
        const node = createNodeAtCenter('image');
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: '使用重绘工具选择区域后重绘',
            status: 'completed',
          });
        }
        return;
      }
      useCanvasStore.getState().updateNodeData(imageNode.id, {
        status: 'generating',
        mode: 'inpaint',
      });
      return;
    }

    // Erase — create image node with erase flag
    if (toolId === 'erase') {
      const node = createNodeAtCenter('image');
      if (node) {
        useCanvasStore.getState().updateNodeData(node.id, {
          prompt: '智能擦除 - 选择要擦除的区域',
          mode: 'erase',
          status: 'completed',
        });
      }
      return;
    }

    // Cutout — create image node with cutout flag
    if (toolId === 'cutout') {
      const imageNode = getSelectedImageNode();
      if (!imageNode) {
        const node = createNodeAtCenter('image');
        if (node) {
          useCanvasStore.getState().updateNodeData(node.id, {
            prompt: '选择图片后使用一键抠图',
            status: 'completed',
          });
        }
        return;
      }
      useCanvasStore.getState().updateNodeData(imageNode.id, {
        status: 'generating',
        mode: 'cutout',
      });
      return;
    }

    // Video upscale — create video composite node
    if (toolId === 'video-upscale' || toolId === 'fps-30' || toolId === 'fps-60') {
      const node = createNodeAtCenter('video_composite');
      if (node) {
        const fps = toolId === 'fps-30' ? 30 : toolId === 'fps-60' ? 60 : undefined;
        useCanvasStore.getState().updateNodeData(node.id, {
          prompt: toolId === 'video-upscale' ? '视频高清放大' : `帧率提升 ${fps}fps`,
          targetFps: fps,
          mode: toolId === 'video-upscale' ? 'upscale' : 'interpolate',
        });
      }
      return;
    }

    // Fallback: create a text node
    createNodeAtCenter('text');
  }, [createNodeAtCenter, createNodeAtPosition, createStoryboardGrid, addNode, viewport, getSelectedImageNode, upscaleImage]);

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
