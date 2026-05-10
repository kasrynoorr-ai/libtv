import { NextRequest } from 'next/server';
import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';

/**
 * GET /api/projects
 * List all projects for the current user.
 */
export async function GET(req: NextRequest) {
  try {
    // Mock: return empty project list
    // In production, fetch from database:
    // const projects = await prisma.project.findMany({ where: { userId } })

    return apiSuccess({ projects: [] });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch projects');
  }
}

/**
 * POST /api/projects
 * Create or save a project with full canvas state.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, title, viewport, nodes, edges } = body;

    if (!id && !title) {
      return apiError('Project title is required', 400);
    }

    // Mock: return the saved project
    // In production:
    // const project = await prisma.project.upsert({
    //   where: { id: id || '' },
    //   create: { title, viewport, nodes, edges, userId },
    //   update: { title, viewport, nodes, edges },
    // })

    return apiSuccess({
      id: id || `proj-${Date.now()}`,
      title: title || '未命名项目',
      savedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to save project');
  }
}

/**
 * DELETE /api/projects?id=xxx
 * Delete a project.
 */
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');

    if (!id) {
      return apiError('Project ID is required', 400);
    }

    return apiSuccess({ deleted: true });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to delete project');
  }
}
