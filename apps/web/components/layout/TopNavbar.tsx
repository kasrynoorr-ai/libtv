'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Sparkles, Pen } from 'lucide-react';

interface TopNavbarProps {
  projectTitle: string;
  onProjectTitleChange: (title: string) => void;
}

export function TopNavbar({ projectTitle, onProjectTitleChange }: TopNavbarProps) {
  const router = useRouter();
  return (
    <header className="h-14 border-b border-border bg-[#0a0a0f] flex items-center justify-between px-4 z-50">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm text-foreground">LibTV Clone</span>
        </div>
        <div className="h-4 w-px bg-border" />
        {/* Project Title */}
        <div className="relative">
          <Input
            value={projectTitle}
            onChange={(e) => onProjectTitleChange(e.target.value)}
            className="h-8 w-48 bg-transparent border-none text-sm text-muted-foreground hover:text-foreground focus:text-foreground focus:w-64 transition-all pl-2"
            placeholder="未命名项目"
          />
          <Pen className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* Center: Creation Button */}
      <div className="flex items-center gap-3">
        <Button
          onClick={() => router.push('/')}
          className="bg-primary hover:bg-primary/90 text-white gap-2 h-9 px-4"
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-sm">开始创作</span>
        </Button>
      </div>

      {/* Right: User */}
      <div className="flex items-center gap-3">
        <Avatar className="w-8 h-8 cursor-pointer">
          <AvatarFallback className="bg-secondary text-xs text-muted-foreground">
            U
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
