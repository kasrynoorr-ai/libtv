/**
 * WebSocket server for real-time progress updates.
 * Runs alongside the Next.js dev server on port 3001.
 *
 * Events:
 * - node.created: A new node was added to the canvas
 * - node.updated: A node's properties were updated
 * - generation.progress: AI generation progress update
 * - generation.complete: AI generation completed
 * - error: An error occurred
 */

import { WebSocketServer, WebSocket } from 'ws';

interface SessionSubscriber {
  sessionId: string;
  ws: WebSocket;
}

let wss: WebSocketServer | null = null;
const subscribers = new Map<string, Set<WebSocket>>();

/**
 * Initialize the WebSocket server on a specific port.
 */
export function initWebSocketServer(port = 3001): WebSocketServer {
  if (wss) return wss;

  wss = new WebSocketServer({ port });

  wss.on('connection', (ws: WebSocket, req) => {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const sessionId = url.searchParams.get('sessionId');

    if (sessionId) {
      if (!subscribers.has(sessionId)) {
        subscribers.set(sessionId, new Set());
      }
      subscribers.get(sessionId)!.add(ws);

      console.log(`[WS] Client connected to session: ${sessionId}`);
    }

    ws.on('close', () => {
      if (sessionId) {
        subscribers.get(sessionId)?.delete(ws);
        console.log(`[WS] Client disconnected from session: ${sessionId}`);
      }
    });

    ws.on('error', (err) => {
      console.error('[WS] Connection error:', err.message);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      data: { sessionId, timestamp: new Date().toISOString() },
    }));
  });

  console.log(`[WS] WebSocket server running on port ${port}`);
  return wss;
}

/**
 * Broadcast an event to all subscribers of a session.
 */
export function broadcastToSession(
  sessionId: string,
  event: string,
  payload: any
): void {
  const sessionSubs = subscribers.get(sessionId);
  if (!sessionSubs || sessionSubs.size === 0) return;

  const message = JSON.stringify({
    type: event,
    data: payload,
    timestamp: new Date().toISOString(),
  });

  sessionSubs.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

/**
 * Broadcast progress update for a generation task.
 */
export function broadcastProgress(
  sessionId: string,
  nodeId: string,
  progress: number,
  stage: string
): void {
  broadcastToSession(sessionId, 'generation.progress', {
    nodeId,
    progress,
    stage,
  });
}

/**
 * Broadcast generation completion.
 */
export function broadcastComplete(
  sessionId: string,
  nodeId: string,
  result: any
): void {
  broadcastToSession(sessionId, 'generation.complete', {
    nodeId,
    result,
  });
}

/**
 * Broadcast an error event.
 */
export function broadcastError(
  sessionId: string,
  nodeId: string,
  error: string
): void {
  broadcastToSession(sessionId, 'error', {
    nodeId,
    error,
  });
}
