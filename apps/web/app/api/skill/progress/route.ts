import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/skill/session/:id/progress
 * Poll for session task progress.
 */
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId');

  if (!sessionId) {
    return NextResponse.json(
      { success: false, error: 'sessionId is required' },
      { status: 400 }
    );
  }

  // Mock: return random progress
  return NextResponse.json({
    success: true,
    data: {
      sessionId,
      status: 'processing',
      progress: Math.floor(Math.random() * 100),
      stages: [
        { name: 'Analyzing prompt', progress: 100 },
        { name: 'Generating content', progress: 60 },
        { name: 'Optimizing result', progress: 20 },
      ],
    },
  });
}
