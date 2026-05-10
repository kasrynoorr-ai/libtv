import { NextRequest } from 'next/server';
import { apiSuccess, handleApiError } from '@/lib/api-error';

/**
 * GET /api/generate/history
 * Returns generation history for the dashboard.
 * Supports: ?type=image|video|audio&limit=20&offset=0
 * In production, queries from database.
 * For development, returns mock data.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Mock data — in production, query from database
    const mockHistory = [
      {
        id: 'gen-001',
        type: 'image',
        prompt: '赛博朋克城市夜景，霓虹灯闪烁',
        model: 'Lib Nano Pro',
        status: 'completed',
        createdAt: '2026-05-05T10:30:00Z',
        duration: 12,
        url: null,
      },
      {
        id: 'gen-002',
        type: 'video',
        prompt: '日落海滩，海浪拍打岸边',
        model: 'Seedance 2.0 VIP',
        status: 'completed',
        createdAt: '2026-05-05T09:15:00Z',
        duration: 45,
        url: null,
      },
      {
        id: 'gen-003',
        type: 'image',
        prompt: '一只橘猫在窗台上晒太阳',
        model: 'Lib Nano',
        status: 'processing',
        createdAt: '2026-05-05T08:00:00Z',
        duration: 0,
        url: null,
      },
    ];

    let result = [...mockHistory];
    if (type) {
      result = result.filter((item) => item.type === type);
    }

    return apiSuccess({
      items: result.slice(offset, offset + limit),
      total: result.length,
      limit,
      offset,
    });
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch generation history');
  }
}
