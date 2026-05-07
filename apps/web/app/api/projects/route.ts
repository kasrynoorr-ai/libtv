import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/projects
 * List all projects for the current user.
 */
export async function GET(req: NextRequest) {
  // Mock: return empty project list
  // In production, fetch from database:
  // const projects = await prisma.project.findMany({ where: { userId } })

  return NextResponse.json({
    success: true,
    data: {
      projects: [],
    },
  });
}

/**
 * POST /api/projects
 * Create or save a project with full canvas state.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, title, viewport, nodes, edges } = body;

    // Mock: return the saved project
    // In production:
    // const project = await prisma.project.upsert({
    //   where: { id: id || '' },
    //   create: { title, viewport, nodes, edges, userId },
    //   update: { title, viewport, nodes, edges },
    // })

    return NextResponse.json({
      success: true,
      data: {
        id: id || `proj-${Date.now()}`,
        title: title || '未命名项目',
        savedAt: new Date().toISOString(),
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
 * DELETE /api/projects?id=xxx
 * Delete a project.
 */
export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');

  if (!id) {
    return NextResponse.json(
      { success: false, error: 'Project ID is required' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    success: true,
    data: { deleted: true },
  });
}
