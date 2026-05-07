'use client';

import React, { useState, useEffect } from 'react';
import { TopToolbar } from '@/components/canvas/TopToolbar';
import { LeftSidebar } from '@/components/canvas/LeftSidebar';
import { BottomStatusBar } from '@/components/canvas/BottomStatusBar';
import { RightPropertyPanel } from '@/components/panels/RightPropertyPanel';
import { useCanvasStore } from '@/hooks/useCanvasStore';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const selectedNodeId = useCanvasStore((s) => s.selectedNodeId);

  // Auto-open panel when a node is selected
  useEffect(() => {
    if (selectedNodeId) setRightPanelOpen(true);
  }, [selectedNodeId]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-zinc-950 flex flex-col">
      {/* Top Toolbar — fixed */}
      <TopToolbar />

      {/* Main Content Area */}
      <div className="flex flex-1 pt-16 pb-12 overflow-hidden">
        {/* Canvas Area — with left margin for sidebar */}
        <main className="flex-1 relative overflow-hidden bg-zinc-950 ml-[280px]">
          {children}
        </main>

        {/* Right Property Panel */}
        <RightPropertyPanel
          isOpen={rightPanelOpen}
          onToggle={() => setRightPanelOpen(!rightPanelOpen)}
        />
      </div>

      {/* Bottom Status Bar — fixed */}
      <BottomStatusBar />

      {/* Left Sidebar — fixed position overlay */}
      <LeftSidebar />
    </div>
  );
}
