'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Copy, Check, Globe, Lock } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
}

export function ShareModal({ isOpen, onClose, projectId }: ShareModalProps) {
  const [isPublic, setIsPublic] = useState(true);
  const [copied, setCopied] = useState(false);

  const shareUrl = projectId
    ? `${window.location.origin}/canvas/share?id=${projectId}`
    : '请先保存项目';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const input = document.querySelector('#share-url') as HTMLInputElement;
      input?.select();
      document.execCommand('copy');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-zinc-900 border-zinc-700">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-violet-400" />
            分享项目
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Public/Private Toggle */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
            <button
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                isPublic ? 'bg-violet-600 text-white' : 'text-muted-foreground'
              }`}
              onClick={() => setIsPublic(true)}
            >
              <Globe className="w-3.5 h-3.5" />
              公开
            </button>
            <button
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                !isPublic ? 'bg-zinc-700 text-foreground' : 'text-muted-foreground'
              }`}
              onClick={() => setIsPublic(false)}
            >
              <Lock className="w-3.5 h-3.5" />
              仅链接
            </button>
          </div>

          {/* Share URL */}
          <div className="flex items-center gap-2">
            <Input
              id="share-url"
              value={shareUrl}
              readOnly
              className="flex-1 h-9 text-xs bg-zinc-800 border-zinc-700"
            />
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={handleCopy}
            >
              {copied ? (
                <Check className="w-4 h-4 text-green-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>

          <p className="text-xs text-muted-foreground/60">
            {isPublic
              ? '任何人都可以通过链接查看此项目'
              : '只有知道链接的人可以查看此项目'}
          </p>
        </div>

        <div className="flex justify-end">
          <Button onClick={onClose}>完成</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
