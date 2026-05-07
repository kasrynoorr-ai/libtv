'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Folder, Clock } from 'lucide-react';
import Link from 'next/link';

// Mock projects data
const MOCK_PROJECTS = [
  { id: '1', title: '产品宣传视频', updatedAt: '2024-01-15', thumbnail: null },
  { id: '2', title: '短视频创作', updatedAt: '2024-01-14', thumbnail: null },
  { id: '3', title: '动画短片', updatedAt: '2024-01-13', thumbnail: null },
];

export default function ProjectsPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-foreground">
      {/* Header */}
      <div className="border-b border-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">我的项目</h1>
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

      {/* Projects Grid */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {MOCK_PROJECTS.map((project) => (
            <Link key={project.id} href="/">
              <div className="group cursor-pointer">
                <div className="aspect-video bg-zinc-900 rounded-xl border border-zinc-800 group-hover:border-zinc-600 transition-colors flex items-center justify-center">
                  <Folder className="w-12 h-12 text-muted-foreground/20 group-hover:text-muted-foreground/40 transition-colors" />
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
      </div>
    </div>
  );
}
