import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/skill/session
 * Create a new Agent创作会话.
 * Body: { templateId?: string }
 * Returns: { sessionId, projectUuid, projectUrl }
 */
export async function POST(req: NextRequest) {
  try {
    const { templateId } = await req.json().catch(() => ({}));

    const sessionId = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const projectUuid = crypto.randomUUID();

    return NextResponse.json({
      success: true,
      data: {
        sessionId,
        projectUuid,
        projectUrl: `/?project=${projectUuid}`,
        createdAt: new Date().toISOString(),
        templateId: templateId || null,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/skill/session/:id
 * Get session status.
 */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');

  if (!id) {
    return NextResponse.json(
      { success: false, error: 'Session ID is required' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    data: {
      sessionId: id,
      status: 'active',
      progress: 0,
      createdAt: new Date().toISOString(),
    },
  });
}

/**
 * DELETE /api/skill/session/:id
 * Terminate a session.
 */
export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');

  if (!id) {
    return NextResponse.json(
      { success: false, error: 'Session ID is required' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { sessionId: id, status: 'terminated' },
  });
}
