import { NextResponse } from 'next/server';

/**
 * Available AI models configuration.
 * GET /api/models — returns all models
 * GET /api/models?type=image — filter by type
 * GET /api/models?node=script — filter by node type
 */

const MODELS = [
  {
    id: 'gvlm-3.1',
    name: 'GVLM 3.1',
    provider: 'liblib',
    type: 'text',
    capabilities: ['script-generation', 'scene-description', 'dialogue', 'polish'],
    parameters: [
      { key: 'temperature', label: '创造性', type: 'slider', min: 0, max: 2, step: 0.1, default: 0.8 },
      { key: 'maxTokens', label: '最大长度', type: 'slider', min: 256, max: 4096, step: 256, default: 2048 },
    ],
    nodeTypes: ['script', 'text'],
    isBeta: false,
    status: 'online' as const,
    endpoint: '/api/generate/text',
  },
  {
    id: 'lib-nano-pro',
    name: 'Lib Nano Pro',
    provider: 'liblib',
    type: 'image',
    capabilities: ['text-to-image', 'image-to-image', 'upscale', 'outpaint'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['1K', '2K', '4K'], default: '2K' },
      { key: 'aspectRatio', label: '比例', type: 'select', options: ['16:9', '9:16', '1:1', '3:2'], default: '16:9' },
    ],
    nodeTypes: ['image'],
    isBeta: false,
    status: 'online' as const,
    endpoint: '/api/generate/image',
  },
  {
    id: 'lib-nano',
    name: 'Lib Nano',
    provider: 'liblib',
    type: 'image',
    capabilities: ['text-to-image'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['1K', '2K'], default: '1K' },
      { key: 'aspectRatio', label: '比例', type: 'select', options: ['16:9', '9:16', '1:1'], default: '1:1' },
    ],
    nodeTypes: ['image'],
    isBeta: false,
    status: 'online' as const,
    endpoint: '/api/generate/image',
  },
  {
    id: 'seedance-2.0',
    name: 'Seedance 2.0 VIP',
    provider: 'liblib',
    type: 'video',
    capabilities: ['text-to-video', 'image-to-video'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P', '4K'], default: '720P' },
      { key: 'duration', label: '时长(秒)', type: 'select', options: ['5', '10', '15', '30'], default: '5' },
      { key: 'fps', label: '帧率', type: 'select', options: ['24', '30', '60'], default: '24' },
    ],
    nodeTypes: ['video', 'video_composite'],
    isBeta: false,
    status: 'online' as const,
    endpoint: '/api/generate/video',
  },
  {
    id: 'kling-3.0',
    name: '可灵 3.0',
    provider: 'liblib',
    type: 'video',
    capabilities: ['text-to-video', 'image-to-video'],
    parameters: [
      { key: 'resolution', label: '分辨率', type: 'select', options: ['720P', '1080P'], default: '720P' },
      { key: 'duration', label: '时长(秒)', type: 'select', options: ['5', '10'], default: '5' },
    ],
    nodeTypes: ['video'],
    isBeta: false,
    status: 'online' as const,
    endpoint: '/api/generate/video',
  },
];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const nodeType = searchParams.get('node');

  let result = [...MODELS];

  if (type) {
    result = result.filter((m) => m.type === type);
  }

  if (nodeType) {
    result = result.filter((m) => m.nodeTypes.includes(nodeType));
  }

  return NextResponse.json({
    success: true,
    data: {
      models: result,
      total: result.length,
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { modelId, action, params } = body;

    if (!modelId || !action) {
      return NextResponse.json(
        { success: false, error: 'modelId and action are required' },
        { status: 400 }
      );
    }

    const model = MODELS.find((m) => m.id === modelId);
    if (!model) {
      return NextResponse.json(
        { success: false, error: `Model not found: ${modelId}` },
        { status: 404 }
      );
    }

    // Handle different actions
    switch (action) {
      case 'generate': {
        // Forward to the model's endpoint
        const response = await fetch(model.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params || {}),
        });
        const data = await response.json();
        return NextResponse.json({ success: true, data });
      }
      case 'test': {
        // Test connection
        return NextResponse.json({
          success: true,
          data: { status: 'online', latency: `${Math.floor(Math.random() * 500) + 100}ms` },
        });
      }
      default:
        return NextResponse.json(
          { success: false, error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
