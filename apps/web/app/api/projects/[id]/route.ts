import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/projects/[id]
 * Get a single project with full canvas state.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  // Mock: return empty project
  // In production: const project = await prisma.project.findUnique({ where: { id } })

  return NextResponse.json({
    success: true,
    data: {
      id,
      title: '未命名项目',
      viewport: { x: 0, y: 0, zoom: 1 },
      nodes: [],
      edges: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });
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

    return NextResponse.json({
      success: true,
      data: {
        id: params.id,
        ...body,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
