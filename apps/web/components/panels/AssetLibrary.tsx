'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Image, Video, Music, Search, Upload, Grid3x3, List } from 'lucide-react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

interface Asset {
  id: string;
  type: 'image' | 'video' | 'audio';
  url: string;
  thumbnail?: string;
  prompt?: string;
  createdAt: string;
}

const HISTORY_KEY = 'libtv_gen_history';

interface GenRecord {
  id: string;
  type: string;
  prompt: string;
  model: string;
  status: 'completed' | 'processing' | 'failed';
  createdAt: string;
  duration: number;
  url?: string | null;
}

function loadHistoryAssets(): Asset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const records: GenRecord[] = JSON.parse(raw);
    return records
      .filter((r) => r.status === 'completed' && r.url)
      .map((r) => ({
        id: r.id,
        type: (['image', 'video', 'audio'].includes(r.type) ? r.type : 'image') as Asset['type'],
        url: r.url || '',
        thumbnail: r.url || undefined,
        prompt: r.prompt || undefined,
        createdAt: r.createdAt || new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

interface AssetLibraryProps {
  mode: 'my-assets' | 'history';
}

export function AssetLibrary({ mode }: AssetLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const addNode = useCanvasStore((s) => s.addNode);

  // Load assets from localStorage on mount and when mode changes
  useEffect(() => {
    setAssets(loadHistoryAssets());
  }, [mode]);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchesSearch = a.prompt?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab =
        activeTab === 'all' ||
        (activeTab === 'image' && a.type === 'image') ||
        (activeTab === 'video' && a.type === 'video') ||
        (activeTab === 'audio' && a.type === 'audio');
      return matchesSearch && matchesTab;
    });
  }, [assets, searchQuery, activeTab]);

  const handleAddToCanvas = (asset: Asset) => {
    const nodeType = asset.type === 'image' ? 'image' : asset.type === 'video' ? 'video' : 'audio';
    const viewport = useCanvasStore.getState().viewport;
    const centerX = (window.innerWidth / 2 - viewport.x) / viewport.zoom;
    const centerY = (window.innerHeight / 2 - viewport.y) / viewport.zoom;
    const node = addNode(nodeType as any, { x: centerX - 140, y: centerY - 60 });
    if (node) {
      useCanvasStore.getState().updateNodeData(node.id, {
        src: asset.url,
        previewUrl: asset.url,
        prompt: asset.prompt || '',
        status: 'completed',
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="搜索素材..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <Tabs defaultValue="all" className="w-auto" onValueChange={setActiveTab}>
          <TabsList className="h-7">
            <TabsTrigger value="all" className="text-xs px-2 py-1">全部</TabsTrigger>
            <TabsTrigger value="image" className="text-xs px-2 py-1">
              <Image className="w-3 h-3 mr-1" />图片
            </TabsTrigger>
            <TabsTrigger value="video" className="text-xs px-2 py-1">
              <Video className="w-3 h-3 mr-1" />视频
            </TabsTrigger>
            <TabsTrigger value="audio" className="text-xs px-2 py-1">
              <Music className="w-3 h-3 mr-1" />音频
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex gap-1">
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewMode('grid')}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-7 w-7"
            onClick={() => setViewMode('list')}
          >
            <List className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Assets Grid */}
      <ScrollArea className="flex-1">
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-2 p-3">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="aspect-square bg-zinc-800 rounded-lg border border-zinc-700 hover:border-zinc-500 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 relative group overflow-hidden"
              >
                {asset.url ? (
                  asset.type === 'video' ? (
                    <video
                      src={asset.url}
                      className="absolute inset-0 w-full h-full object-cover"
                      muted
                    />
                  ) : (
                    <img
                      src={asset.url}
                      alt={asset.prompt || ''}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )
                ) : (
                  <>
                    {asset.type === 'image' && <Image className="w-8 h-8 text-muted-foreground/30" />}
                    {asset.type === 'video' && <Video className="w-8 h-8 text-muted-foreground/30" />}
                    {asset.type === 'audio' && <Music className="w-8 h-8 text-muted-foreground/30" />}
                  </>
                )}
                <span className="text-[10px] text-muted-foreground/50 text-center px-2 truncate w-full relative z-10 bg-zinc-900/60 py-0.5 rounded">
                  {asset.prompt}
                </span>
                {/* Hover actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center z-20">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => handleAddToCanvas(asset)}
                  >
                    添加到画布
                  </Button>
                </div>
              </div>
            ))}

            {filteredAssets.length === 0 && (
              <div className="col-span-2 text-center py-8">
                <p className="text-xs text-muted-foreground/50">
                  {searchQuery ? '没有匹配的素材' : '暂无素材 — 生成内容后自动出现在这里'}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 space-y-1">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-800 cursor-pointer"
                onClick={() => handleAddToCanvas(asset)}
              >
                {asset.type === 'image' && <Image className="w-4 h-4 text-blue-400 shrink-0" />}
                {asset.type === 'video' && <Video className="w-4 h-4 text-pink-400 shrink-0" />}
                {asset.type === 'audio' && <Music className="w-4 h-4 text-emerald-400 shrink-0" />}
                <span className="text-xs text-muted-foreground flex-1 truncate">{asset.prompt}</span>
                <span className="text-[10px] text-muted-foreground/40">{new Date(asset.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Upload Button */}
      <div className="p-3 border-t border-border">
        <Button variant="outline" size="sm" className="w-full gap-2 h-9 text-xs">
          <Upload className="w-3.5 h-3.5" />
          上传素材
        </Button>
      </div>
    </div>
  );
}
