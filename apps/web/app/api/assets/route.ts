import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * GET /api/assets?projectId=xxx
 * List assets for a project.
 * In production: query Prisma for Asset records.
 * For development: returns empty assets list.
 */
export async function GET(req: NextRequest) {
  try {
    const projectId = req.nextUrl.searchParams.get('projectId');

    return apiSuccess({
      assets: [],
      total: 0,
      projectId,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch assets');
  }
}

/**
 * POST /api/assets
 * Upload/create a new asset.
 * In production: save to Prisma + upload file to local/MinIO.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, url, prompt, model, projectId } = body;

    if (!type || !url) {
      return apiError('type 和 url 为必填项', 400);
    }

    // Mock: create asset record
    console.log(`[Assets] Created: ${type} asset for project ${projectId}`);

    return apiSuccess({
      id: `asset-${Date.now()}`,
      type,
      url,
      prompt,
      model,
      projectId,
      createdAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to create asset');
  }
}
