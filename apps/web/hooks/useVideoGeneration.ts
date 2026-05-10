'use client';

/**
 * @deprecated Use useGeneration('video') from '@/hooks/useGeneration' instead.
 * This file is kept for backward compatibility during migration.
 */

import { useGeneration } from './useGeneration';
import type { GenerationState } from './useGeneration';

export type { GenerationState };

export function useVideoGeneration() {
  const { state, generate } = useGeneration('video');
  return { state, generate };
}
