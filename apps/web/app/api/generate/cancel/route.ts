import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/generate/cancel
 * Cancel a running generation job.
 */
export async function POST(req: NextRequest) {
  try {
    const { jobId } = await req.json();

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'jobId is required' },
        { status: 400 }
      );
    }

    // For mock implementation, simply acknowledge cancellation
    // In production: call BullMQ job.remove() or abort the task
    console.log(`[Generate] Cancel job: ${jobId}`);

    return NextResponse.json({
      success: true,
      data: {
        jobId,
        status: 'cancelled',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
