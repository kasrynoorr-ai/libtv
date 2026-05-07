import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/generate/video
 * Proxy endpoint for video generation.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, model, duration } = body;

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: '提示词不能为空' },
        { status: 400 }
      );
    }

    // Mock: return sample video URL
    const sampleVideos = [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    ];

    const mockVideoUrl = sampleVideos[Math.floor(Math.random() * sampleVideos.length)];

    return NextResponse.json({
      success: true,
      data: {
        url: mockVideoUrl,
        provider: model || 'mock',
        duration: duration || 10,
        jobId: `job-${Date.now()}`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Video generation failed' },
      { status: 500 }
    );
  }
}
