import { NextRequest, NextResponse } from 'next/server';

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
      return NextResponse.json(
        { success: false, error: 'sessionId is required' },
        { status: 400 }
      );
    }

    if (!type || !['script', 'image', 'video', 'edit'].includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Invalid message type. Must be: script, image, video, or edit' },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: 'prompt is required' },
        { status: 400 }
      );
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

    return NextResponse.json({
      success: true,
      data: responseData,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
