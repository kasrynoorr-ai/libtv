import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * GET /api/generate/status?jobId=xxx
 * Poll for generation job status.
 * In production, checks the actual job queue (BullMQ, etc.).
 * For development, returns mock completed status.
 */
export async function GET(req: NextRequest) {
  try {
    const jobId = req.nextUrl.searchParams.get('jobId');

    if (!jobId) {
      return apiError('jobId is required', 400);
    }

    // Mock: always return completed
    // In production: check actual job queue status
    return apiSuccess({
      status: 'completed',
      progress: 100,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch generation status');
  }
}
