import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/generate/audio
 * Proxy endpoint for audio / TTS generation.
 * Supports: text-to-speech, voice-clone
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, model, voice, speed } = body;

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: '文本内容不能为空' },
        { status: 400 }
      );
    }

    // Mock: return audio metadata
    const mockDuration = Math.max(3, Math.floor(prompt.length / 5));

    return NextResponse.json({
      success: true,
      data: {
        url: null, // In production: actual audio file URL
        provider: model || 'lib-tts-1',
        voice: voice || '温柔女声',
        duration: mockDuration,
        format: 'mp3',
        jobId: `job-audio-${Date.now()}`,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Audio generation failed' },
      { status: 500 }
    );
  }
}
