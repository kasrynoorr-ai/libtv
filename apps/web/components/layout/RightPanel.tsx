'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { X, MousePointer2, Move, ZoomIn, ZoomOut, Trash2, Copy } from 'lucide-react';

interface RightPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  selectedNode: any | null;
}

export function RightPanel({ isOpen, onToggle, selectedNode }: RightPanelProps) {
  if (!isOpen) return null;

  return (
    <aside className="w-[320px] min-w-[320px] h-full bg-[#13131f] border-l border-border flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 border-b border-border">
        <h3 className="text-sm font-medium text-foreground">属性</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onToggle}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {!selectedNode ? (
        /* Default empty state */
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <MousePointer2 className="w-8 h-8 text-muted-foreground/30 mb-4" />
          <p className="text-sm text-muted-foreground mb-2">请选择一个节点</p>
          <p className="text-xs text-muted-foreground/50 leading-relaxed">
            点击画布上的节点查看和编辑属性
          </p>

          <Separator className="my-6 w-12" />

          {/* Shortcut hints */}
          <div className="w-full space-y-2">
            <h4 className="text-xs text-muted-foreground/50 uppercase tracking-wider mb-3">快捷键</h4>
            {[
              { key: 'Space + 拖拽', desc: '平移画布' },
              { key: '滚轮', desc: '缩放画布' },
              { key: 'Delete', desc: '删除选中节点' },
              { key: 'Tab', desc: '切换属性面板' },
            ].map((shortcut) => (
              <div key={shortcut.key} className="flex items-center justify-between text-xs">
                <kbd className="px-1.5 py-0.5 bg-secondary rounded text-[10px] text-muted-foreground font-mono">
                  {shortcut.key}
                </kbd>
                <span className="text-muted-foreground/60">{shortcut.desc}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Node properties - will be expanded in Phase 3 */
        <ScrollArea className="flex-1 px-4 py-4">
          <div className="space-y-4">
            {/* Node Info */}
            <div>
              <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">节点信息</h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">类型</span>
                  <span className="text-foreground capitalize">{selectedNode.type}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">ID</span>
                  <span className="text-foreground font-mono text-[10px]">{selectedNode.id?.slice(0, 8)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">位置</span>
                  <span className="text-foreground font-mono text-[10px]">
                    ({Math.round(selectedNode.position?.x || 0)}, {Math.round(selectedNode.position?.y || 0)})
                  </span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Actions */}
            <div>
              <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">操作</h4>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 gap-2">
                  <Copy className="w-3 h-3" />
                  复制
                </Button>
                <Button variant="destructive" size="sm" className="flex-1 gap-2">
                  <Trash2 className="w-3 h-3" />
                  删除
                </Button>
              </div>
            </div>
          </div>
        </ScrollArea>
      )}
    </aside>
  );
}
