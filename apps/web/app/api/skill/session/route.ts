import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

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

    return apiSuccess({
      sessionId,
      projectUuid,
      projectUrl: `/?project=${projectUuid}`,
      createdAt: new Date().toISOString(),
      templateId: templateId || null,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to create session');
  }
}

/**
 * GET /api/skill/session/:id
 * Get session status.
 */
export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');

    if (!id) {
      return apiError('Session ID is required', 400);
    }

    return apiSuccess({
      sessionId: id,
      status: 'active',
      progress: 0,
      createdAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch session');
  }
}

/**
 * DELETE /api/skill/session/:id
 * Terminate a session.
 */
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');

    if (!id) {
      return apiError('Session ID is required', 400);
    }

    return apiSuccess({ sessionId: id, status: 'terminated' });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to terminate session');
  }
}
