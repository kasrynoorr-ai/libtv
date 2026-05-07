'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Image, Video, Music, Search, Upload, Grid3x3, List } from 'lucide-react';

interface Asset {
  id: string;
  type: 'image' | 'video' | 'audio';
  url: string;
  thumbnail?: string;
  prompt?: string;
  createdAt: string;
}

// Mock assets for demonstration
const MOCK_ASSETS: Asset[] = [
  { id: '1', type: 'image', url: '', thumbnail: '', prompt: '山水风景', createdAt: '2024-01-15' },
  { id: '2', type: 'image', url: '', thumbnail: '', prompt: '人物肖像', createdAt: '2024-01-14' },
  { id: '3', type: 'image', url: '', thumbnail: '', prompt: '城市夜景', createdAt: '2024-01-13' },
  { id: '4', type: 'video', url: '', thumbnail: '', prompt: '产品展示', createdAt: '2024-01-12' },
  { id: '5', type: 'image', url: '', thumbnail: '', prompt: '卡通角色', createdAt: '2024-01-11' },
  { id: '6', type: 'image', url: '', thumbnail: '', prompt: '美食摄影', createdAt: '2024-01-10' },
];

interface AssetLibraryProps {
  mode: 'my-assets' | 'history';
}

export function AssetLibrary({ mode }: AssetLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredAssets = MOCK_ASSETS.filter(
    (a) =>
      a.prompt?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        <Tabs defaultValue="all" className="w-auto">
          <TabsList className="h-7">
            <TabsTrigger value="all" className="text-xs px-2 py-1">全部</TabsTrigger>
            <TabsTrigger value="image" className="text-xs px-2 py-1">
              <Image className="w-3 h-3 mr-1" />图片
            </TabsTrigger>
            <TabsTrigger value="video" className="text-xs px-2 py-1">
              <Video className="w-3 h-3 mr-1" />视频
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
                className="aspect-square bg-zinc-800 rounded-lg border border-zinc-700 hover:border-zinc-500 transition-colors cursor-pointer flex flex-col items-center justify-center gap-2 relative group"
              >
                {asset.type === 'image' && <Image className="w-8 h-8 text-muted-foreground/30" />}
                {asset.type === 'video' && <Video className="w-8 h-8 text-muted-foreground/30" />}
                {asset.type === 'audio' && <Music className="w-8 h-8 text-muted-foreground/30" />}
                <span className="text-[10px] text-muted-foreground/50 text-center px-2 truncate w-full">
                  {asset.prompt}
                </span>
                {/* Hover actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                  <Button variant="secondary" size="sm" className="h-7 text-xs">
                    添加到画布
                  </Button>
                </div>
              </div>
            ))}

            {filteredAssets.length === 0 && (
              <div className="col-span-2 text-center py-8">
                <p className="text-xs text-muted-foreground/50">暂无素材</p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 space-y-1">
            {filteredAssets.map((asset) => (
              <div
                key={asset.id}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-800 cursor-pointer"
              >
                {asset.type === 'image' && <Image className="w-4 h-4 text-blue-400 shrink-0" />}
                {asset.type === 'video' && <Video className="w-4 h-4 text-pink-400 shrink-0" />}
                {asset.type === 'audio' && <Music className="w-4 h-4 text-emerald-400 shrink-0" />}
                <span className="text-xs text-muted-foreground flex-1 truncate">{asset.prompt}</span>
                <span className="text-[10px] text-muted-foreground/40">{asset.createdAt}</span>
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
