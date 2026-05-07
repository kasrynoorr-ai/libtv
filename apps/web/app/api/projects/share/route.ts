import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/projects/share
 * Generate a share link for a project.
 */
export async function POST(req: NextRequest) {
  try {
    const { projectId, isPublic = true } = await req.json();

    // Generate unique share ID
    const shareId = `share-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Mock: return share link
    // In production: update project in DB with shareId and isPublic

    return NextResponse.json({
      success: true,
      data: {
        shareId,
        shareUrl: `/canvas/share?id=${shareId}`,
        isPublic,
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
 * GET /api/projects/share?id=xxx
 * Get a shared project by share ID (read-only).
 */
export async function GET(req: NextRequest) {
  const shareId = req.nextUrl.searchParams.get('id');

  if (!shareId) {
    return NextResponse.json(
      { success: false, error: 'Share ID is required' },
      { status: 400 }
    );
  }

  // Mock: return empty shared project
  return NextResponse.json({
    success: true,
    data: {
      title: '分享的项目',
      viewport: { x: 0, y: 0, zoom: 1 },
      nodes: [],
      edges: [],
      readOnly: true,
    },
  });
}
