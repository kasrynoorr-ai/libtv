'use client';

import React, { useCallback, useState } from 'react';
import type { NodeType } from '@/types/canvas';

interface PortHandleProps {
  nodeId: string;
  handleId: string;
  position: 'left' | 'right';
  type: NodeType;
  isConnected?: boolean;
  onStartConnection: (nodeId: string, handleId: string) => void;
  onEndConnection: (nodeId: string, handleId: string) => void;
}

const PORT_COLORS: Record<NodeType, string> = {
  text: '#a78bfa',
  image: '#60a5fa',
  video: '#f472b6',
  audio: '#34d399',
  script: '#fb923c',
  video_composite: '#f472b6',
  character: '#34d399',
};

export function PortHandle({
  nodeId,
  handleId,
  position,
  type,
  isConnected = false,
  onStartConnection,
  onEndConnection,
}: PortHandleProps) {
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (position === 'right') {
        // Right port (output): start dragging a connection line
        onStartConnection(nodeId, handleId);
      }
    },
    [position, nodeId, handleId, onStartConnection]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (position === 'left') {
        // Left port (input): completes a connection dragged from another node
        onEndConnection(nodeId, handleId);
      }
    },
    [position, nodeId, handleId, onEndConnection]
  );

  const portColor = PORT_COLORS[type] || '#6b7280';

  return (
    <div
      className={`absolute flex items-center ${
        position === 'left' ? 'left-0 -translate-x-1/2' : 'right-0 translate-x-1/2'
      } top-1/2 -translate-y-1/2`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className="rounded-full transition-all duration-150 cursor-crosshair"
        style={{
          width: isHovered ? 14 : 10,
          height: isHovered ? 14 : 10,
          backgroundColor: portColor,
          boxShadow: isHovered
            ? `0 0 8px ${portColor}40`
            : isConnected
              ? `0 0 4px ${portColor}60`
              : 'none',
          border: `2px solid ${portColor}`,
        }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
      />
    </div>
  );
}
