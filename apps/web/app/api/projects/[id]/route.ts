import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * GET /api/projects/[id]
 * Get a single project with full canvas state.
 * In production: const project = await prisma.project.findUnique({ where: { id } })
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Mock: return empty project
    return apiSuccess({
      id,
      title: '未命名项目',
      viewport: { x: 0, y: 0, zoom: 1 },
      nodes: [],
      edges: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch project');
  }
}

/**
 * PATCH /api/projects/[id]
 * Update project metadata.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await req.json();

    return apiSuccess({
      id: params.id,
      ...body,
      updatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to update project');
  }
}
