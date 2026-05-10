'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Folder, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { CardGridSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/EmptyState';

interface Project {
  id: string;
  title: string;
  updatedAt: string;
  thumbnail: string | null;
}

async function fetchProjects(): Promise<Project[]> {
  await new Promise((r) => setTimeout(r, 500 + Math.random() * 300));

  // TODO: Replace with actual API call:
  // const res = await fetch('/api/projects');
  // const { data } = await res.json();
  // return data.projects;

  return [
    { id: '1', title: '产品宣传视频', updatedAt: '2024-01-15', thumbnail: null },
    { id: '2', title: '短视频创作', updatedAt: '2024-01-14', thumbnail: null },
    { id: '3', title: '动画短片', updatedAt: '2024-01-13', thumbnail: null },
  ];
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProjects();
      setProjects(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载项目列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-foreground">
      {/* Header */}
      <div className="border-b border-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-lg font-semibold">我的项目</h1>
              <button
                onClick={loadProjects}
                disabled={loading}
                className="p-1.5 rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-zinc-500 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">管理你的所有创作项目</p>
          </div>
          <Link href="/">
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              新建项目
            </Button>
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mb-4" />
            <p className="text-sm text-zinc-400 mb-4">{error}</p>
            <Button variant="outline" onClick={loadProjects}>重试</Button>
          </div>
        )}

        {loading && !error && (
          <CardGridSkeleton count={4} columns={4} />
        )}

        {!loading && !error && projects.length === 0 && (
          <EmptyState
            title="还没有项目"
            description="点击「新建项目」开始你的第一个创作"
            action={
              <Link href="/">
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  新建项目
                </Button>
              </Link>
            }
          />
        )}

        {!loading && !error && projects.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {projects.map((project) => (
              <Link key={project.id} href="/">
                <div className="group cursor-pointer">
                  <div className="aspect-video bg-zinc-900 rounded-xl border border-zinc-800 group-hover:border-zinc-600 transition-colors flex items-center justify-center overflow-hidden">
                    {project.thumbnail ? (
                      <img
                        src={project.thumbnail}
                        alt={project.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Folder className="w-12 h-12 text-muted-foreground/20 group-hover:text-muted-foreground/40 transition-colors" />
                    )}
                  </div>
                  <div className="mt-2">
                    <h3 className="text-sm font-medium text-foreground truncate">
                      {project.title}
                    </h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      {project.updatedAt}
                    </p>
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
