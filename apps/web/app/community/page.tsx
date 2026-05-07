'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Heart, Eye, Download } from 'lucide-react';
import Link from 'next/link';

const MOCK_COMMUNITY_PROJECTS = [
  { id: '1', title: '创意短片 - 梦幻之旅', author: '创作者A', likes: 128, views: 3400, thumbnail: null },
  { id: '2', title: '产品广告 Demo', author: '创作者B', likes: 89, views: 2100, thumbnail: null },
  { id: '3', title: 'AI 动画测试', author: '创作者C', likes: 256, views: 8900, thumbnail: null },
  { id: '4', title: '音乐 MV 生成', author: '创作者D', likes: 67, views: 1500, thumbnail: null },
  { id: '5', title: '短剧 - 都市故事', author: '创作者E', likes: 512, views: 12000, thumbnail: null },
  { id: '6', title: '产品宣传片', author: '创作者F', likes: 43, views: 980, thumbnail: null },
];

export default function CommunityPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-foreground">
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <h1 className="text-lg font-semibold">社区作品</h1>
          <p className="text-sm text-muted-foreground">发现来自其他创作者的精彩作品</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 flex gap-6">
          {['推荐', '最新', '热门', '关注'].map((tab) => (
            <button
              key={tab}
              className={`py-3 text-sm border-b-2 transition-colors ${
                tab === '推荐'
                  ? 'border-violet-500 text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Masonry grid */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
          {MOCK_COMMUNITY_PROJECTS.map((project) => (
            <Link
              key={project.id}
              href={`/canvas/share?id=${project.id}`}
              className="break-inside-avoid mb-4 group block"
            >
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden hover:border-zinc-600 transition-colors">
                <div className="aspect-video bg-zinc-800/50 flex items-center justify-center">
                  <span className="text-4xl text-muted-foreground/20">
                    {project.title[0]}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-medium text-foreground truncate group-hover:text-violet-400 transition-colors">
                    {project.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">{project.author}</p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      {project.likes}
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {project.views}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
