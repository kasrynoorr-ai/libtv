'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useCanvasStore } from './useCanvasStore';

type WSEventHandler = (data: any) => void;

interface WSEventMap {
  'generation.progress': { nodeId: string; progress: number; stage: string };
  'generation.complete': { nodeId: string; result: any };
  'node.updated': { nodeId: string; data: any };
  error: { nodeId: string; error: string };
  connected: { sessionId: string };
}

type WSEventType = keyof WSEventMap;

const WS_PORT = 3001;

/**
 * Hook for connecting to the LibTV WebSocket server.
 * Provides real-time generation progress updates.
 *
 * Usage:
 *   const ws = useWebSocket();
 *   ws.on('generation.progress', ({ nodeId, progress }) => { ... });
 */
export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef<Map<WSEventType, Set<WSEventHandler>>>(new Map());
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionIdRef = useRef<string>('');
  const updateNodeData = useCanvasStore((s) => s.updateNodeData);

  const connect = useCallback(() => {
    // Don't connect on server side
    if (typeof window === 'undefined') return;

    // Generate or reuse session ID
    if (!sessionIdRef.current) {
      sessionIdRef.current = crypto.randomUUID();
    }

    const wsUrl = `ws://localhost:${WS_PORT}?sessionId=${sessionIdRef.current}`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WS] Connected to generation progress server');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          const { type, data } = msg;

          // Auto-handle progress updates to canvas store
          if (type === 'generation.progress' && data?.nodeId) {
            updateNodeData(data.nodeId, {
              generationProgress: data.progress,
              generationStage: data.stage,
            });
          }

          if (type === 'generation.complete' && data?.nodeId) {
            updateNodeData(data.nodeId, {
              status: 'completed',
              generationProgress: 100,
              ...(data.result?.url && { previewUrl: data.result.url }),
              ...(data.result?.url && { src: data.result.url }),
            });
          }

          if (type === 'error' && data?.nodeId) {
            updateNodeData(data.nodeId, {
              status: 'error',
              error: data.error,
            });
          }

          // Call registered handlers
          const handlers = handlersRef.current.get(type as WSEventType);
          if (handlers) {
            handlers.forEach((handler) => handler(data));
          }
        } catch {
          // Ignore malformed messages
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        // Auto-reconnect after 5s
        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, 5000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch {
      // Connection failed — will retry on next call
    }
  }, [updateNodeData]);

  const disconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const on = useCallback(<T extends WSEventType>(
    event: T,
    handler: (data: WSEventMap[T]) => void
  ) => {
    if (!handlersRef.current.has(event)) {
      handlersRef.current.set(event, new Set());
    }
    handlersRef.current.get(event)!.add(handler as WSEventHandler);

    // Return unsubscribe function
    return () => {
      handlersRef.current.get(event)?.delete(handler as WSEventHandler);
    };
  }, []);

  const off = useCallback(<T extends WSEventType>(
    event: T,
    handler: (data: WSEventMap[T]) => void
  ) => {
    handlersRef.current.get(event)?.delete(handler as WSEventHandler);
  }, []);

  const getSessionId = useCallback(() => sessionIdRef.current, []);

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { on, off, getSessionId, reconnect: connect, disconnect };
}

/**
 * Get the WebSocket session ID for use in API requests.
 */
export function getWebSocketSessionId(): string {
  if (typeof window === 'undefined') return '';
  const stored = sessionStorage.getItem('libtv_ws_session_id');
  if (stored) return stored;
  const newId = crypto.randomUUID();
  sessionStorage.setItem('libtv_ws_session_id', newId);
  return newId;
}
