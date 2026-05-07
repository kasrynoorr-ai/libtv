import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/generate/image
 * Proxy endpoint for image generation.
 * In production, this routes to the actual AI provider (Kling, Seedream, etc.).
 * For development, uses mock provider.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, model, ratio } = body;

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: '提示词不能为空' },
        { status: 400 }
      );
    }

    // Mock: simulate generation delay and return result
    // In production, replace with actual AI provider call
    const mockImageUrl = `https://images.unsplash.com/photo-${Math.floor(Math.random() * 1000000000)}?w=800&h=800&fit=crop`;

    return NextResponse.json({
      success: true,
      data: {
        url: mockImageUrl,
        provider: model || 'mock',
        duration: 0,
        jobId: `job-${Date.now()}`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Image generation failed' },
      { status: 500 }
    );
  }
}
