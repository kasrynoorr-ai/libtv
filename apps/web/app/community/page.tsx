'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Heart, Eye, RefreshCw, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { CardGridSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/EmptyState';

interface CommunityProject {
  id: string;
  title: string;
  author: string;
  likes: number;
  views: number;
  thumbnail: string | null;
}

type FilterTab = '推荐' | '最新' | '热门' | '关注';

const FILTER_TABS: FilterTab[] = ['推荐', '最新', '热门', '关注'];

/** Simulated API call with realistic delay */
async function fetchProjects(filter: FilterTab): Promise<CommunityProject[]> {
  // Simulate network latency
  await new Promise((r) => setTimeout(r, 600 + Math.random() * 400));

  const MOCK: CommunityProject[] = [
    { id: '1', title: '创意短片 - 梦幻之旅', author: '创作者A', likes: 128, views: 3400, thumbnail: null },
    { id: '2', title: '产品广告 Demo', author: '创作者B', likes: 89, views: 2100, thumbnail: null },
    { id: '3', title: 'AI 动画测试', author: '创作者C', likes: 256, views: 8900, thumbnail: null },
    { id: '4', title: '音乐 MV 生成', author: '创作者D', likes: 67, views: 1500, thumbnail: null },
    { id: '5', title: '短剧 - 都市故事', author: '创作者E', likes: 512, views: 12000, thumbnail: null },
    { id: '6', title: '产品宣传片', author: '创作者F', likes: 43, views: 980, thumbnail: null },
  ];

  // Simulate empty state for "关注" tab to demonstrate the pattern
  if (filter === '关注') return [];

  return MOCK;
}

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>('推荐');
  const [projects, setProjects] = useState<CommunityProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async (tab: FilterTab) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjects(tab);
      setProjects(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects(activeTab);
  }, [activeTab, loadProjects]);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-foreground">
      {/* Header */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold">社区作品</h1>
              <p className="text-sm text-muted-foreground">发现来自其他创作者的精彩作品</p>
            </div>
            <button
              onClick={() => loadProjects(activeTab)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              刷新
            </button>
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 flex gap-6">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 text-sm border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-violet-500 text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content area */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Error state */}
        {error && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mb-4" />
            <p className="text-sm text-zinc-400 mb-4">{error}</p>
            <Button variant="outline" onClick={() => loadProjects(activeTab)}>
              重试
            </Button>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && !error && <CardGridSkeleton count={6} columns={3} />}

        {/* Empty state */}
        {!loading && !error && projects.length === 0 && (
          <EmptyState
            title={`"${activeTab}" 暂无作品`}
            description={activeTab === '关注' ? '关注其他创作者后，他们的作品会出现在这里' : '还没有作品，快来成为第一个创作者吧'}
          />
        )}

        {/* Projects grid */}
        {!loading && !error && projects.length > 0 && (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/canvas/share?id=${project.id}`}
                className="break-inside-avoid mb-4 group block"
              >
                <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden hover:border-zinc-600 transition-colors">
                  <div className="aspect-video bg-zinc-800/50 flex items-center justify-center">
                    {project.thumbnail ? (
                      <img
                        src={project.thumbnail}
                        alt={project.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-4xl text-muted-foreground/20 select-none">
                        {project.title[0]}
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-medium text-foreground truncate group-hover:text-violet-400 transition-colors">
                      {project.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">{project.author}</p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3 h-3" />
                        {project.likes.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {project.views.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
