import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * GET /api/skill/session/:id/progress
 * Poll for session task progress.
 */
export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get('sessionId');

    if (!sessionId) {
      return apiError('sessionId is required', 400);
    }

    // Mock: return random progress
    return apiSuccess({
      sessionId,
      status: 'processing',
      progress: Math.floor(Math.random() * 100),
      stages: [
        { name: 'Analyzing prompt', progress: 100 },
        { name: 'Generating content', progress: 60 },
        { name: 'Optimizing result', progress: 20 },
      ],
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch progress');
  }
}
