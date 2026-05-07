'use client';

import React, { useCallback } from 'react';
import { useCanvasStore } from '@/hooks/useCanvasStore';
import { TextNode } from '@/components/nodes/TextNode';
import { ImageNode } from '@/components/nodes/ImageNode';
import { VideoNode } from '@/components/nodes/VideoNode';
import { AudioNode } from '@/components/nodes/AudioNode';
import { ScriptNode } from '@/components/nodes/ScriptNode';
import { VideoCompositeNode } from '@/components/nodes/VideoCompositeNode';
import { CharacterNode } from '@/components/nodes/CharacterNode';
import type { CanvasNode, NodeType } from '@/types/canvas';

const NODE_COMPONENTS: Record<NodeType, React.ComponentType<any>> = {
  text: TextNode,
  image: ImageNode,
  video: VideoNode,
  audio: AudioNode,
  script: ScriptNode,
  video_composite: VideoCompositeNode,
  character: CharacterNode,
};

export function NodeRenderer() {
  const nodes = useCanvasStore((s) => s.nodes);
  const viewport = useCanvasStore((s) => s.viewport);
  const selectNode = useCanvasStore((s) => s.selectNode);
  const updateNodePosition = useCanvasStore((s) => s.updateNodePosition);
  const deleteNode = useCanvasStore((s) => s.deleteNode);
  const startConnection = useCanvasStore((s) => s.startConnection);
  const completeConnection = useCanvasStore((s) => s.completeConnection);

  // Expose zoom to node components via a ref-based approach
  React.useEffect(() => {
    (window as any).__canvasViewport = viewport;
  }, [viewport]);

  const handleMove = useCallback(
    (id: string, position: { x: number; y: number }) => {
      updateNodePosition(id, position);
    },
    [updateNodePosition]
  );

  const handleStartConnection = useCallback(
    (nodeId: string, handleId: string) => {
      startConnection(nodeId, handleId);
    },
    [startConnection]
  );

  const handleEndConnection = useCallback(
    (targetNodeId: string, targetHandleId: string) => {
      completeConnection(targetNodeId, targetHandleId);
    },
    [completeConnection]
  );

  return (
    <>
      {nodes.map((node: CanvasNode) => {
        const NodeComponent = NODE_COMPONENTS[node.type];
        if (!NodeComponent) return null;

        return (
          <NodeComponent
            key={node.id}
            node={node}
            selected={node.selected || false}
            onSelect={selectNode}
            onMove={handleMove}
            onStartConnection={handleStartConnection}
            onEndConnection={handleEndConnection}
            onDelete={deleteNode}
          />
        );
      })}
    </>
  );
}
