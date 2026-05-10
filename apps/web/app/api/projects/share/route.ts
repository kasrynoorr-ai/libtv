import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * POST /api/projects/share
 * Generate a share link for a project.
 */
export async function POST(req: NextRequest) {
  try {
    const { projectId, isPublic = true } = await req.json();

    if (!projectId) {
      return apiError('Project ID is required', 400);
    }

    // Generate unique share ID
    const shareId = `share-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    // Mock: return share link
    // In production: update project in DB with shareId and isPublic

    return apiSuccess({
      shareId,
      shareUrl: `/canvas/share?id=${shareId}`,
      isPublic,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to generate share link');
  }
}

/**
 * GET /api/projects/share?id=xxx
 * Get a shared project by share ID (read-only).
 */
export async function GET(req: NextRequest) {
  try {
    const shareId = req.nextUrl.searchParams.get('id');

    if (!shareId) {
      return apiError('Share ID is required', 400);
    }

    // Mock: return empty shared project
    // In production: fetch shared project from DB
    return apiSuccess({
      title: '分享的项目',
      viewport: { x: 0, y: 0, zoom: 1 },
      nodes: [],
      edges: [],
      readOnly: true,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch shared project');
  }
}
