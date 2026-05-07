'use client';

import { useCallback, useState } from 'react';
import { useCanvasStore } from './useCanvasStore';

interface ProjectData {
  nodes: any[];
  edges: any[];
  viewport: { x: number; y: number; zoom: number };
  savedAt: string;
  name?: string;
}

const STORAGE_KEY = 'libtv_current_project';

export function useProjectPersistence() {
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const viewport = useCanvasStore((s) => s.viewport);

  /** Save current project to localStorage */
  const saveProject = useCallback(
    (name?: string) => {
      try {
        const project: ProjectData = {
          nodes: JSON.parse(JSON.stringify(nodes)),
          edges: JSON.parse(JSON.stringify(edges)),
          viewport: { ...viewport },
          savedAt: new Date().toISOString(),
          name,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
        setLastSaved(project.savedAt);
        return true;
      } catch {
        return false;
      }
    },
    [nodes, edges, viewport]
  );

  /** Load project from localStorage */
  const loadProject = useCallback((): ProjectData | null => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ProjectData;
    } catch {
      return null;
    }
  }, []);

  /** Check if a saved project exists */
  const hasSavedProject = useCallback((): boolean => {
    try {
      return localStorage.getItem(STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  }, []);

  /** Clear saved project */
  const clearProject = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setLastSaved(null);
    } catch {}
  }, []);

  return {
    saveProject,
    loadProject,
    hasSavedProject,
    clearProject,
    lastSaved,
  };
}
