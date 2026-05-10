import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * POST /api/skill/message
 * Send a creation instruction to the Agent.
 *
 * Body:
 * {
 *   sessionId: string,
 *   type: 'script' | 'image' | 'video' | 'edit',
 *   prompt: string,
 *   context?: object
 * }
 *
 * Returns: The created/updated node data.
 */
export async function POST(req: NextRequest) {
  try {
    const { sessionId, type, prompt, context } = await req.json();

    if (!sessionId) {
      return apiError('sessionId is required', 400);
    }

    if (!type || !['script', 'image', 'video', 'edit'].includes(type)) {
      return apiError('Invalid message type. Must be: script, image, video, or edit', 400);
    }

    if (!prompt) {
      return apiError('prompt is required', 400);
    }

    // Mock response: return created node information
    const nodeId = crypto.randomUUID();

    const responseData = {
      sessionId,
      node: {
        id: nodeId,
        type,
        position: { x: 400, y: 300 },
        data: {
          content: prompt,
          status: 'created',
          ...(type === 'image' ? { src: null, model: 'mock' } : {}),
          ...(type === 'video' ? { src: null, duration: 10 } : {}),
          ...(type === 'script' ? { scenes: [] } : {}),
        },
      },
      message: `Successfully created ${type} node from prompt`,
    };

    return apiSuccess(responseData);
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to process message');
  }
}
