'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Lock, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function SharePage() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get('id');

  return (
    <div className="h-screen bg-[#0a0a0f] flex flex-col">
      {/* Read-only banner */}
      <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center justify-center gap-2">
        <Lock className="w-3.5 h-3.5 text-amber-400" />
        <span className="text-xs text-amber-400">只读模式 - 此项目为分享视图</span>
      </div>

      {/* Minimal navbar */}
      <div className="flex items-center justify-between px-4 h-12 border-b border-border bg-[#13131f]">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </Button>
        </Link>

        <span className="text-sm text-muted-foreground">
          {projectId ? `项目 #${projectId.slice(0, 8)}` : '未命名项目'}
        </span>

        <div className="w-20" />
      </div>

      {/* Read-only canvas area */}
      <div className="flex-1 relative flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary flex items-center justify-center">
            <Lock className="w-8 h-8 text-muted-foreground/50" />
          </div>
          <div>
            <h2 className="text-sm font-medium text-muted-foreground">
              项目分享视图
            </h2>
            <p className="text-xs text-muted-foreground/50 mt-1">
              此页面为只读模式，展示分享项目的完整画布内容
            </p>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm" className="mt-2">
              开始创作
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
