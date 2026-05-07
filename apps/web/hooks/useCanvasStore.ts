import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { CanvasState, CanvasNode, CanvasEdge, NodeType } from '@/types/canvas';
import { assemblePrompt } from '@/lib/prompt-engine';
import type { CharacterNodeData, ScriptRowData } from '@/types/nodes';

const initialState = {
  viewport: { x: 0, y: 0, zoom: 1 },
  nodes: [] as CanvasNode[],
  selectedNodeId: null as string | null,
  edges: [] as CanvasEdge[],
  selectedEdgeId: null as string | null,
  isConnecting: false,
  connectionStart: null as { nodeId: string; handleId: string } | null,
  connectionEnd: null as { x: number; y: number } | null,
};

export const useCanvasStore = create<CanvasState>()(
  immer((set, get) => ({
    ...initialState,

    setViewport: (partial) =>
      set((state) => {
        Object.assign(state.viewport, partial);
      }),

    addNode: (type, position) => {
      const id = crypto.randomUUID();
      const nodeSizes: Record<NodeType, { width: number; height: number }> = {
        text: { width: 280, height: 360 },
        image: { width: 320, height: 420 },
        video: { width: 320, height: 380 },
        audio: { width: 280, height: 280 },
        script: { width: 480, height: 480 },
        video_composite: { width: 360, height: 320 },
        character: { width: 260, height: 280 },
      };
      const size = nodeSizes[type] || { width: 280, height: 200 };

      const node: CanvasNode = {
        id,
        type,
        position,
        data: {},
        selected: false,
        ...size,
      };

      set((state) => {
        // Deselect all existing nodes
        state.nodes.forEach((n) => (n.selected = false));
        state.nodes.push(node);
        state.selectedNodeId = id;
      });

      return node;
    },

    updateNodePosition: (id, position) =>
      set((state) => {
        const node = state.nodes.find((n) => n.id === id);
        if (node) {
          node.position = position;
        }
      }),

    updateNodeData: (id, data) =>
      set((state) => {
        const node = state.nodes.find((n) => n.id === id);
        if (node) {
          Object.assign(node.data, data);
        }
      }),

    selectNode: (id) =>
      set((state) => {
        state.nodes.forEach((n) => (n.selected = n.id === id));
        state.selectedNodeId = id;
        // Deselect edge when selecting node
        if (id) {
          state.selectedEdgeId = null;
        }
      }),

    deleteNode: (id) =>
      set((state) => {
        state.nodes = state.nodes.filter((n) => n.id !== id);
        // Also remove connected edges
        state.edges = state.edges.filter(
          (e) => e.source !== id && e.target !== id
        );
        if (state.selectedNodeId === id) {
          state.selectedNodeId = null;
        }
      }),

    duplicateNode: (id) => {
      const state = get();
      const original = state.nodes.find((n) => n.id === id);
      if (!original) return null;

      const newNode: CanvasNode = {
        ...original,
        id: crypto.randomUUID(),
        position: {
          x: original.position.x + 50,
          y: original.position.y + 50,
        },
        selected: true,
        data: { ...original.data },
      };

      set((state) => {
        state.nodes.forEach((n) => (n.selected = false));
        state.nodes.push(newNode);
        state.selectedNodeId = newNode.id;
      });

      return newNode;
    },

    addEdge: (edgeData) => {
      const id = crypto.randomUUID();
      const edge: CanvasEdge = { id, ...edgeData };
      set((state) => {
        state.edges.push(edge);
      });
      return edge;
    },

    selectEdge: (id) =>
      set((state) => {
        state.edges.forEach((e) => (e.selected = e.id === id));
        state.selectedEdgeId = id;
        if (id) {
          state.selectedNodeId = null;
        }
      }),

    deleteEdge: (id) =>
      set((state) => {
        state.edges = state.edges.filter((e) => e.id !== id);
        if (state.selectedEdgeId === id) {
          state.selectedEdgeId = null;
        }
      }),

    startConnection: (nodeId, handleId) =>
      set((state) => {
        state.isConnecting = true;
        state.connectionStart = { nodeId, handleId };
      }),

    updateConnectionEnd: (x, y) =>
      set((state) => {
        if (state.isConnecting) {
          state.connectionEnd = { x, y };
        }
      }),

    endConnection: () =>
      set((state) => {
        state.isConnecting = false;
        state.connectionStart = null;
        state.connectionEnd = null;
      }),

    completeConnection: (targetNodeId, targetHandleId) => {
      const state = get();
      if (!state.connectionStart) return;

      // Prevent self-connections and duplicate inputs
      if (state.connectionStart.nodeId === targetNodeId) {
        get().endConnection();
        return;
      }

      // Check if target handle already has an incoming connection
      const existingEdge = state.edges.find(
        (e) =>
          e.target === targetNodeId && e.targetHandle === targetHandleId
      );
      if (existingEdge) {
        get().endConnection();
        return;
      }

      get().addEdge({
        source: state.connectionStart.nodeId,
        sourceHandle: state.connectionStart.handleId,
        target: targetNodeId,
        targetHandle: targetHandleId,
      });

      // ── Auto-injection on connection ──────────────────────────
      const sourceNode = state.nodes.find((n) => n.id === state.connectionStart!.nodeId);
      const targetNode = state.nodes.find((n) => n.id === targetNodeId);
      if (sourceNode && targetNode) {
        const sourceData = sourceNode.data || {};
        const targetData = targetNode.data || {};

        // character → image/video: inject description + consistency params
        if (sourceNode.type === 'character' && (targetNode.type === 'image' || targetNode.type === 'video')) {
          const charData = sourceData as CharacterNodeData;
          const promptContext = {
            characterRef: charData,
          };
          const basePrompt = targetData.prompt || targetData.visualDesc || '';
          const assembledPrompt = assemblePrompt(basePrompt, promptContext);
          set((s) => {
            const tgt = s.nodes.find((n) => n.id === targetNodeId);
            if (tgt) {
              tgt.data.prompt = assembledPrompt;
              tgt.data.autoInjected = true;
            }
          });
        }

        // script → image/video: copy first row's visualDesc to target prompt
        if (sourceNode.type === 'script' && (targetNode.type === 'image' || targetNode.type === 'video')) {
          const rows: ScriptRowData[] = sourceData.rows || [];
          if (rows.length > 0) {
            const firstRow = rows[0];
            // Build prompt context from first script row
            const promptContext = {
              visualDesc: firstRow.visualDesc,
              cameraMove: firstRow.cameraMove,
              shotType: firstRow.shotType,
              emotion: firstRow.emotion,
            };
            const assembledPrompt = assemblePrompt(firstRow.visualDesc, promptContext);
            set((s) => {
              const tgt = s.nodes.find((n) => n.id === targetNodeId);
              if (tgt) {
                tgt.data.prompt = assembledPrompt;
                tgt.data.autoInjected = true;
              }
            });
          }
        }

        // audio → video: sync duration
        if (sourceNode.type === 'audio' && targetNode.type === 'video') {
          const audioDuration = sourceData.duration || 10;
          set((s) => {
            const tgt = s.nodes.find((n) => n.id === targetNodeId);
            if (tgt) {
              tgt.data.duration = audioDuration;
              tgt.data.autoInjected = true;
            }
          });
        }
      }

      get().endConnection();
    },
  }))
);
