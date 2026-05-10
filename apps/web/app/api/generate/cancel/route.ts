import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * POST /api/generate/cancel
 * Cancel a running generation job.
 * In production: call BullMQ job.remove() or abort the task.
 * For development, simply acknowledges cancellation.
 */
export async function POST(req: NextRequest) {
  try {
    const { jobId } = await req.json();

    if (!jobId) {
      return apiError('jobId is required', 400);
    }

    // Mock: acknowledge cancellation
    // In production: call BullMQ job.remove() or abort the provider task
    console.log(`[Generate] Cancel job: ${jobId}`);

    return apiSuccess({
      jobId,
      status: 'cancelled',
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to cancel generation');
  }
}
