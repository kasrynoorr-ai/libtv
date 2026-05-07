/**
 * Mock AI provider for development and testing.
 * Simulates AI generation with realistic delays and returns placeholder URLs.
 */

import type {
  ImageGenParams,
  VideoGenParams,
  GenerationResult,
  GenerationProgress,
} from '../index';

const MOCK_IMAGE_URLS = [
  'https://images.unsplash.com/photo-1682686581851-5e71f58e7e3f?w=800',
  'https://images.unsplash.com/photo-1682686581484-a220483e6291?w=800',
  'https://images.unsplash.com/photo-1682687220063-4742bd7c98d6?w=800',
  'https://images.unsplash.com/photo-1682687220199-d0124f48f95b?w=800',
  'https://images.unsplash.com/photo-1682687221038-404cb9f100d6?w=800',
];

const MOCK_VIDEO_URLS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mock image generation - waits 2 seconds and returns a random image URL.
 */
export async function mockGenerateImage(
  params: ImageGenParams,
  onProgress?: (progress: GenerationProgress) => void
): Promise<GenerationResult> {
  onProgress?.({ stage: 'processing', progress: 10 });

  await delay(500);
  onProgress?.({ stage: 'generating', progress: 30 });

  await delay(500);
  onProgress?.({ stage: 'generating', progress: 60 });

  await delay(500);
  onProgress?.({ stage: 'generating', progress: 85 });

  await delay(500);
  onProgress?.({ stage: 'complete', progress: 100 });

  return {
    url: randomItem(MOCK_IMAGE_URLS),
    provider: 'mock',
    duration: 2000,
    jobId: `mock-img-${Date.now()}`,
  };
}

/**
 * Mock video generation - waits 3 seconds and returns a random video URL.
 */
export async function mockGenerateVideo(
  params: VideoGenParams,
  onProgress?: (progress: GenerationProgress) => void
): Promise<GenerationResult> {
  onProgress?.({ stage: 'processing', progress: 5 });

  await delay(800);
  onProgress?.({ stage: 'generating', progress: 20 });

  await delay(800);
  onProgress?.({ stage: 'generating', progress: 45 });

  await delay(800);
  onProgress?.({ stage: 'generating', progress: 70 });

  await delay(600);
  onProgress?.({ stage: 'finalizing', progress: 90 });

  await delay(200);
  onProgress?.({ stage: 'complete', progress: 100 });

  return {
    url: randomItem(MOCK_VIDEO_URLS),
    provider: 'mock',
    duration: 3000,
    jobId: `mock-vid-${Date.now()}`,
  };
}
