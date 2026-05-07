'use client';

import { useCallback } from 'react';
import { useCanvasStore } from './useCanvasStore';

/**
 * Manages the connection workflow state.
 * Provides: start → update (mouse move) → complete or cancel.
 */
export function useConnection() {
  const isConnecting = useCanvasStore((s) => s.isConnecting);
  const connectionStart = useCanvasStore((s) => s.connectionStart);
  const connectionEnd = useCanvasStore((s) => s.connectionEnd);
  const startConnection = useCanvasStore((s) => s.startConnection);
  const updateConnectionEnd = useCanvasStore((s) => s.updateConnectionEnd);
  const endConnection = useCanvasStore((s) => s.endConnection);
  const completeConnection = useCanvasStore((s) => s.completeConnection);

  /** Begin drawing a connection from a port */
  const begin = useCallback(
    (nodeId: string, handleId: string) => {
      startConnection(nodeId, handleId);
    },
    [startConnection]
  );

  /** Cancel the current connection */
  const cancel = useCallback(() => {
    endConnection();
  }, [endConnection]);

  /** Finish connection to a target port */
  const finish = useCallback(
    (targetNodeId: string, targetHandleId: string) => {
      completeConnection(targetNodeId, targetHandleId);
    },
    [completeConnection]
  );

  return {
    isConnecting,
    connectionStart,
    connectionEnd,
    begin,
    cancel,
    finish,
    updateConnectionEnd,
  };
}
