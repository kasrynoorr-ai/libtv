'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { screenToCanvas, clampZoom } from '@/lib/coordinates';
import { GridBackground } from './GridBackground';
import { MiniMap } from './MiniMap';
import { NodeRenderer } from './NodeRenderer';
import { EdgeRenderer } from './EdgeRenderer';
import { ConnectionLine } from './ConnectionLine';
import { ConnectionContextMenu } from './ConnectionContextMenu';
import type { NodeType } from '@/types/canvas';

export function InfiniteCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);

  const viewport = useCanvasStore((s) => s.viewport);
  const nodes = useCanvasStore((s) => s.nodes);
  const edges = useCanvasStore((s) => s.edges);
  const isConnecting = useCanvasStore((s) => s.isConnecting);
  const connectionStart = useCanvasStore((s) => s.connectionStart);
  const setViewport = useCanvasStore((s) => s.setViewport);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const selectEdge = useCanvasStore((s) => s.selectEdge);
  const deleteNode = useCanvasStore((s) => s.deleteNode);
  const deleteEdge = useCanvasStore((s) => s.deleteEdge);
  const updateConnectionEnd = useCanvasStore((s) => s.updateConnectionEnd);
  const endConnection = useCanvasStore((s) => s.endConnection);
  const addNode = useCanvasStore((s) => s.addNode);
  const addEdge = useCanvasStore((s) => s.addEdge);

  // Tracking refs
  const isPanning = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });
  const panStartViewport = useRef({ x: 0, y: 0 });

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions((prev) => {
          if (prev.width === width && prev.height === height) return prev;
          return { width, height };
        });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

      if (e.code === 'Space' && !isInput) {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      if ((e.code === 'Delete' || e.code === 'Backspace') && !isInput) {
        const state = useCanvasStore.getState();
        if (state.selectedEdgeId) {
          e.preventDefault();
          deleteEdge(state.selectedEdgeId);
        } else if (state.selectedNodeId) {
          e.preventDefault();
          deleteNode(state.selectedNodeId);
        }
        return;
      }

      if (e.code === 'Escape') {
        if (isConnecting) {
          endConnection();
        } else {
          selectNode(null);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD' && !isInput) {
        e.preventDefault();
        const state = useCanvasStore.getState();
        if (state.selectedNodeId) {
          useCanvasStore.getState().duplicateNode(state.selectedNodeId);
        }
        return;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
        isPanning.current = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isConnecting, selectNode, selectEdge, deleteNode, deleteEdge, endConnection]);

  const canPan = spacePressed;

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 15;
      if (e.deltaMode === 2) delta *= 100;

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const currentViewport = useCanvasStore.getState().viewport;
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = Math.pow(2, -delta * 0.002);
      const newZoom = clampZoom(currentViewport.zoom * zoomFactor);
      const scale = newZoom / currentViewport.zoom;
      setViewport({
        x: mouseX - scale * (mouseX - currentViewport.x),
        y: mouseY - scale * (mouseY - currentViewport.y),
        zoom: newZoom,
      });
    },
    [setViewport]
  );

  // Mouse down
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const isPanTrigger = e.button === 1 || (e.button === 0 && canPan);
      if (!isPanTrigger) return;

      e.preventDefault();
      isPanning.current = true;
      lastMousePos.current = { x: e.clientX, y: e.clientY };
      panStartViewport.current = { x: viewport.x, y: viewport.y };
    },
    [canPan, viewport]
  );

  // Mouse move
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning.current) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        setViewport({
          x: panStartViewport.current.x + dx,
          y: panStartViewport.current.y + dy,
        });
      }
      if (isConnecting) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          const canvasPos = screenToCanvas(
            e.clientX - rect.left,
            e.clientY - rect.top,
            useCanvasStore.getState().viewport
          );
          updateConnectionEnd(canvasPos.x, canvasPos.y);
        }
      }
    },
    [setViewport, isConnecting, updateConnectionEnd]
  );

  const handleMouseUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isPanning.current = false;
  }, []);

  // Canvas click: deselect or show context menu when connecting
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent) => {
      // When in connection mode, clicking empty space shows context menu
      if (isConnecting && connectionStart) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          const canvasPos = screenToCanvas(
            e.clientX - rect.left,
            e.clientY - rect.top,
            useCanvasStore.getState().viewport
          );
          setContextMenuPos({ x: canvasPos.x, y: canvasPos.y });
        }
        return;
      }
      // Normal click: deselect
      selectNode(null);
      selectEdge(null);
    },
    [isConnecting, connectionStart, selectNode, selectEdge]
  );

  // Context menu: Create node from connection
  const handleContextMenuSelect = useCallback(
    (type: NodeType) => {
      if (!contextMenuPos || !connectionStart) return;

      const newNode = addNode(type, {
        x: contextMenuPos.x - 140,
        y: contextMenuPos.y - 60,
      });

      if (!newNode) return;

      // Auto-connect from source port
      addEdge({
        source: connectionStart.nodeId,
        sourceHandle: connectionStart.handleId,
        target: newNode.id,
        targetHandle: `${type}-input`,
      });

      // End connection state
      endConnection();
      setContextMenuPos(null);

      // Select the new node (RightPanel listens to selectedNodeId)
      selectNode(newNode.id);
    },
    [contextMenuPos, connectionStart, addNode, addEdge, endConnection, selectNode]
  );

  const handleCloseContextMenu = useCallback(() => {
    setContextMenuPos(null);
    endConnection();
  }, [endConnection]);

  // Context menu prevention
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  // Get source node info for the menu
  const sourceNode = connectionStart
    ? nodes.find((n) => n.id === connectionStart.nodeId)
    : null;

  return (
    <>
      <div className="flex flex-1 h-full overflow-hidden">
        {/* Main canvas area */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden"
          style={{
            cursor: isPanning.current
              ? 'grabbing'
              : canPan
                ? 'grab'
                : isConnecting
                  ? 'crosshair'
                  : 'default',
          }}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onClick={handleCanvasClick}
          onContextMenu={handleContextMenu}
        >
          {/* Grid Background */}
          {dimensions.width > 0 && dimensions.height > 0 && (
            <GridBackground
              viewport={viewport}
              width={dimensions.width}
              height={dimensions.height}
            />
          )}

          {/* Canvas Layer */}
          <div
            className="absolute inset-0"
            style={{
              transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
              transformOrigin: '0 0',
              pointerEvents: 'none',
            }}
          >
            {/* SVG Edge Layer */}
            <div className="absolute inset-0" style={{ pointerEvents: 'auto' }}>
              <EdgeRenderer />
            </div>

            {/* Connection drag line */}
            <ConnectionLine />

            {/* Nodes */}
            <div style={{ pointerEvents: 'auto' }}>
              <NodeRenderer />
            </div>
          </div>

          {/* MiniMap */}
          {dimensions.width > 0 && (
            <MiniMap
              viewport={viewport}
              nodes={nodes}
              containerWidth={dimensions.width}
              containerHeight={dimensions.height}
            />
          )}

          {/* Connection context menu */}
          {contextMenuPos && connectionStart && (
            <ConnectionContextMenu
              position={contextMenuPos}
              sourceNodeName={sourceNode?.type || '节点'}
              onSelect={handleContextMenuSelect}
              onClose={handleCloseContextMenu}
              viewport={viewport}
            />
          )}
        </div>
      </div>
    </>
  );
}
