'use client';

import React, { useEffect, useRef } from 'react';
import { Copy, Trash2, Download } from 'lucide-react';

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onExport?: () => void;
}

export function ContextMenu({
  x,
  y,
  onClose,
  onDuplicate,
  onDelete,
  onExport,
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="fixed z-[200] w-48 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl py-1"
      style={{ left: x, top: y }}
    >
      {onDuplicate && (
        <button
          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-muted-foreground hover:bg-zinc-800 hover:text-foreground transition-colors"
          onClick={() => { onDuplicate(); onClose(); }}
        >
          <Copy className="w-3.5 h-3.5" />
          复制节点
        </button>
      )}
      {onExport && (
        <button
          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-muted-foreground hover:bg-zinc-800 hover:text-foreground transition-colors"
          onClick={() => { onExport(); onClose(); }}
        >
          <Download className="w-3.5 h-3.5" />
          导出
        </button>
      )}
      <div className="h-px bg-zinc-800 my-1" />
      {onDelete && (
        <button
          className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-400 hover:bg-zinc-800 transition-colors"
          onClick={() => { onDelete(); onClose(); }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          删除
        </button>
      )}
    </div>
  );
}
