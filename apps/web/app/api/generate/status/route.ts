import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/generate/status?jobId=xxx
 * Poll for generation job status.
 */
export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get('jobId');

  if (!jobId) {
    return NextResponse.json(
      { success: false, error: 'jobId is required' },
      { status: 400 }
    );
  }

  // Mock: always return completed for now
  // In production, check actual job queue status
  return NextResponse.json({
    success: true,
    data: {
      status: 'completed',
      progress: 100,
    },
  });
}
