'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Sparkles, Image as ImageIcon, Video, Music, FileText } from 'lucide-react';

interface ModelOption {
  id: string;
  name: string;
  provider: string;
  type: 'image' | 'video';
  description: string;
}

const MODELS: ModelOption[] = [
  { id: 'seedream', name: 'Seedream', provider: 'Seedream AI', type: 'image', description: '高质量图像生成，支持多种风格' },
  { id: 'midjourney', name: 'Midjourney', provider: 'MJ', type: 'image', description: '艺术风格图像生成' },
  { id: 'kling-image', name: '可灵 (Kling)', provider: '快手', type: 'image', description: '中文提示词优化的图像生成' },
  { id: 'kling-video', name: '可灵 3.0', provider: '快手', type: 'video', description: 'AI 视频生成，支持图生视频' },
  { id: 'wan', name: 'Wan 2.6', provider: '阿里云', type: 'video', description: '高清视频生成' },
  { id: 'seedance', name: 'Seedance', provider: 'Seedance AI', type: 'video', description: '创意视频生成' },
];

interface ModelSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (modelId: string) => void;
  type?: 'image' | 'video';
}

export function ModelSelector({ isOpen, onClose, onSelect, type }: ModelSelectorProps) {
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const filteredModels = type ? MODELS.filter(m => m.type === type) : MODELS;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg bg-zinc-900 border-zinc-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-400" />
            选择 AI 模型
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-2 py-4">
          {filteredModels.map((model) => (
            <button
              key={model.id}
              className={`flex items-start gap-4 p-4 rounded-xl border transition-all text-left ${
                selectedModel === model.id
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-zinc-800 hover:border-zinc-600 bg-zinc-900/50'
              }`}
              onClick={() => setSelectedModel(model.id)}
            >
              <div className={`p-2 rounded-lg ${
                model.type === 'image' ? 'bg-blue-500/20' : 'bg-pink-500/20'
              }`}>
                {model.type === 'image' ? (
                  <ImageIcon className={`w-5 h-5 ${model.type === 'image' ? 'text-blue-400' : 'text-pink-400'}`} />
                ) : (
                  <Video className="w-5 h-5 text-pink-400" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{model.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-muted-foreground">
                    {model.provider}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground/60 mt-1">{model.description}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>取消</Button>
          <Button
            disabled={!selectedModel}
            className="bg-violet-600 hover:bg-violet-700"
            onClick={() => {
              if (selectedModel) onSelect(selectedModel);
              onClose();
            }}
          >
            确认选择
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
