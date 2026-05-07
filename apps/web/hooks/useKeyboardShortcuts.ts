'use client';

import { useEffect } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';

interface ShortcutConfig {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  handler: () => void;
  preventDefault?: boolean;
  /** Don't trigger when focus is in an input/textarea */
  skipWhenInput?: boolean;
}

/**
 * Global keyboard shortcuts hook.
 * Registers keyboard shortcuts for common canvas operations.
 */
export function useKeyboardShortcuts(shortcuts: ShortcutConfig[]) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      for (const shortcut of shortcuts) {
        const ctrlOrMeta = shortcut.ctrl || shortcut.meta;
        const isCtrlMatch = ctrlOrMeta
          ? e.ctrlKey || e.metaKey
          : !e.ctrlKey && !e.metaKey;
        const isShiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
        const isKeyMatch = e.code === shortcut.key || e.key === shortcut.key;

        if (isKeyMatch && isCtrlMatch && isShiftMatch) {
          // Skip when in input fields if configured
          if (shortcut.skipWhenInput) {
            const target = e.target as HTMLElement;
            if (
              target.tagName === 'INPUT' ||
              target.tagName === 'TEXTAREA' ||
              target.isContentEditable
            ) {
              continue;
            }
          }

          if (shortcut.preventDefault) {
            e.preventDefault();
          }

          shortcut.handler();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
}

/**
 * Default canvas shortcuts hook.
 * Includes: Delete, Ctrl+D, Ctrl+G, Ctrl+Enter, Escape
 */
export function useCanvasShortcuts() {
  const deleteNode = useCanvasStore((s) => s.deleteNode);
  const deleteEdge = useCanvasStore((s) => s.deleteEdge);
  const duplicateNode = useCanvasStore((s) => s.duplicateNode);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const selectEdge = useCanvasStore((s) => s.selectEdge);
  const endConnection = useCanvasStore((s) => s.endConnection);

  useKeyboardShortcuts([
    {
      key: 'Delete',
      handler: () => {
        const state = useCanvasStore.getState();
        if (state.selectedEdgeId) deleteEdge(state.selectedEdgeId);
        else if (state.selectedNodeId) deleteNode(state.selectedNodeId);
      },
      preventDefault: true,
      skipWhenInput: true,
    },
    {
      key: 'KeyD',
      ctrl: true,
      handler: () => {
        const state = useCanvasStore.getState();
        if (state.selectedNodeId) {
          duplicateNode(state.selectedNodeId);
        }
      },
      preventDefault: true,
      skipWhenInput: true,
    },
    {
      key: 'Escape',
      handler: () => {
        const state = useCanvasStore.getState();
        if (state.isConnecting) {
          endConnection();
        } else {
          selectNode(null);
          selectEdge(null);
        }
      },
      skipWhenInput: true,
    },
  ]);
}
