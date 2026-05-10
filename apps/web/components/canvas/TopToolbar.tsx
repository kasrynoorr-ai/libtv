'use client';

import React, { useState } from 'react';
import {
  Save,
  Share2,
  Bell,
  Undo2,
  Redo2,
  Sparkles,
  Settings,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCanvasStore } from '@/hooks/useCanvasStore';

export function TopToolbar() {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const [toast, setToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });

  const showToast = (msg: string) => {
    setToast({ message: msg, show: true });
    setTimeout(() => setToast({ message: '', show: false }), 2000);
  };

  const handleSave = () => {
    // Save project to localStorage
    try {
      const project = {
        nodes,
        edges,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem('libtv_current_project', JSON.stringify(project));
      setSaved(true);
      showToast('项目已保存');
      setTimeout(() => setSaved(false), 2000);
    } catch {
      showToast('保存失败');
    }
  };

  const handleShare = () => {
    const projectData = { nodes, edges };
    const encoded = btoa(JSON.stringify(projectData));
    const url = `${window.location.origin}/canvas/share?data=${encoded}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast('分享链接已复制到剪贴板');
    }).catch(() => {
      showToast('复制失败，请手动复制');
    });
  };

  const undo = useCanvasStore((s) => s.undo);
  const redo = useCanvasStore((s) => s.redo);
  const undoStack = useCanvasStore((s) => s.undoStack);
  const redoStack = useCanvasStore((s) => s.redoStack);

  const handleUndo = () => {
    undo();
    showToast('撤销');
  };

  const handleRedo = () => {
    redo();
    showToast('重做');
  };

  const handleOpenSkills = () => {
    router.push('/dashboard?tab=ollama');
  };

  const handleOpenProjectSettings = () => {
    router.push('/dashboard?tab=settings');
  };

  return (
    <header className="fixed top-0 left-0 right-0 h-16 z-50 bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-800">
      <div className="h-full px-4 flex items-center justify-between">
        {/* Left: Logo + Project Name */}
        <div className="flex items-center gap-4">
          {/* LibTV Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">L</span>
            </div>
            <span className="text-lg font-bold text-zinc-100">LibTV</span>
          </div>

          {/* Separator */}
          <div className="w-px h-6 bg-zinc-800" />

          {/* Project name */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-zinc-400">未命名项目</span>
            <button
              onClick={handleOpenProjectSettings}
              className="p-1 hover:bg-zinc-800 rounded"
              title="项目设置"
            >
              <Settings className="w-3 h-3 text-zinc-500" />
            </button>
          </div>
        </div>

        {/* Center: LibTV Skills button */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenSkills}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors text-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>LibTV Skills</span>
          </button>
        </div>

        {/* Right: Action buttons */}
        <div className="flex items-center gap-2">
          {/* Undo / Redo */}
          <button
            onClick={handleUndo}
            className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
            title="撤销"
          >
            <Undo2 className="w-4 h-4 text-zinc-400" />
          </button>
          <button
            onClick={handleRedo}
            className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
            title="重做"
          >
            <Redo2 className="w-4 h-4 text-zinc-400" />
          </button>

          <div className="w-px h-6 bg-zinc-800 mx-1" />

          {/* Save */}
          <button
            onClick={handleSave}
            className={`p-2 hover:bg-zinc-800 rounded-lg transition-colors relative ${saved ? 'text-emerald-400' : ''}`}
            title="保存"
          >
            <Save className="w-4 h-4 text-zinc-400" />
          </button>

          {/* Share */}
          <button
            onClick={handleShare}
            className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
            title="分享"
          >
            <Share2 className="w-4 h-4 text-zinc-400" />
          </button>

          {/* Notifications */}
          <button
            onClick={() => showToast('暂无新通知')}
            className="p-2 hover:bg-zinc-800 rounded-lg transition-colors relative"
            title="通知"
          >
            <Bell className="w-4 h-4 text-zinc-400" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-zinc-950" />
          </button>

          <div className="w-px h-6 bg-zinc-800 mx-1" />

          {/* Admin Dashboard */}
          <button
            onClick={() => router.push('/dashboard')}
            className="p-2 hover:bg-zinc-800 rounded-lg transition-colors relative group"
            title="管理后台"
          >
            <BarChart3 className="w-4 h-4 text-zinc-400 group-hover:text-violet-400" />
          </button>

          <div className="w-px h-6 bg-zinc-800 mx-1" />

          {/* Member store */}
          <button
            onClick={() => showToast('会员功能开发中')}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors flex items-center gap-2"
          >
            <div className="w-4 h-4 rounded bg-gradient-to-br from-cyan-500 to-blue-500" />
            <span className="text-sm text-zinc-300">会员超市</span>
          </button>

          {/* Member center */}
          <button
            onClick={() => showToast('会员功能开发中')}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-600/20 to-orange-600/20 border border-amber-600/30 hover:from-amber-600/30 hover:to-orange-600/30 transition-colors flex items-center gap-2"
          >
            <span className="text-xs text-amber-400">限时 35 折</span>
            <span className="text-sm text-zinc-300">会员中心</span>
            <span className="text-xs text-zinc-400">⚡ 1,870</span>
          </button>

          {/* Avatar */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 ml-2" />
        </div>
      </div>

      {/* Toast notification */}
      {toast.show && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full mt-2 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl z-50 text-xs text-zinc-200 flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          {toast.message}
        </div>
      )}
    </header>
  );
}
