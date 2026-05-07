import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/assets?projectId=xxx
 * List assets for a project.
 */
export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get('projectId');

  // Mock: return empty assets list
  // In production: query Prisma for Asset records
  return NextResponse.json({
    success: true,
    data: {
      assets: [],
      total: 0,
      projectId,
    },
  });
}

/**
 * POST /api/assets
 * Upload/create a new asset.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, url, prompt, model, projectId } = body;

    if (!type || !url) {
      return NextResponse.json(
        { success: false, error: 'type 和 url 为必填项' },
        { status: 400 }
      );
    }

    // Mock: create asset record
    // In production: save to Prisma + upload file to local/MinIO
    console.log(`[Assets] Created: ${type} asset for project ${projectId}`);

    return NextResponse.json({
      success: true,
      data: {
        id: `asset-${Date.now()}`,
        type,
        url,
        prompt,
        model,
        projectId,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
